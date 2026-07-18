"""Iteration 6 tests:
- Admin doctor verification workflow (list, approve, reject)
- Doctor pending-status gate (403 on protected endpoints until approved)
- Member-scoped e-prescriptions (routed to family_member id when provided)
- SendGrid graceful fallback (no crash, returns 200 with reset_url in dev mode)
"""
import os
import uuid
import time

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://health-passport-10.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

PATIENT = {"email": "demo@health-id.in", "password": "Test@1234"}
DOCTOR = {"email": "doc@health-id.in", "password": "Doc@1234"}
ADMIN = {"email": "admin@health-id.in", "password": "Admin@1234"}


def _login(email, password):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=15)
    if r.status_code != 200:
        return None, None
    data = r.json()
    return data["token"], data["user"]


def _headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


def _signup_pending_doctor():
    """Create a fresh doctor (starts with doctor_status='pending')."""
    email = f"pending-doc-{uuid.uuid4().hex[:8]}@health-id.in"
    r = requests.post(f"{API}/auth/signup", json={
        "email": email, "password": "Doc@1234",
        "full_name": f"Pending Doc {email[:12]}", "role": "doctor",
    }, timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["user"]["role"] == "doctor"
    assert body["user"].get("doctor_status") == "pending", f"Expected pending, got {body['user']}"
    return body["token"], body["user"], email


# ─────────────── Admin auth & seeded admin ───────────────
class TestAdminAuth:
    def test_admin_login_role_admin(self):
        token, user = _login(**ADMIN)
        assert token is not None, "admin@health-id.in login failed — check seeding/ADMIN_EMAIL bootstrap"
        assert user["role"] == "admin"

    def test_non_admin_cannot_list_doctors(self):
        p_token, _ = _login(**PATIENT)
        r = requests.get(f"{API}/admin/doctors", headers=_headers(p_token), timeout=15)
        assert r.status_code == 403

        d_token, _ = _login(**DOCTOR)
        r = requests.get(f"{API}/admin/doctors", headers=_headers(d_token), timeout=15)
        assert r.status_code == 403


# ─────────────── Admin doctor list + review approve/reject ───────────────
class TestAdminDoctorReview:
    def test_list_doctors_and_filter_by_status(self):
        a_token, _ = _login(**ADMIN)
        # Create pending doctor first so pending list is non-empty
        _, pending_user, _ = _signup_pending_doctor()

        # All doctors list
        r = requests.get(f"{API}/admin/doctors", headers=_headers(a_token), timeout=15)
        assert r.status_code == 200
        all_docs = r.json()
        assert isinstance(all_docs, list)
        assert any(d["id"] == pending_user["id"] for d in all_docs)
        assert all(d.get("role") == "doctor" for d in all_docs)
        # Ensure _id not leaked
        assert all("_id" not in d for d in all_docs)

        # Filter pending
        r = requests.get(f"{API}/admin/doctors?status=pending", headers=_headers(a_token), timeout=15)
        assert r.status_code == 200
        pending_list = r.json()
        assert all(d.get("doctor_status") == "pending" for d in pending_list)
        assert any(d["id"] == pending_user["id"] for d in pending_list)

    def test_approve_flow(self):
        a_token, _ = _login(**ADMIN)
        _, pending_user, email = _signup_pending_doctor()

        r = requests.post(
            f"{API}/admin/doctors/{pending_user['id']}/review",
            headers=_headers(a_token),
            json={"approve": True},
            timeout=15,
        )
        assert r.status_code == 200
        body = r.json()
        assert body == {"ok": True, "doctor_status": "approved"}

        # Verify shows in ?status=approved
        r = requests.get(f"{API}/admin/doctors?status=approved", headers=_headers(a_token), timeout=15)
        assert r.status_code == 200
        assert any(d["id"] == pending_user["id"] and d["doctor_status"] == "approved" for d in r.json())

    def test_reject_flow_stores_reason(self):
        a_token, _ = _login(**ADMIN)
        _, pending_user, _ = _signup_pending_doctor()

        r = requests.post(
            f"{API}/admin/doctors/{pending_user['id']}/review",
            headers=_headers(a_token),
            json={"approve": False, "reason": "Invalid license number"},
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json() == {"ok": True, "doctor_status": "rejected"}

        r = requests.get(f"{API}/admin/doctors?status=rejected", headers=_headers(a_token), timeout=15)
        rejected = r.json()
        target = next((d for d in rejected if d["id"] == pending_user["id"]), None)
        assert target is not None
        assert target.get("rejection_reason") == "Invalid license number"

    def test_review_unknown_doctor_404(self):
        a_token, _ = _login(**ADMIN)
        r = requests.post(
            f"{API}/admin/doctors/nonexistent-id-xyz/review",
            headers=_headers(a_token),
            json={"approve": True},
            timeout=15,
        )
        assert r.status_code == 404

    def test_non_admin_review_blocked(self):
        p_token, _ = _login(**PATIENT)
        d_token, _ = _login(**DOCTOR)
        _, pending_user, _ = _signup_pending_doctor()
        for tok in (p_token, d_token):
            r = requests.post(
                f"{API}/admin/doctors/{pending_user['id']}/review",
                headers=_headers(tok),
                json={"approve": True},
                timeout=15,
            )
            assert r.status_code == 403


# ─────────────── Doctor pending-status gate ───────────────
class TestDoctorPendingGate:
    def test_pending_doctor_blocked_from_protected_endpoints(self):
        token, user, _ = _signup_pending_doctor()
        h = _headers(token)

        # /consent/request
        r = requests.post(f"{API}/consent/request",
                          headers=h,
                          json={"patient_email": PATIENT["email"], "purpose": "test"},
                          timeout=15)
        assert r.status_code == 403
        assert "pending" in r.text.lower() or "verification" in r.text.lower()

        # /doctor/patients
        r = requests.get(f"{API}/doctor/patients", headers=h, timeout=15)
        assert r.status_code == 403

        # /doctor/prescriptions POST
        r = requests.post(f"{API}/doctor/prescriptions",
                          headers=h,
                          json={"patient_user_id": "any", "medications": ["x"]},
                          timeout=15)
        assert r.status_code == 403

        # /doctor/patient/{id}/members
        r = requests.get(f"{API}/doctor/patient/any-id/members", headers=h, timeout=15)
        assert r.status_code == 403

    def test_approved_doctor_can_call_protected_endpoints(self):
        token, user, _ = _signup_pending_doctor()
        a_token, _ = _login(**ADMIN)
        # approve
        r = requests.post(
            f"{API}/admin/doctors/{user['id']}/review",
            headers=_headers(a_token), json={"approve": True}, timeout=15,
        )
        assert r.status_code == 200

        # Now /doctor/patients should return 200 (empty list)
        r = requests.get(f"{API}/doctor/patients", headers=_headers(token), timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

        # /consent/request works (subject to patient response later)
        r = requests.post(f"{API}/consent/request",
                          headers=_headers(token),
                          json={"patient_email": PATIENT["email"], "purpose": "iter6 gate test"},
                          timeout=15)
        assert r.status_code == 200, r.text

    def test_rejected_doctor_also_blocked(self):
        token, user, _ = _signup_pending_doctor()
        a_token, _ = _login(**ADMIN)
        requests.post(
            f"{API}/admin/doctors/{user['id']}/review",
            headers=_headers(a_token), json={"approve": False, "reason": "bad"}, timeout=15,
        )
        r = requests.get(f"{API}/doctor/patients", headers=_headers(token), timeout=15)
        assert r.status_code == 403


# ─────────────── Member-scoped e-prescription ───────────────
class TestMemberScopedRx:
    def test_rx_persists_member_id_and_scoping(self):
        # Doctor is already approved (doc@health-id.in has approved consent on demo)
        d_token, d_user = _login(**DOCTOR)
        p_token, p_user = _login(**PATIENT)

        # Ensure approved consent exists (login flow may have seeded it)
        r = requests.post(f"{API}/consent/request",
                          headers=_headers(d_token),
                          json={"patient_email": PATIENT["email"], "purpose": "member-rx test"},
                          timeout=15)
        assert r.status_code == 200, r.text
        consent = r.json()
        if consent["status"] == "pending":
            r = requests.post(f"{API}/consent/{consent['id']}/respond",
                              headers=_headers(p_token), json={"approve": True}, timeout=15)
            assert r.status_code == 200

        # Get / create family member
        members = requests.get(f"{API}/family/members", headers=_headers(p_token), timeout=15).json()
        if not members:
            r = requests.post(f"{API}/family/members",
                              headers=_headers(p_token),
                              json={"full_name": "TEST_Member_v6", "relation": "Sibling"},
                              timeout=15)
            assert r.status_code == 200
            member = r.json()
        else:
            member = members[0]
        member_id = member["id"]

        # Doctor lists patient's members via /doctor/patient/{id}/members
        r = requests.get(f"{API}/doctor/patient/{p_user['id']}/members",
                         headers=_headers(d_token), timeout=15)
        assert r.status_code == 200
        assert any(m["id"] == member_id for m in r.json())

        # Post prescription with member_id set
        r = requests.post(f"{API}/doctor/prescriptions",
                          headers=_headers(d_token),
                          json={
                              "patient_user_id": p_user["id"],
                              "medications": ["Amoxicillin 500mg tds x 5d"],
                              "diagnosis": "URI (member)",
                              "member_id": member_id,
                          },
                          timeout=15)
        assert r.status_code == 200, r.text
        rx = r.json()
        assert rx["member_id"] == member_id
        assert rx["category"] == "prescription"
        rx_id = rx["id"]

        # Patient GET /api/records?member_id=<member> should include it
        r = requests.get(f"{API}/records?member_id={member_id}",
                         headers=_headers(p_token), timeout=15)
        assert r.status_code == 200
        assert any(rec["id"] == rx_id for rec in r.json())

        # Patient GET /api/records?member_id=self should NOT include it
        r = requests.get(f"{API}/records?member_id=self",
                         headers=_headers(p_token), timeout=15)
        assert r.status_code == 200
        assert all(rec["id"] != rx_id for rec in r.json()), \
            "Member-scoped Rx leaked into 'self' bucket"

        # Cleanup: delete Rx
        requests.delete(f"{API}/records/{rx_id}", headers=_headers(p_token), timeout=15)

    def test_rx_bad_member_id_rejected(self):
        d_token, d_user = _login(**DOCTOR)
        p_token, p_user = _login(**PATIENT)

        # Ensure approved consent
        r = requests.post(f"{API}/consent/request",
                          headers=_headers(d_token),
                          json={"patient_email": PATIENT["email"], "purpose": "bad member id"},
                          timeout=15)
        consent = r.json()
        if consent.get("status") == "pending":
            requests.post(f"{API}/consent/{consent['id']}/respond",
                          headers=_headers(p_token), json={"approve": True}, timeout=15)

        # Random UUID that doesn't belong to this patient
        bogus_member_id = str(uuid.uuid4())
        r = requests.post(f"{API}/doctor/prescriptions",
                          headers=_headers(d_token),
                          json={
                              "patient_user_id": p_user["id"],
                              "medications": ["X"],
                              "member_id": bogus_member_id,
                          },
                          timeout=15)
        assert r.status_code == 400


# ─────────────── SendGrid graceful fallback ───────────────
class TestSendGridFallback:
    def test_request_reset_known_email_no_crash_returns_url(self):
        r = requests.post(f"{API}/auth/request-reset",
                          json={"email": PATIENT["email"]},
                          timeout=15)
        assert r.status_code == 200, f"crashed: {r.status_code} {r.text}"
        body = r.json()
        assert body["ok"] is True
        assert "reset_url" in body
        assert body["reset_url"].startswith("http") or body["reset_url"].startswith("/reset?")
        assert "token=" in body["reset_url"]
        assert body.get("email_sent") is False  # SendGrid not configured

    def test_request_reset_unknown_email_no_crash(self):
        r = requests.post(f"{API}/auth/request-reset",
                          json={"email": f"unknown-{uuid.uuid4().hex[:8]}@health-id.in"},
                          timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body["ok"] is True
        # Anti-enumeration branch
        assert "reset_url" not in body
