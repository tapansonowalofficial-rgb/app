from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
import secrets
import uuid
import jwt as pyjwt
import bcrypt
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta

from emergentintegrations.llm.chat import LlmChat, UserMessage

from email_service import send_email, password_reset_email

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Auth config
JWT_SECRET = os.environ.get('JWT_SECRET', 'dev-secret')
JWT_ALG = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRES_HOURS = int(os.environ.get('JWT_EXPIRES_HOURS', '168'))
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI(title="Health-ID API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# --------- Models ---------
def utcnow_iso():
    return datetime.now(timezone.utc).isoformat()


class SignupReq(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    language: Optional[str] = "en"
    role: Optional[str] = "patient"  # patient | doctor


class DoctorProfileReq(BaseModel):
    specialty: Optional[str] = ""
    license_no: Optional[str] = ""
    hospital: Optional[str] = ""
    phone: Optional[str] = ""
    bio: Optional[str] = ""
    license_doc_url: Optional[str] = ""


class ConsentRequestReq(BaseModel):
    # exactly one of share_id / patient_email must be provided
    share_id: Optional[str] = None
    patient_email: Optional[EmailStr] = None
    purpose: Optional[str] = ""


class ConsentRespondReq(BaseModel):
    approve: bool


class PrescriptionReq(BaseModel):
    patient_user_id: str
    medications: List[str]
    diagnosis: Optional[str] = ""
    advice: Optional[str] = ""
    follow_up: Optional[str] = ""
    member_id: Optional[str] = None  # if treating a family member of the patient


class AdminReviewReq(BaseModel):
    approve: bool
    reason: Optional[str] = ""


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class HealthProfile(BaseModel):
    full_name: Optional[str] = ""
    date_of_birth: Optional[str] = ""
    gender: Optional[str] = ""
    blood_group: Optional[str] = ""
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    phone: Optional[str] = ""
    address: Optional[str] = ""
    allergies: Optional[List[str]] = []
    conditions: Optional[List[str]] = []
    medications: Optional[List[str]] = []
    emergency_contact_name: Optional[str] = ""
    emergency_contact_phone: Optional[str] = ""
    emergency_contact_relation: Optional[str] = ""
    organ_donor: Optional[bool] = False
    notes: Optional[str] = ""


class AppointmentReq(BaseModel):
    doctor_name: str
    specialty: Optional[str] = ""
    hospital: Optional[str] = ""
    date_time: str  # ISO
    reason: Optional[str] = ""
    notes: Optional[str] = ""
    status: Optional[str] = "scheduled"  # scheduled/completed/cancelled
    member_id: Optional[str] = None


class ChatReq(BaseModel):
    session_id: str
    message: str
    language: Optional[str] = "en"
    context: Optional[str] = ""  # e.g. report text


class FamilyMemberReq(BaseModel):
    full_name: str
    relation: Optional[str] = ""   # Self / Spouse / Parent / Child / Sibling / Other
    date_of_birth: Optional[str] = ""
    gender: Optional[str] = ""
    blood_group: Optional[str] = ""
    phone: Optional[str] = ""
    allergies: Optional[List[str]] = []
    conditions: Optional[List[str]] = []
    medications: Optional[List[str]] = []
    emergency_contact_name: Optional[str] = ""
    emergency_contact_phone: Optional[str] = ""
    notes: Optional[str] = ""


class RequestResetReq(BaseModel):
    email: EmailStr


class ResetPasswordReq(BaseModel):
    token: str
    new_password: str


# --------- Helpers ---------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False


def make_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRES_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = pyjwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def strip_id(d):
    if d and "_id" in d:
        d.pop("_id")
    return d


# --------- Routes ---------
@api_router.get("/")
async def root():
    return {"message": "Health-ID API", "version": "1.0.0"}


@api_router.post("/auth/signup")
async def signup(req: SignupReq):
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    role = req.role if req.role in ("patient", "doctor") else "patient"
    doctor_status = "pending" if role == "doctor" else None
    user = {
        "id": user_id,
        "email": req.email.lower(),
        "full_name": req.full_name,
        "password_hash": hash_password(req.password),
        "language": req.language or "en",
        "role": role,
        "doctor_status": doctor_status,
        "created_at": utcnow_iso(),
    }
    # Auto-promote ADMIN_EMAIL to admin role
    admin_email = os.environ.get("ADMIN_EMAIL", "").lower()
    if admin_email and user["email"] == admin_email:
        user["role"] = "admin"
        user["doctor_status"] = None
    await db.users.insert_one(user)
    if role == "patient":
        # init empty profile
        await db.profiles.insert_one({
            "user_id": user_id,
            "full_name": req.full_name,
            "date_of_birth": "", "gender": "", "blood_group": "",
            "height_cm": None, "weight_kg": None, "phone": "", "address": "",
            "allergies": [], "conditions": [], "medications": [],
            "emergency_contact_name": "", "emergency_contact_phone": "", "emergency_contact_relation": "",
            "organ_donor": False, "notes": "",
            "updated_at": utcnow_iso(),
        })
    else:
        await db.doctors.insert_one({
            "user_id": user_id, "specialty": "", "license_no": "",
            "hospital": "", "phone": "", "bio": "",
            "created_at": utcnow_iso(),
        })
    token = make_token(user_id, req.email.lower())
    return {
        "token": token,
        "user": {"id": user_id, "email": req.email.lower(), "full_name": req.full_name, "language": req.language, "role": user["role"], "doctor_status": user.get("doctor_status")},
    }


@api_router.post("/auth/login")
async def login(req: LoginReq):
    user = await db.users.find_one({"email": req.email.lower()})
    if not user or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = make_token(user["id"], user["email"])
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user.get("full_name", ""),
            "language": user.get("language", "en"),
            "role": user.get("role", "patient"),
            "doctor_status": user.get("doctor_status"),
        },
    }


@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user


# Profile
@api_router.get("/profile")
async def get_profile(user=Depends(get_current_user)):
    p = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    if not p:
        return {"user_id": user["id"]}
    return p


@api_router.put("/profile")
async def update_profile(payload: HealthProfile, user=Depends(get_current_user)):
    data = payload.model_dump()
    data["updated_at"] = utcnow_iso()
    await db.profiles.update_one(
        {"user_id": user["id"]},
        {"$set": data, "$setOnInsert": {"user_id": user["id"]}},
        upsert=True,
    )
    p = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0})
    return p


# Medical records (store small files as base64 in MongoDB)
@api_router.post("/records/upload")
async def upload_record(
    title: str = Form(...),
    category: str = Form("other"),  # lab_report, prescription, imaging, other
    notes: str = Form(""),
    record_date: str = Form(""),
    member_id: Optional[str] = Form(None),
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    raw = await file.read()
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    b64 = base64.b64encode(raw).decode("utf-8")
    rec_id = str(uuid.uuid4())
    # Validate member_id belongs to current user
    if member_id:
        owned = await db.family_members.find_one({"id": member_id, "owner_id": user["id"]})
        if not owned:
            raise HTTPException(status_code=400, detail="Invalid member_id")
    doc = {
        "id": rec_id,
        "user_id": user["id"],
        "member_id": member_id,
        "title": title,
        "category": category,
        "notes": notes,
        "record_date": record_date or utcnow_iso(),
        "filename": file.filename,
        "content_type": file.content_type or "application/octet-stream",
        "size": len(raw),
        "data_b64": b64,
        "created_at": utcnow_iso(),
    }
    await db.records.insert_one(doc)
    return {k: v for k, v in doc.items() if k not in ("data_b64", "_id")}


@api_router.get("/records")
async def list_records(user=Depends(get_current_user), category: Optional[str] = None, q: Optional[str] = None, member_id: Optional[str] = None):
    query = {"user_id": user["id"]}
    if category and category != "all":
        query["category"] = category
    if member_id == "self":
        query["member_id"] = None
    elif member_id:
        query["member_id"] = member_id
    cursor = db.records.find(query, {"_id": 0, "data_b64": 0}).sort("created_at", -1)
    items = await cursor.to_list(500)
    if q:
        ql = q.lower()
        items = [it for it in items if ql in (it.get("title", "") + " " + it.get("notes", "")).lower()]
    return items


@api_router.get("/records/{rec_id}/file")
async def get_record_file(rec_id: str, user=Depends(get_current_user)):
    rec = await db.records.find_one({"id": rec_id, "user_id": user["id"]})
    if not rec:
        raise HTTPException(status_code=404, detail="Not found")
    return {
        "filename": rec["filename"],
        "content_type": rec["content_type"],
        "data_b64": rec["data_b64"],
    }


@api_router.delete("/records/{rec_id}")
async def delete_record(rec_id: str, user=Depends(get_current_user)):
    res = await db.records.delete_one({"id": rec_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# Appointments
@api_router.get("/appointments")
async def list_appointments(user=Depends(get_current_user), member_id: Optional[str] = None):
    query = {"user_id": user["id"]}
    if member_id == "self":
        query["member_id"] = None
    elif member_id:
        query["member_id"] = member_id
    items = await db.appointments.find(query, {"_id": 0}).sort("date_time", 1).to_list(500)
    return items


@api_router.post("/appointments")
async def create_appointment(payload: AppointmentReq, user=Depends(get_current_user)):
    doc = payload.model_dump()
    doc.update({"id": str(uuid.uuid4()), "user_id": user["id"], "created_at": utcnow_iso()})
    await db.appointments.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.put("/appointments/{apt_id}")
async def update_appointment(apt_id: str, payload: AppointmentReq, user=Depends(get_current_user)):
    res = await db.appointments.update_one(
        {"id": apt_id, "user_id": user["id"]}, {"$set": payload.model_dump()}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    apt = await db.appointments.find_one({"id": apt_id}, {"_id": 0})
    return apt


@api_router.delete("/appointments/{apt_id}")
async def delete_appointment(apt_id: str, user=Depends(get_current_user)):
    res = await db.appointments.delete_one({"id": apt_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


# AI Health Assistant
LANG_NAMES = {
    "en": "English", "hi": "Hindi (हिन्दी)", "as": "Assamese (অসমীয়া)",
    "bn": "Bengali (বাংলা)", "ta": "Tamil (தமிழ்)", "te": "Telugu (తెలుగు)",
    "mr": "Marathi (मराठी)",
}


def build_system_msg(lang: str, profile_ctx: str = ""):
    lang_name = LANG_NAMES.get(lang, "English")
    return f"""You are Health-ID Assistant, an AI health companion for users in India.

Role:
- Explain medical reports and lab values in simple terms.
- Explain prescriptions, medicine purposes, common side effects, and dosage timing.
- Simplify medical terminology.
- Provide general wellness and preventive-care guidance relevant to Indian healthcare context.

Strict rules:
- ALWAYS reply in {lang_name}.
- NEVER diagnose or replace a doctor. Add a brief disclaimer when discussing symptoms or treatment.
- Be concise, warm, use short paragraphs and bullets when helpful.
- If the user shares a report or prescription text, summarise key findings, flag values outside common reference ranges, and suggest follow-up questions for their doctor.
- Refuse non-health topics politely.

{f'User health context: {profile_ctx}' if profile_ctx else ''}
"""


def _build_profile_context(profile: dict) -> str:
    """Render the user's profile into a short string for the AI system prompt."""
    parts: List[str] = []
    if profile.get("blood_group"):
        parts.append(f"Blood group: {profile['blood_group']}")
    if profile.get("allergies"):
        parts.append(f"Allergies: {', '.join(profile['allergies'])}")
    if profile.get("conditions"):
        parts.append(f"Conditions: {', '.join(profile['conditions'])}")
    if profile.get("medications"):
        parts.append(f"Medications: {', '.join(profile['medications'])}")
    return "; ".join(parts)


def _compose_user_text(message: str, context: Optional[str]) -> str:
    """Wrap any pasted report/prescription as context for the user message."""
    if context:
        return f"[Context document/report]:\n{context}\n\n[User question]:\n{message}"
    return message


async def _persist_chat_message(user_id: str, session_id: str, role: str, content: str) -> None:
    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "session_id": session_id,
        "role": role,
        "content": content,
        "created_at": utcnow_iso(),
    })


async def _call_llm(api_session_id: str, system_message: str, user_text: str) -> str:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=api_session_id,
        system_message=system_message,
    ).with_model("openai", "gpt-5.2")
    return await chat.send_message(UserMessage(text=user_text))


@api_router.post("/ai/chat")
async def ai_chat(req: ChatReq, user=Depends(get_current_user)) -> dict:
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")

    profile = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    profile_ctx = _build_profile_context(profile)
    api_session_id = f"{user['id']}::{req.session_id}"

    await _persist_chat_message(user["id"], req.session_id, "user", req.message)

    response: str = ""
    try:
        response = await _call_llm(
            api_session_id=api_session_id,
            system_message=build_system_msg(req.language or "en", profile_ctx),
            user_text=_compose_user_text(req.message, req.context),
        )
    except Exception as e:
        logger.exception("LLM call failed")
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

    await _persist_chat_message(user["id"], req.session_id, "assistant", response)
    return {"reply": response, "session_id": req.session_id}


@api_router.get("/ai/history/{session_id}")
async def chat_history(session_id: str, user=Depends(get_current_user)):
    msgs = await db.chat_messages.find(
        {"user_id": user["id"], "session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    return msgs


@api_router.get("/ai/sessions")
async def list_sessions(user=Depends(get_current_user)):
    pipeline = [
        {"$match": {"user_id": user["id"]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": "$session_id",
            "last_message": {"$first": "$content"},
            "last_time": {"$first": "$created_at"},
        }},
        {"$sort": {"last_time": -1}},
        {"$limit": 30},
    ]
    res = await db.chat_messages.aggregate(pipeline).to_list(50)
    return [{"session_id": r["_id"], "last_message": r["last_message"], "last_time": r["last_time"]} for r in res]


# Dashboard stats
@api_router.get("/dashboard/stats")
async def dashboard_stats(user=Depends(get_current_user)):
    records_count = await db.records.count_documents({"user_id": user["id"]})
    now = datetime.now(timezone.utc).isoformat()
    upcoming = await db.appointments.count_documents({
        "user_id": user["id"],
        "date_time": {"$gte": now},
        "status": {"$ne": "cancelled"},
    })
    chats_count = await db.chat_messages.count_documents({"user_id": user["id"], "role": "user"})
    profile = await db.profiles.find_one({"user_id": user["id"]}, {"_id": 0}) or {}

    # profile completeness
    fields = ["full_name", "date_of_birth", "gender", "blood_group", "phone",
              "emergency_contact_name", "emergency_contact_phone"]
    filled = sum(1 for f in fields if profile.get(f))
    completeness = round(100 * filled / len(fields))

    return {
        "records": records_count,
        "upcoming_appointments": upcoming,
        "ai_messages": chats_count,
        "profile_completeness": completeness,
    }


@api_router.get("/timeline")
async def timeline(user=Depends(get_current_user), limit: int = 30) -> List[dict]:
    """Unified user activity timeline from records, appointments and AI chats."""
    out: List[dict] = []
    async for r in db.records.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).limit(limit):
        out.append({
            "type": "record",
            "title": r.get("title", ""),
            "subtitle": (r.get("category") or "other").replace("_", " ").title(),
            "at": r.get("created_at"),
            "ref_id": r.get("id"),
        })
    async for a in db.appointments.find({"user_id": user["id"]}, {"_id": 0}).sort("date_time", -1).limit(limit):
        out.append({
            "type": "appointment",
            "title": a.get("doctor_name", ""),
            "subtitle": f"{a.get('specialty') or 'Consultation'}" + (f" · {a['hospital']}" if a.get("hospital") else ""),
            "at": a.get("date_time"),
            "status": a.get("status"),
            "ref_id": a.get("id"),
        })
    # AI chat highlights — first user message of distinct sessions
    pipeline = [
        {"$match": {"user_id": user["id"], "role": "user"}},
        {"$sort": {"created_at": 1}},
        {"$group": {"_id": "$session_id", "first": {"$first": "$content"}, "at": {"$first": "$created_at"}}},
        {"$sort": {"at": -1}},
        {"$limit": limit},
    ]
    async for c in db.chat_messages.aggregate(pipeline):
        out.append({
            "type": "ai",
            "title": (c["first"] or "")[:60] + ("…" if c.get("first") and len(c["first"]) > 60 else ""),
            "subtitle": "AI consultation",
            "at": c.get("at"),
            "ref_id": c.get("_id"),
        })
    out.sort(key=lambda x: x.get("at") or "", reverse=True)
    return out[:limit]


# ───────── Family Members ─────────
def _family_doc_to_response(d: dict) -> dict:
    d.pop("_id", None)
    return d


@api_router.get("/family/members")
async def list_family_members(user=Depends(get_current_user)) -> List[dict]:
    cursor = db.family_members.find({"owner_id": user["id"]}, {"_id": 0}).sort("created_at", 1)
    return await cursor.to_list(50)


@api_router.post("/family/members")
async def create_family_member(payload: FamilyMemberReq, user=Depends(get_current_user)) -> dict:
    doc = payload.model_dump()
    doc.update({
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        "created_at": utcnow_iso(),
        "updated_at": utcnow_iso(),
    })
    await db.family_members.insert_one(doc)
    return _family_doc_to_response(doc)


@api_router.put("/family/members/{member_id}")
async def update_family_member(member_id: str, payload: FamilyMemberReq, user=Depends(get_current_user)) -> dict:
    update = payload.model_dump()
    update["updated_at"] = utcnow_iso()
    res = await db.family_members.update_one(
        {"id": member_id, "owner_id": user["id"]}, {"$set": update}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    doc = await db.family_members.find_one({"id": member_id}, {"_id": 0})
    return doc


@api_router.delete("/family/members/{member_id}")
async def delete_family_member(member_id: str, user=Depends(get_current_user)) -> dict:
    res = await db.family_members.delete_one({"id": member_id, "owner_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    return {"ok": True}


# ───────── Emergency Share (public QR card) ─────────
def _new_share_id() -> str:
    return secrets.token_urlsafe(12)


@api_router.get("/emergency/share")
async def get_emergency_share(user=Depends(get_current_user)) -> dict:
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return {"share_id": u.get("emergency_share_id")} if u else {"share_id": None}


@api_router.post("/emergency/share")
async def create_or_rotate_emergency_share(user=Depends(get_current_user)) -> dict:
    share_id = _new_share_id()
    await db.users.update_one({"id": user["id"]}, {"$set": {"emergency_share_id": share_id}})
    return {"share_id": share_id}


@api_router.delete("/emergency/share")
async def revoke_emergency_share(user=Depends(get_current_user)) -> dict:
    await db.users.update_one({"id": user["id"]}, {"$unset": {"emergency_share_id": ""}})
    return {"ok": True}


@api_router.get("/public/emergency/{share_id}")
async def public_emergency(share_id: str) -> dict:
    """Read-only emergency profile by share_id. No authentication required."""
    if not share_id or len(share_id) < 8:
        raise HTTPException(status_code=404, detail="Not found")
    u = await db.users.find_one({"emergency_share_id": share_id}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(status_code=404, detail="Not found or revoked")
    p = await db.profiles.find_one({"user_id": u["id"]}, {"_id": 0}) or {}
    # Return ONLY emergency-relevant fields
    return {
        "full_name": p.get("full_name") or u.get("full_name", ""),
        "blood_group": p.get("blood_group", ""),
        "date_of_birth": p.get("date_of_birth", ""),
        "gender": p.get("gender", ""),
        "height_cm": p.get("height_cm"),
        "weight_kg": p.get("weight_kg"),
        "allergies": p.get("allergies", []),
        "conditions": p.get("conditions", []),
        "medications": p.get("medications", []),
        "organ_donor": p.get("organ_donor", False),
        "emergency_contact_name": p.get("emergency_contact_name", ""),
        "emergency_contact_phone": p.get("emergency_contact_phone", ""),
        "emergency_contact_relation": p.get("emergency_contact_relation", ""),
    }


# ───────── Password Reset (dev mode: returns reset_url) ─────────
def _frontend_url() -> str:
    """Front-end base URL to embed in reset links. Read from env, fall back to CORS_ORIGINS first entry."""
    fe = os.environ.get("FRONTEND_URL")
    if fe:
        return fe.rstrip("/")
    cors = os.environ.get("CORS_ORIGINS", "*").split(",")
    first = next((c.strip() for c in cors if c.strip() and c.strip() != "*"), "")
    return first.rstrip("/") if first else ""


@api_router.post("/auth/request-reset")
async def request_password_reset(req: RequestResetReq) -> dict:
    """Anti-enumeration: always returns {ok, expires_at}. With DEV_MODE adds reset_url when the email exists."""
    fake_expires = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
    user = await db.users.find_one({"email": req.email.lower()})
    dev_mode = os.environ.get("DEV_MODE", "").lower() == "true"
    if not user:
        return {"ok": True, "expires_at": fake_expires, "email_sent": False}
    token = secrets.token_urlsafe(24)
    expires = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
    await db.password_resets.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "token": token,
        "expires_at": expires,
        "used": False,
        "created_at": utcnow_iso(),
    })
    base = _frontend_url()
    reset_url = f"{base}/reset?token={token}" if base else f"/reset?token={token}"
    logger.info(f"[password-reset] {req.email} -> {reset_url}")
    # Try to send via SendGrid (no-op if not configured)
    subject, html, plain = password_reset_email(user.get("full_name", ""), reset_url)
    try:
        sent = await send_email(user["email"], subject, html, plain)
    except Exception as e:
        logger.exception(f"reset email failed: {e}")
        sent = False
    response = {"ok": True, "expires_at": expires, "email_sent": sent}
    if dev_mode:
        response["reset_url"] = reset_url
    return response


@api_router.post("/auth/reset-password")
async def reset_password(req: ResetPasswordReq) -> dict:
    if len(req.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    rec = await db.password_resets.find_one({"token": req.token, "used": False})
    if not rec:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    try:
        expires = datetime.fromisoformat(rec["expires_at"])
        if expires < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Token expired")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid token")
    await db.users.update_one(
        {"id": rec["user_id"]},
        {"$set": {"password_hash": hash_password(req.new_password)}},
    )
    await db.password_resets.update_one({"token": req.token}, {"$set": {"used": True}})
    return {"ok": True}


# ───────── Doctor portal & Consents ─────────
def _require_role(user: dict, role: str):
    if user.get("role") != role:
        raise HTTPException(status_code=403, detail=f"{role.title()} access only")


def _require_approved_doctor(user: dict):
    _require_role(user, "doctor")
    status = user.get("doctor_status")
    if status and status != "approved":
        raise HTTPException(status_code=403, detail=f"Doctor account is {status}. Awaiting admin verification.")


@api_router.get("/doctor/profile")
async def get_doctor_profile(user=Depends(get_current_user)) -> dict:
    _require_role(user, "doctor")
    d = await db.doctors.find_one({"user_id": user["id"]}, {"_id": 0}) or {}
    return {**d, "full_name": user.get("full_name", ""), "email": user.get("email", "")}


@api_router.put("/doctor/profile")
async def update_doctor_profile(payload: DoctorProfileReq, user=Depends(get_current_user)) -> dict:
    _require_role(user, "doctor")
    data = payload.model_dump()
    data["updated_at"] = utcnow_iso()
    await db.doctors.update_one(
        {"user_id": user["id"]},
        {"$set": data, "$setOnInsert": {"user_id": user["id"]}},
        upsert=True,
    )
    d = await db.doctors.find_one({"user_id": user["id"]}, {"_id": 0})
    return d


@api_router.post("/consent/request")
async def request_consent(payload: ConsentRequestReq, user=Depends(get_current_user)) -> dict:
    _require_approved_doctor(user)
    patient = None
    if payload.share_id:
        patient = await db.users.find_one({"emergency_share_id": payload.share_id})
    elif payload.patient_email:
        patient = await db.users.find_one({
            "email": payload.patient_email.lower(),
            "$or": [{"role": "patient"}, {"role": {"$exists": False}}],
        })
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if patient["id"] == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot request access to yourself")
    # Reuse existing non-revoked consent if any
    existing = await db.consents.find_one({
        "doctor_user_id": user["id"], "patient_user_id": patient["id"], "status": {"$in": ["pending", "approved"]}
    })
    if existing:
        existing.pop("_id", None)
        return existing
    doc = {
        "id": str(uuid.uuid4()),
        "doctor_user_id": user["id"],
        "doctor_name": user.get("full_name", ""),
        "patient_user_id": patient["id"],
        "patient_name": patient.get("full_name", ""),
        "patient_email": patient.get("email", ""),
        "purpose": payload.purpose or "",
        "status": "pending",
        "requested_at": utcnow_iso(),
        "approved_at": None,
        "revoked_at": None,
    }
    await db.consents.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/consent/incoming")
async def list_incoming_consents(user=Depends(get_current_user)) -> List[dict]:
    """Patient-side: list consent requests addressed to me."""
    cursor = db.consents.find({"patient_user_id": user["id"]}, {"_id": 0}).sort("requested_at", -1)
    return await cursor.to_list(100)


@api_router.post("/consent/{consent_id}/respond")
async def respond_consent(consent_id: str, payload: ConsentRespondReq, user=Depends(get_current_user)) -> dict:
    c = await db.consents.find_one({"id": consent_id, "patient_user_id": user["id"]})
    if not c:
        raise HTTPException(status_code=404, detail="Consent not found")
    if c["status"] != "pending":
        raise HTTPException(status_code=400, detail="Already responded")
    update = {"status": "approved" if payload.approve else "rejected", "approved_at": utcnow_iso()}
    await db.consents.update_one({"id": consent_id}, {"$set": update})
    c.update(update)
    c.pop("_id", None)
    return c


@api_router.post("/consent/{consent_id}/revoke")
async def revoke_consent(consent_id: str, user=Depends(get_current_user)) -> dict:
    c = await db.consents.find_one({"id": consent_id})
    if not c or user["id"] not in (c.get("doctor_user_id"), c.get("patient_user_id")):
        raise HTTPException(status_code=404, detail="Consent not found")
    await db.consents.update_one({"id": consent_id}, {"$set": {"status": "revoked", "revoked_at": utcnow_iso()}})
    return {"ok": True}


async def _ensure_consent(doctor_user_id: str, patient_user_id: str) -> dict:
    c = await db.consents.find_one({
        "doctor_user_id": doctor_user_id, "patient_user_id": patient_user_id, "status": "approved"
    })
    if not c:
        raise HTTPException(status_code=403, detail="No approved consent for this patient")
    return c


@api_router.get("/doctor/patients")
async def list_doctor_patients(user=Depends(get_current_user)) -> List[dict]:
    _require_approved_doctor(user)
    cursor = db.consents.find(
        {"doctor_user_id": user["id"], "status": {"$in": ["pending", "approved"]}}, {"_id": 0}
    ).sort("requested_at", -1)
    return await cursor.to_list(200)


@api_router.get("/doctor/patient/{patient_user_id}")
async def doctor_view_patient(patient_user_id: str, user=Depends(get_current_user)) -> dict:
    _require_approved_doctor(user)
    await _ensure_consent(user["id"], patient_user_id)
    patient = await db.users.find_one({"id": patient_user_id}, {"_id": 0, "password_hash": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    # Re-validate at access time: legacy patient must not have flipped to role=doctor
    if patient.get("role") == "doctor":
        raise HTTPException(status_code=403, detail="Patient role mismatch")
    profile = await db.profiles.find_one({"user_id": patient_user_id}, {"_id": 0}) or {}
    records = await db.records.find({"user_id": patient_user_id}, {"_id": 0, "data_b64": 0}).sort("created_at", -1).to_list(200)
    appointments = await db.appointments.find({"user_id": patient_user_id}, {"_id": 0}).sort("date_time", -1).to_list(100)
    return {
        "patient": {"id": patient["id"], "full_name": patient.get("full_name", ""), "email": patient.get("email", "")},
        "profile": profile,
        "records": records,
        "appointments": appointments,
    }


@api_router.post("/doctor/prescriptions")
async def create_prescription(payload: PrescriptionReq, user=Depends(get_current_user)) -> dict:
    _require_approved_doctor(user)
    await _ensure_consent(user["id"], payload.patient_user_id)
    # If member_id provided, validate it belongs to the patient
    if payload.member_id:
        owned = await db.family_members.find_one({"id": payload.member_id, "owner_id": payload.patient_user_id})
        if not owned:
            raise HTTPException(status_code=400, detail="Invalid member_id for this patient")
    rec_id = str(uuid.uuid4())
    rx_text = "\n".join([
        f"Diagnosis: {payload.diagnosis or '—'}",
        "Medications:",
        *[f"  • {m}" for m in payload.medications],
        f"Advice: {payload.advice or '—'}",
        f"Follow-up: {payload.follow_up or '—'}",
        f"Issued by Dr. {user.get('full_name', '')}",
    ])
    b64 = base64.b64encode(rx_text.encode("utf-8")).decode("utf-8")
    doc = {
        "id": rec_id,
        "user_id": payload.patient_user_id,
        "member_id": payload.member_id,
        "title": f"e-Prescription by Dr. {user.get('full_name', '')}",
        "category": "prescription",
        "notes": payload.diagnosis or "",
        "record_date": utcnow_iso(),
        "filename": f"e-rx-{rec_id[:8]}.txt",
        "content_type": "text/plain",
        "size": len(rx_text.encode("utf-8")),
        "data_b64": b64,
        "issued_by_doctor_id": user["id"],
        "issued_by_doctor_name": user.get("full_name", ""),
        "created_at": utcnow_iso(),
    }
    await db.records.insert_one(doc)
    return {k: v for k, v in doc.items() if k not in ("data_b64", "_id")}


@api_router.get("/doctor/prescriptions")
async def list_my_prescriptions(user=Depends(get_current_user)) -> List[dict]:
    """Doctor sees prescriptions they've issued."""
    _require_approved_doctor(user)
    cursor = db.records.find({"issued_by_doctor_id": user["id"]}, {"_id": 0, "data_b64": 0}).sort("created_at", -1)
    return await cursor.to_list(200)


@api_router.get("/doctor/patient/{patient_user_id}/members")
async def doctor_list_patient_members(patient_user_id: str, user=Depends(get_current_user)) -> List[dict]:
    _require_approved_doctor(user)
    await _ensure_consent(user["id"], patient_user_id)
    cursor = db.family_members.find({"owner_id": patient_user_id}, {"_id": 0}).sort("created_at", 1)
    return await cursor.to_list(50)


# ───────── Admin: doctor verification ─────────
def _require_admin(user: dict):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")


@api_router.get("/admin/doctors")
async def admin_list_doctors(user=Depends(get_current_user), status: Optional[str] = None) -> List[dict]:
    _require_admin(user)
    query = {"role": "doctor"}
    if status:
        query["doctor_status"] = status
    cursor = db.users.find(query, {"_id": 0, "password_hash": 0}).sort("created_at", -1)
    users = await cursor.to_list(200)
    # Attach doctor profile details
    out = []
    for u in users:
        d = await db.doctors.find_one({"user_id": u["id"]}, {"_id": 0}) or {}
        out.append({**u, "doctor_profile": d})
    return out


@api_router.post("/admin/doctors/{doctor_user_id}/review")
async def admin_review_doctor(doctor_user_id: str, payload: AdminReviewReq, user=Depends(get_current_user)) -> dict:
    _require_admin(user)
    target = await db.users.find_one({"id": doctor_user_id, "role": "doctor"})
    if not target:
        raise HTTPException(status_code=404, detail="Doctor not found")
    new_status = "approved" if payload.approve else "rejected"
    await db.users.update_one(
        {"id": doctor_user_id},
        {"$set": {
            "doctor_status": new_status,
            "reviewed_by": user["id"],
            "reviewed_at": utcnow_iso(),
            "rejection_reason": payload.reason if not payload.approve else "",
        }},
    )
    return {"ok": True, "doctor_status": new_status}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def _ensure_indexes():
    # TTL index on password_resets — expired tokens vanish automatically
    try:
        await db.password_resets.create_index("expires_at", expireAfterSeconds=0)
    except Exception as e:  # pragma: no cover - non-fatal
        logger.warning(f"Index creation skipped: {e}")
    # Bootstrap admin role for ADMIN_EMAIL if user exists
    admin_email = os.environ.get("ADMIN_EMAIL", "").lower()
    if admin_email:
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"role": "admin", "doctor_status": None}},
        )


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
