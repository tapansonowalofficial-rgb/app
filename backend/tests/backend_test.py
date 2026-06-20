"""Backend API tests for Health-ID."""
import os
import io
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://health-passport-10.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@health-id.in"
DEMO_PASS = "Test@1234"


@pytest.fixture(scope="session")
def demo_token():
    r = requests.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASS}, timeout=20)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def demo_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}"}


@pytest.fixture(scope="session")
def new_user():
    email = f"test_{uuid.uuid4().hex[:8]}@health-id.in"
    payload = {"email": email, "password": "Test@1234", "full_name": "Test User", "language": "en"}
    r = requests.post(f"{API}/auth/signup", json=payload, timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "token": data["token"], "user": data["user"]}


# ---------- Auth ----------
class TestAuth:
    def test_signup_returns_token_and_user(self, new_user):
        assert "token" in new_user and len(new_user["token"]) > 10
        assert new_user["user"]["email"] == new_user["email"]

    def test_signup_duplicate_email(self, new_user):
        payload = {"email": new_user["email"], "password": "Test@1234", "full_name": "Dup"}
        r = requests.post(f"{API}/auth/signup", json=payload, timeout=15)
        assert r.status_code in (400, 409), r.text

    def test_login_success(self, demo_token):
        assert isinstance(demo_token, str) and len(demo_token) > 10

    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": "WRONG"}, timeout=15)
        assert r.status_code == 401

    def test_me_with_token(self, demo_headers):
        r = requests.get(f"{API}/auth/me", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == DEMO_EMAIL
        assert "password_hash" not in body

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code in (401, 403)


# ---------- Profile ----------
class TestProfile:
    def test_get_profile_auto_init(self, new_user):
        h = {"Authorization": f"Bearer {new_user['token']}"}
        r = requests.get(f"{API}/profile", headers=h, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("user_id") == new_user["user"]["id"]

    def test_update_profile_persists(self, demo_headers):
        payload = {
            "full_name": "Asha Demo",
            "blood_group": "B+",
            "allergies": ["TEST_peanuts", "TEST_dust"],
            "emergency_contact_name": "TEST_Kin",
            "emergency_contact_phone": "9876543210",
            "phone": "9999999999",
        }
        r = requests.put(f"{API}/profile", headers=demo_headers, json=payload, timeout=15)
        assert r.status_code == 200, r.text
        # Verify via GET
        r2 = requests.get(f"{API}/profile", headers=demo_headers, timeout=15)
        assert r2.status_code == 200
        body = r2.json()
        assert body["blood_group"] == "B+"
        assert "TEST_peanuts" in body["allergies"]
        assert body["emergency_contact_phone"] == "9876543210"


# ---------- Records ----------
class TestRecords:
    rec_id = None

    def test_upload_record(self, demo_headers):
        files = {"file": ("test_report.txt", io.BytesIO(b"sample lab report content"), "text/plain")}
        data = {"title": "TEST_Lab Report", "category": "lab_report", "notes": "TEST sample", "record_date": "2025-01-15"}
        r = requests.post(f"{API}/records/upload", headers=demo_headers, files=files, data=data, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "data_b64" not in body
        assert body["title"] == "TEST_Lab Report"
        assert body["category"] == "lab_report"
        TestRecords.rec_id = body["id"]

    def test_list_records_no_b64(self, demo_headers):
        r = requests.get(f"{API}/records", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert all("data_b64" not in i for i in items)
        assert any(i["id"] == TestRecords.rec_id for i in items)

    def test_filter_by_category(self, demo_headers):
        r = requests.get(f"{API}/records", headers=demo_headers, params={"category": "lab_report"}, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert all(i["category"] == "lab_report" for i in items)

    def test_search_q(self, demo_headers):
        r = requests.get(f"{API}/records", headers=demo_headers, params={"q": "TEST_Lab"}, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert any(TestRecords.rec_id == i["id"] for i in items)

    def test_get_file_b64(self, demo_headers):
        assert TestRecords.rec_id
        r = requests.get(f"{API}/records/{TestRecords.rec_id}/file", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert "data_b64" in body and body["filename"] == "test_report.txt"

    def test_delete_record(self, demo_headers):
        assert TestRecords.rec_id
        r = requests.delete(f"{API}/records/{TestRecords.rec_id}", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        r2 = requests.get(f"{API}/records/{TestRecords.rec_id}/file", headers=demo_headers, timeout=15)
        assert r2.status_code == 404


# ---------- Appointments ----------
class TestAppointments:
    apt_id = None

    def test_create_appointment(self, demo_headers):
        payload = {
            "doctor_name": "TEST_Dr Sharma",
            "specialty": "Cardiology",
            "hospital": "TEST_Apollo",
            "date_time": "2026-03-15T10:00:00+05:30",
            "reason": "TEST_Checkup",
            "status": "scheduled",
        }
        r = requests.post(f"{API}/appointments", headers=demo_headers, json=payload, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["doctor_name"] == "TEST_Dr Sharma"
        assert "id" in body
        TestAppointments.apt_id = body["id"]

    def test_list_appointments(self, demo_headers):
        r = requests.get(f"{API}/appointments", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert any(i["id"] == TestAppointments.apt_id for i in items)

    def test_update_appointment(self, demo_headers):
        payload = {
            "doctor_name": "TEST_Dr Sharma",
            "specialty": "Cardiology Updated",
            "hospital": "TEST_Apollo",
            "date_time": "2026-04-20T11:00:00+05:30",
            "status": "scheduled",
        }
        r = requests.put(f"{API}/appointments/{TestAppointments.apt_id}", headers=demo_headers, json=payload, timeout=15)
        assert r.status_code == 200
        assert r.json()["specialty"] == "Cardiology Updated"

    def test_delete_appointment(self, demo_headers):
        r = requests.delete(f"{API}/appointments/{TestAppointments.apt_id}", headers=demo_headers, timeout=15)
        assert r.status_code == 200


# ---------- AI ----------
class TestAI:
    session_id = f"test_sess_{uuid.uuid4().hex[:8]}"

    def test_ai_chat_first_turn(self, demo_headers):
        payload = {"session_id": TestAI.session_id, "message": "What is HbA1c in one short sentence?", "language": "en"}
        r = requests.post(f"{API}/ai/chat", headers=demo_headers, json=payload, timeout=60)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "reply" in body and len(body["reply"]) > 5

    def test_ai_chat_multi_turn(self, demo_headers):
        payload = {"session_id": TestAI.session_id, "message": "And what is a normal range?", "language": "en"}
        r = requests.post(f"{API}/ai/chat", headers=demo_headers, json=payload, timeout=60)
        assert r.status_code == 200, r.text
        assert len(r.json()["reply"]) > 5

    def test_ai_history(self, demo_headers):
        r = requests.get(f"{API}/ai/history/{TestAI.session_id}", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        msgs = r.json()
        # 2 user + 2 assistant
        assert len(msgs) >= 4
        roles = [m["role"] for m in msgs]
        assert "user" in roles and "assistant" in roles


# ---------- Dashboard ----------
class TestDashboard:
    def test_dashboard_stats(self, demo_headers):
        r = requests.get(f"{API}/dashboard/stats", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        body = r.json()
        for k in ("records", "upcoming_appointments", "ai_messages", "profile_completeness"):
            assert k in body
        assert 0 <= body["profile_completeness"] <= 100


# ---------- Timeline (NEW) ----------
class TestTimeline:
    def test_timeline_requires_auth(self):
        r = requests.get(f"{API}/timeline", timeout=15)
        assert r.status_code in (401, 403)

    def test_timeline_returns_list_of_items(self, demo_headers):
        # Seed: create a record + appointment so timeline has data
        files = {"file": ("tl.txt", io.BytesIO(b"timeline seed"), "text/plain")}
        data = {"title": "TEST_TL Record", "category": "lab_report", "notes": "", "record_date": "2025-02-01"}
        rec = requests.post(f"{API}/records/upload", headers=demo_headers, files=files, data=data, timeout=20).json()
        apt = requests.post(f"{API}/appointments", headers=demo_headers, json={
            "doctor_name": "TEST_TL Doctor", "specialty": "GP",
            "hospital": "TEST_TL Hosp", "date_time": "2026-05-10T10:00:00+05:30",
            "status": "scheduled"
        }, timeout=15).json()

        r = requests.get(f"{API}/timeline", headers=demo_headers, params={"limit": 30}, timeout=20)
        assert r.status_code == 200, r.text
        items = r.json()
        assert isinstance(items, list)
        assert len(items) <= 30
        # Validate shape of each item
        for it in items:
            assert "type" in it and it["type"] in ("record", "appointment", "ai")
            assert "title" in it
            assert "subtitle" in it
            assert "at" in it
            assert "ref_id" in it
        # Verify our seeded record is present with title-cased subtitle
        rec_match = [i for i in items if i["type"] == "record" and i.get("ref_id") == rec["id"]]
        assert rec_match, "seeded record missing from timeline"
        assert rec_match[0]["subtitle"] == "Lab Report"
        # Verify our seeded appointment present
        apt_match = [i for i in items if i["type"] == "appointment" and i.get("ref_id") == apt["id"]]
        assert apt_match, "seeded appointment missing from timeline"

        # Verify desc sort by `at`
        ats = [i["at"] for i in items if i.get("at")]
        assert ats == sorted(ats, reverse=True)

        # Cleanup
        requests.delete(f"{API}/records/{rec['id']}", headers=demo_headers, timeout=15)
        requests.delete(f"{API}/appointments/{apt['id']}", headers=demo_headers, timeout=15)

    def test_timeline_limit_param(self, demo_headers):
        r = requests.get(f"{API}/timeline", headers=demo_headers, params={"limit": 3}, timeout=15)
        assert r.status_code == 200
        assert len(r.json()) <= 3
