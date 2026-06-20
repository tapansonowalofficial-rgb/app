"""Health-ID v4 feature tests:
- DEV_MODE gated /api/auth/request-reset
- Per-family-member scoping on records & appointments
- Doctor portal (signup/login/profile), consents lifecycle, e-prescriptions
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://health-passport-10.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

# Pre-seeded credentials
PATIENT_EMAIL = "demo@health-id.in"
PATIENT_PASS = "Test@1234"
DOCTOR_EMAIL = "doc@health-id.in"
DOCTOR_PASS = "Doc@1234"


def _login(email, password):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=30)
    assert r.status_code == 200, f"login failed for {email}: {r.status_code} {r.text}"
    return r.json()["token"], r.json()["user"]


def _hdr(tok):
    return {"Authorization": f"Bearer {tok}"}


@pytest.fixture(scope="module")
def patient():
    tok, u = _login(PATIENT_EMAIL, PATIENT_PASS)
    return {"token": tok, "user": u}


@pytest.fixture(scope="module")
def doctor():
    tok, u = _login(DOCTOR_EMAIL, DOCTOR_PASS)
    return {"token": tok, "user": u}


# ─────────────────── DEV_MODE gate on request-reset ───────────────────
class TestRequestResetDevMode:
    def test_unknown_email_anti_enumeration_ok_no_404(self):
        r = requests.post(f"{API}/auth/request-reset", json={"email": f"nobody_{uuid.uuid4().hex[:8]}@nope.in"}, timeout=20)
        assert r.status_code == 200
        body = r.json()
        assert body == {"ok": True}, f"Unknown email must return ONLY {{ok:true}}, got {body}"
        assert "reset_url" not in body

    def test_known_email_dev_mode_returns_reset_url(self):
        r = requests.post(f"{API}/auth/request-reset", json={"email": PATIENT_EMAIL}, timeout=20)
        assert r.status_code == 200
        body = r.json()
        assert body["ok"] is True
        assert "reset_url" in body, f"DEV_MODE=true should expose reset_url, got {body}"
        assert "/reset?token=" in body["reset_url"]


# ─────────────────── Doctor login & role gating ───────────────────
class TestDoctorAuth:
    def test_doctor_login_role(self, doctor):
        assert doctor["user"].get("role") == "doctor"

    def test_patient_login_role(self, patient):
        assert patient["user"].get("role") == "patient"

    def test_doctor_profile_endpoint(self, doctor):
        r = requests.get(f"{API}/doctor/profile", headers=_hdr(doctor["token"]), timeout=20)
        assert r.status_code == 200
        b = r.json()
        assert "email" in b and "full_name" in b
        assert b["email"] == DOCTOR_EMAIL

    def test_patient_forbidden_from_doctor_routes(self, patient):
        r = requests.get(f"{API}/doctor/profile", headers=_hdr(patient["token"]), timeout=20)
        assert r.status_code == 403
        r2 = requests.get(f"{API}/doctor/patients", headers=_hdr(patient["token"]), timeout=20)
        assert r2.status_code == 403

    def test_doctor_signup_creates_doctor_role(self):
        email = f"TEST_doc_{uuid.uuid4().hex[:8]}@health-id.in"
        r = requests.post(f"{API}/auth/signup", json={
            "email": email, "password": "Doc@1234",
            "full_name": "Test Doc", "role": "doctor"
        }, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["user"]["role"] == "doctor"
        # profile endpoint works → doctors row exists
        r2 = requests.get(f"{API}/doctor/profile", headers=_hdr(body["token"]), timeout=20)
        assert r2.status_code == 200


# ─────────────────── Consent flow ───────────────────
class TestConsentFlow:
    def test_full_request_approve_revoke_cycle(self, patient):
        # fresh doctor for clean lifecycle
        d_email = f"TEST_doc_{uuid.uuid4().hex[:8]}@health-id.in"
        r = requests.post(f"{API}/auth/signup", json={
            "email": d_email, "password": "Doc@1234",
            "full_name": "Lifecycle Doc", "role": "doctor"
        }, timeout=20)
        d_tok = r.json()["token"]

        # 1) Request consent by patient_email
        r = requests.post(f"{API}/consent/request",
                          json={"patient_email": PATIENT_EMAIL, "purpose": "checkup"},
                          headers=_hdr(d_tok), timeout=20)
        assert r.status_code == 200, r.text
        c = r.json()
        assert c["status"] == "pending"
        cid = c["id"]

        # 2) Idempotent — same request returns existing
        r2 = requests.post(f"{API}/consent/request",
                           json={"patient_email": PATIENT_EMAIL, "purpose": "checkup"},
                           headers=_hdr(d_tok), timeout=20)
        assert r2.status_code == 200
        assert r2.json()["id"] == cid

        # 3) Cross-self rejection (doctor requests own email — must be 400 or 404 if not patient)
        r3 = requests.post(f"{API}/consent/request",
                           json={"patient_email": d_email, "purpose": "x"},
                           headers=_hdr(d_tok), timeout=20)
        assert r3.status_code in (400, 404)

        # 4) Patient sees incoming
        r4 = requests.get(f"{API}/consent/incoming", headers=_hdr(patient["token"]), timeout=20)
        assert r4.status_code == 200
        assert any(x["id"] == cid for x in r4.json())

        # 5) Doctor cannot access patient yet (no approved consent)
        r5 = requests.get(f"{API}/doctor/patient/{patient['user']['id']}", headers=_hdr(d_tok), timeout=20)
        assert r5.status_code == 403

        # 6) Patient approves
        r6 = requests.post(f"{API}/consent/{cid}/respond", json={"approve": True},
                           headers=_hdr(patient["token"]), timeout=20)
        assert r6.status_code == 200
        assert r6.json()["status"] == "approved"

        # 7) Doctor can now see patient
        r7 = requests.get(f"{API}/doctor/patient/{patient['user']['id']}", headers=_hdr(d_tok), timeout=20)
        assert r7.status_code == 200
        body = r7.json()
        assert body["patient"]["id"] == patient["user"]["id"]
        assert "records" in body and "appointments" in body and "profile" in body

        # 8) Subsequent respond returns 400
        r8 = requests.post(f"{API}/consent/{cid}/respond", json={"approve": True},
                           headers=_hdr(patient["token"]), timeout=20)
        assert r8.status_code == 400

        # 9) e-Prescription creates record in patient vault
        r9 = requests.post(f"{API}/doctor/prescriptions", json={
            "patient_user_id": patient["user"]["id"],
            "medications": ["Paracetamol 500mg", "Vitamin C 1000mg"],
            "diagnosis": "Common cold", "advice": "Rest", "follow_up": "1 week"
        }, headers=_hdr(d_tok), timeout=20)
        assert r9.status_code == 200, r9.text
        rx = r9.json()
        assert rx["category"] == "prescription"
        assert rx["issued_by_doctor_id"]
        assert "_id" not in rx
        rx_id = rx["id"]

        # verify it lands in patient's records
        r10 = requests.get(f"{API}/records", headers=_hdr(patient["token"]), timeout=20)
        assert r10.status_code == 200
        assert any(rec["id"] == rx_id for rec in r10.json())

        # 10) Doctor sees pending+approved list
        r11 = requests.get(f"{API}/doctor/patients", headers=_hdr(d_tok), timeout=20)
        assert r11.status_code == 200
        assert any(c["id"] == cid for c in r11.json())

        # 11) Revoke (by patient) — doctor loses access
        r12 = requests.post(f"{API}/consent/{cid}/revoke", headers=_hdr(patient["token"]), timeout=20)
        assert r12.status_code == 200

        r13 = requests.get(f"{API}/doctor/patient/{patient['user']['id']}", headers=_hdr(d_tok), timeout=20)
        assert r13.status_code == 403

        # 12) Prescription without consent → 403
        r14 = requests.post(f"{API}/doctor/prescriptions", json={
            "patient_user_id": patient["user"]["id"], "medications": ["X"]
        }, headers=_hdr(d_tok), timeout=20)
        assert r14.status_code == 403


# ─────────────────── Per-family-member scoping ───────────────────
class TestMemberScoping:
    @pytest.fixture(scope="class")
    def member_id(self, patient):
        # create a family member for this run
        r = requests.post(f"{API}/family/members",
                          json={"full_name": f"TEST_FM_{uuid.uuid4().hex[:6]}", "relation": "spouse"},
                          headers=_hdr(patient["token"]), timeout=20)
        assert r.status_code == 200, r.text
        mid = r.json()["id"]
        yield mid
        # cleanup
        requests.delete(f"{API}/family/members/{mid}", headers=_hdr(patient["token"]), timeout=20)

    def test_appointment_member_id_tagging(self, patient, member_id):
        # Self appointment
        r1 = requests.post(f"{API}/appointments", json={
            "doctor_name": "TEST_SelfDoc", "date_time": "2026-05-01T10:00:00Z"
        }, headers=_hdr(patient["token"]), timeout=20)
        assert r1.status_code == 200
        self_apt_id = r1.json()["id"]
        assert r1.json().get("member_id") is None

        # Member appointment
        r2 = requests.post(f"{API}/appointments", json={
            "doctor_name": "TEST_MemDoc", "date_time": "2026-05-02T10:00:00Z", "member_id": member_id
        }, headers=_hdr(patient["token"]), timeout=20)
        assert r2.status_code == 200
        mem_apt_id = r2.json()["id"]
        assert r2.json()["member_id"] == member_id

        # Filter ?member_id=self
        r3 = requests.get(f"{API}/appointments?member_id=self", headers=_hdr(patient["token"]), timeout=20)
        ids = [a["id"] for a in r3.json()]
        assert self_apt_id in ids
        assert mem_apt_id not in ids

        # Filter by member id
        r4 = requests.get(f"{API}/appointments?member_id={member_id}", headers=_hdr(patient["token"]), timeout=20)
        ids = [a["id"] for a in r4.json()]
        assert mem_apt_id in ids
        assert self_apt_id not in ids

        # cleanup
        requests.delete(f"{API}/appointments/{self_apt_id}", headers=_hdr(patient["token"]))
        requests.delete(f"{API}/appointments/{mem_apt_id}", headers=_hdr(patient["token"]))

    def test_records_invalid_member_id_rejected(self, patient):
        files = {"file": ("x.txt", b"hello", "text/plain")}
        data = {"title": "TEST_bad", "category": "other", "member_id": "not-a-real-id"}
        r = requests.post(f"{API}/records/upload", data=data, files=files,
                         headers=_hdr(patient["token"]), timeout=20)
        assert r.status_code == 400

    def test_records_member_scoping(self, patient, member_id):
        # self record
        f1 = {"file": ("a.txt", b"self-data", "text/plain")}
        d1 = {"title": "TEST_self_rec", "category": "other"}
        r1 = requests.post(f"{API}/records/upload", data=d1, files=f1,
                          headers=_hdr(patient["token"]), timeout=20)
        assert r1.status_code == 200, r1.text
        self_id = r1.json()["id"]

        # member record
        f2 = {"file": ("b.txt", b"mem-data", "text/plain")}
        d2 = {"title": "TEST_mem_rec", "category": "other", "member_id": member_id}
        r2 = requests.post(f"{API}/records/upload", data=d2, files=f2,
                          headers=_hdr(patient["token"]), timeout=20)
        assert r2.status_code == 200, r2.text
        mem_id = r2.json()["id"]
        assert r2.json()["member_id"] == member_id

        # ?member_id=self
        r3 = requests.get(f"{API}/records?member_id=self", headers=_hdr(patient["token"]), timeout=20)
        ids = [x["id"] for x in r3.json()]
        assert self_id in ids and mem_id not in ids

        # ?member_id=<member_id>
        r4 = requests.get(f"{API}/records?member_id={member_id}", headers=_hdr(patient["token"]), timeout=20)
        ids = [x["id"] for x in r4.json()]
        assert mem_id in ids and self_id not in ids

        # cleanup
        requests.delete(f"{API}/records/{self_id}", headers=_hdr(patient["token"]))
        requests.delete(f"{API}/records/{mem_id}", headers=_hdr(patient["token"]))


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
