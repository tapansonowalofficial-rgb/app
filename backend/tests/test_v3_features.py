"""Backend tests for Health-ID v3 features:
- Family Multi-Profile CRUD with owner_id scoping
- Emergency Share (create/get/rotate/revoke) + public endpoint privacy guarantees
- Password reset flow (request-reset + reset-password)
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://health-passport-10.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@health-id.in"
DEMO_PASS = "Test@1234"


# ---------- shared fixtures ----------
@pytest.fixture(scope="module")
def demo_token():
    r = requests.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASS}, timeout=20)
    assert r.status_code == 200, f"demo login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def demo_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}"}


@pytest.fixture(scope="module")
def second_user():
    email = f"test_v3_{uuid.uuid4().hex[:8]}@health-id.in"
    pwd = "Test@1234"
    r = requests.post(f"{API}/auth/signup",
                      json={"email": email, "password": pwd, "full_name": "TEST_V3 Second", "language": "en"},
                      timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": pwd, "token": data["token"], "user": data["user"]}


@pytest.fixture(scope="module")
def second_headers(second_user):
    return {"Authorization": f"Bearer {second_user['token']}"}


# ────────────────── FAMILY MEMBERS ──────────────────
class TestFamilyMembers:
    created_id = None

    def test_create_family_member(self, demo_headers):
        payload = {
            "full_name": "TEST_FM Child One",
            "relation": "Child",
            "blood_group": "A+",
            "allergies": ["peanuts"],
            "conditions": ["asthma"],
            "emergency_contact_name": "Asha Demo",
            "emergency_contact_phone": "9876543210",
        }
        r = requests.post(f"{API}/family/members", json=payload, headers=demo_headers, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["full_name"] == "TEST_FM Child One"
        assert body["relation"] == "Child"
        assert body["blood_group"] == "A+"
        assert "id" in body and isinstance(body["id"], str)
        assert body["owner_id"]  # should be demo user id
        assert "_id" not in body
        TestFamilyMembers.created_id = body["id"]

    def test_list_includes_created(self, demo_headers):
        r = requests.get(f"{API}/family/members", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert any(m.get("id") == TestFamilyMembers.created_id for m in items)
        for m in items:
            assert "_id" not in m

    def test_update_family_member(self, demo_headers):
        assert TestFamilyMembers.created_id
        payload = {
            "full_name": "TEST_FM Child One Updated",
            "relation": "Child",
            "blood_group": "B+",
            "allergies": ["peanuts", "dust"],
        }
        r = requests.put(f"{API}/family/members/{TestFamilyMembers.created_id}",
                         json=payload, headers=demo_headers, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["full_name"] == "TEST_FM Child One Updated"
        assert body["blood_group"] == "B+"
        assert "dust" in body["allergies"]

    def test_cross_owner_cannot_update(self, second_headers):
        """User B should NOT be able to update User A's family member."""
        assert TestFamilyMembers.created_id
        payload = {"full_name": "HACKED", "relation": "Other"}
        r = requests.put(f"{API}/family/members/{TestFamilyMembers.created_id}",
                         json=payload, headers=second_headers, timeout=15)
        assert r.status_code == 404, f"expected 404 cross-owner, got {r.status_code}"

    def test_cross_owner_list_isolated(self, demo_headers, second_headers):
        """User B's family list does NOT include User A's member."""
        r = requests.get(f"{API}/family/members", headers=second_headers, timeout=15)
        assert r.status_code == 200
        items = r.json()
        assert all(m.get("id") != TestFamilyMembers.created_id for m in items)

    def test_cross_owner_cannot_delete(self, second_headers):
        assert TestFamilyMembers.created_id
        r = requests.delete(f"{API}/family/members/{TestFamilyMembers.created_id}",
                            headers=second_headers, timeout=15)
        assert r.status_code == 404

    def test_delete_family_member(self, demo_headers):
        assert TestFamilyMembers.created_id
        r = requests.delete(f"{API}/family/members/{TestFamilyMembers.created_id}",
                            headers=demo_headers, timeout=15)
        assert r.status_code == 200
        # subsequent delete should 404
        r2 = requests.delete(f"{API}/family/members/{TestFamilyMembers.created_id}",
                             headers=demo_headers, timeout=15)
        assert r2.status_code == 404

    def test_unauthenticated_list_blocked(self):
        r = requests.get(f"{API}/family/members", timeout=10)
        assert r.status_code in (401, 403)


# ────────────────── EMERGENCY SHARE + PUBLIC ──────────────────
class TestEmergencyShare:
    first_share_id = None
    rotated_share_id = None

    def test_create_share(self, demo_headers):
        r = requests.post(f"{API}/emergency/share", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        body = r.json()
        sid = body.get("share_id")
        assert sid and isinstance(sid, str)
        assert 10 <= len(sid) <= 32, f"share_id length {len(sid)} not in 10-32 (got {sid!r})"
        TestEmergencyShare.first_share_id = sid

    def test_get_share_returns_current(self, demo_headers):
        r = requests.get(f"{API}/emergency/share", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        assert r.json().get("share_id") == TestEmergencyShare.first_share_id

    def test_public_emergency_endpoint_no_auth(self):
        sid = TestEmergencyShare.first_share_id
        assert sid
        r = requests.get(f"{API}/public/emergency/{sid}", timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        # Must include emergency fields
        assert "full_name" in body
        assert "blood_group" in body
        assert "allergies" in body
        assert "emergency_contact_name" in body
        assert "emergency_contact_phone" in body
        # MUST NOT leak sensitive data
        assert "password_hash" not in body
        assert "email" not in body
        assert "records" not in body
        assert "user_id" not in body
        assert "id" not in body  # no internal id
        assert "_id" not in body

    def test_public_endpoint_invalid_share_id(self):
        r = requests.get(f"{API}/public/emergency/garbage-id-9999", timeout=10)
        assert r.status_code == 404

    def test_public_endpoint_short_id(self):
        r = requests.get(f"{API}/public/emergency/short", timeout=10)
        assert r.status_code == 404

    def test_rotate_share_invalidates_old(self, demo_headers):
        # Rotate
        r = requests.post(f"{API}/emergency/share", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        new_sid = r.json()["share_id"]
        assert new_sid and new_sid != TestEmergencyShare.first_share_id
        TestEmergencyShare.rotated_share_id = new_sid

        # New works
        r_new = requests.get(f"{API}/public/emergency/{new_sid}", timeout=15)
        assert r_new.status_code == 200

        # Old stops working
        r_old = requests.get(f"{API}/public/emergency/{TestEmergencyShare.first_share_id}", timeout=15)
        assert r_old.status_code == 404, "old share_id should be invalid after rotate"

    def test_revoke_share(self, demo_headers):
        r = requests.delete(f"{API}/emergency/share", headers=demo_headers, timeout=15)
        assert r.status_code == 200
        # GET returns null
        rg = requests.get(f"{API}/emergency/share", headers=demo_headers, timeout=15)
        assert rg.status_code == 200
        assert rg.json().get("share_id") in (None, "")
        # Public endpoint returns 404
        sid = TestEmergencyShare.rotated_share_id
        rp = requests.get(f"{API}/public/emergency/{sid}", timeout=15)
        assert rp.status_code == 404

    def test_share_endpoints_require_auth(self):
        for method, url in [
            ("GET", f"{API}/emergency/share"),
            ("POST", f"{API}/emergency/share"),
            ("DELETE", f"{API}/emergency/share"),
        ]:
            r = requests.request(method, url, timeout=10)
            assert r.status_code in (401, 403), f"{method} {url} -> {r.status_code}"


# ────────────────── PASSWORD RESET ──────────────────
class TestPasswordReset:
    """Use the freshly-created second_user so we don't disturb demo login for other tests."""

    def test_request_reset_unknown_email_returns_ok_no_url(self):
        r = requests.post(f"{API}/auth/request-reset",
                          json={"email": f"nobody_{uuid.uuid4().hex[:8]}@example.com"}, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("ok") is True
        # MUST NOT leak existence
        assert "reset_url" not in body
        assert "expires_at" not in body

    def test_request_reset_known_email_returns_url(self, second_user):
        r = requests.post(f"{API}/auth/request-reset", json={"email": second_user["email"]}, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("ok") is True
        assert body.get("reset_url"), "expected reset_url for known email in dev mode"
        assert "token=" in body["reset_url"]
        assert body.get("expires_at")
        # Stash token for next tests
        token = body["reset_url"].split("token=")[-1]
        TestPasswordReset._token = token

    def test_reset_password_short_password_rejected(self):
        token = getattr(TestPasswordReset, "_token", None)
        assert token, "must run after test_request_reset_known_email_returns_url"
        r = requests.post(f"{API}/auth/reset-password",
                          json={"token": token, "new_password": "abc"}, timeout=15)
        assert r.status_code == 400

    def test_reset_password_success_then_login(self, second_user):
        token = getattr(TestPasswordReset, "_token", None)
        assert token
        new_pw = "NewPass@2026"
        r = requests.post(f"{API}/auth/reset-password",
                          json={"token": token, "new_password": new_pw}, timeout=15)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        # Old password no longer works
        r_old = requests.post(f"{API}/auth/login",
                              json={"email": second_user["email"], "password": second_user["password"]},
                              timeout=15)
        assert r_old.status_code == 401, "old password should no longer log in"

        # New password works
        r_new = requests.post(f"{API}/auth/login",
                              json={"email": second_user["email"], "password": new_pw},
                              timeout=15)
        assert r_new.status_code == 200
        # update for downstream
        second_user["password"] = new_pw

    def test_reset_password_token_reuse_rejected(self):
        token = getattr(TestPasswordReset, "_token", None)
        assert token
        r = requests.post(f"{API}/auth/reset-password",
                          json={"token": token, "new_password": "AnotherPw@123"}, timeout=15)
        assert r.status_code == 400, "used token must be rejected on reuse"

    def test_reset_password_invalid_token(self):
        r = requests.post(f"{API}/auth/reset-password",
                          json={"token": "garbage-token-xyz", "new_password": "ValidPw@2026"}, timeout=15)
        assert r.status_code == 400


# ────────────────── REGRESSION: existing endpoints still work ──────────────────
class TestRegression:
    def test_auth_me_works(self, demo_headers):
        r = requests.get(f"{API}/auth/me", headers=demo_headers, timeout=10)
        assert r.status_code == 200
        assert r.json()["email"] == DEMO_EMAIL

    def test_profile_get(self, demo_headers):
        r = requests.get(f"{API}/profile", headers=demo_headers, timeout=10)
        assert r.status_code == 200

    def test_dashboard_stats(self, demo_headers):
        r = requests.get(f"{API}/dashboard/stats", headers=demo_headers, timeout=10)
        assert r.status_code == 200
        body = r.json()
        for k in ("records", "upcoming_appointments", "ai_messages", "profile_completeness"):
            assert k in body
