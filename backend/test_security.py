"""
AgriAI Security Verification Test Suite
=======================================
Authorized local QA suite verifying all 12 security controls against FastAPI TestClient
using isolated in-memory mocks (non-destructive, zero external calls).
"""
import io
import os
import json
import time
import hmac
import hashlib
import pytest
from PIL import Image
from fastapi.testclient import TestClient

# Ensure test runs in isolated deterministic security context
os.environ.setdefault("JWT_SECRET", "unit_test_super_strong_jwt_secret_key_for_agriai_security_audit_2026_64chars")
os.environ.setdefault("ADMIN_EMAIL", "secadmin@gmail.com")
os.environ.setdefault("ADMIN_PASSWORD", "AdminStrong#2026")

import security
import main


@pytest.fixture(autouse=True)
def reset_state_and_mock_db(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "unit_test_super_strong_jwt_secret_key_for_agriai_security_audit_2026_64chars")
    monkeypatch.setenv("ADMIN_EMAIL", "secadmin@gmail.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "AdminStrong#2026")
    monkeypatch.delenv("ADMIN_PASSWORD_HASH", raising=False)
    security.GLOBAL_RATE_LIMITER.reset_all()
    with security._REVOKED_LOCK:
        security._REVOKED_JTIS.clear()
    main.OTP_STORE.clear()

    users_db = {}
    scans_db = {
        "SCN-2026-USERA": {
            "id": "SCN-2026-USERA",
            "diseaseId": "purple_blotch",
            "diseaseName": "Purple Blotch",
            "severity": "Severe",
            "confidence": 94.2,
            "image": "/uploads/scn-a.jpg",
            "filename": "",
            "userId": "usr_a",
            "userEmail": "usera@gmail.com",
        },
        "SCN-2026-USERB": {
            "id": "SCN-2026-USERB",
            "diseaseId": "healthy",
            "diseaseName": "Healthy Onion Crop",
            "severity": "None",
            "confidence": 98.1,
            "image": "/uploads/scn-b.jpg",
            "filename": "",
            "userId": "usr_b",
            "userEmail": "userb@gmail.com",
        },
    }
    feedbacks_db = [
        {
            "id": "fb_1001",
            "user_name": "Ramesh",
            "user_email": "private_farmer@gmail.com",
            "rating": 5,
            "comment": "Accurate scan!",
            "role_or_farm": "Plot A",
            "source": "home_page",
            "created_at": "2026-01-01 10:00:00",
        }
    ]

    monkeypatch.setattr(main, "is_mongo_connected", lambda: True)
    monkeypatch.setattr(main, "require_mongo_db", lambda: None)
    monkeypatch.setattr(main, "send_welcome_registration_email", lambda *a, **kw: True)
    monkeypatch.setattr(main, "send_login_notification_email", lambda *a, **kw: True)
    monkeypatch.setattr(main, "send_admin_login_report_email", lambda *a, **kw: True)
    monkeypatch.setattr(main, "send_otp_email_with_status", lambda *a, **kw: (True, None))

    def fake_create_user(doc):
        email = doc["email"]
        if email in users_db:
            return "duplicate"
        users_db[email] = doc.copy()
        return "ok"

    def fake_save_user(doc):
        users_db[doc["email"]] = doc.copy()
        return True

    def fake_find_by_email(email):
        return users_db.get(email.strip().lower())

    def fake_find_by_id(uid):
        for u in users_db.values():
            if u.get("id") == uid:
                return u
        return None

    def fake_update_pwd(email, new_hash):
        u = users_db.get(email.strip().lower())
        if not u:
            return False
        u["password_hash"] = new_hash
        return True

    monkeypatch.setattr(main, "mongo_create_user", fake_create_user)
    monkeypatch.setattr(main, "mongo_save_user", fake_save_user)
    monkeypatch.setattr(main, "mongo_find_user_by_email", fake_find_by_email)
    monkeypatch.setattr(main, "mongo_find_user_by_id", fake_find_by_id)
    monkeypatch.setattr(main, "mongo_update_user_password", fake_update_pwd)
    monkeypatch.setattr(main, "mongo_get_all_users", lambda: list(users_db.values()))
    monkeypatch.setattr(main, "mongo_get_scan_counts_by_email", lambda: {})
    monkeypatch.setattr(main, "mongo_record_user_login", lambda *a, **kw: True)
    monkeypatch.setattr(main, "mongo_get_all_scans", lambda: list(scans_db.values()))
    monkeypatch.setattr(
        main,
        "mongo_get_scans_by_user",
        lambda user_id=None, user_email=None: [
            s for s in scans_db.values()
            if (user_id and s.get("userId") == user_id)
            or (user_email and (s.get("userEmail") or "").lower() == user_email.lower())
        ],
    )
    monkeypatch.setattr(main, "mongo_get_single_scan", lambda sid: scans_db.get(sid))
    monkeypatch.setattr(main, "mongo_delete_scan", lambda sid: scans_db.pop(sid, {}).get("filename") if sid in scans_db else None)
    monkeypatch.setattr(main, "mongo_get_all_support_requests", lambda: [])
    monkeypatch.setattr(main, "mongo_get_all_feedbacks", lambda: feedbacks_db)
    monkeypatch.setattr(main, "mongo_get_security_events", lambda limit=100: [])
    monkeypatch.setattr(main, "mongo_get_stats", lambda: {"totalScans": len(scans_db)})
    # Avoid writing real OTP records to external Mongo
    monkeypatch.setattr(main, "_save_otp_record", lambda e, r: main.OTP_STORE.__setitem__(e.strip().lower(), r))
    monkeypatch.setattr(main, "_get_otp_record", lambda e: main.OTP_STORE.get(e.strip().lower()))
    monkeypatch.setattr(main, "_delete_otp_record", lambda e: main.OTP_STORE.pop(e.strip().lower(), None))

    yield {"users": users_db, "scans": scans_db}


@pytest.fixture
def client():
    return TestClient(main.app)


def test_1_password_hashing_and_strength(client):
    ok, _ = security.validate_password_strength("password")
    assert not ok
    ok, _ = security.validate_password_strength("abc123")
    assert not ok
    ok, _ = security.validate_password_strength("Grower#2026", "farmer@gmail.com")
    assert ok

    hashed = security.hash_password("Grower#2026")
    assert hashed.startswith("$2")
    valid, rehash = security.verify_password("Grower#2026", hashed)
    assert valid and not rehash
    bad, _ = security.verify_password("WrongPwd#1", hashed)
    assert not bad

    # Weak registration rejected cleanly
    res = client.post(
        "/api/auth/register",
        json={"fullName": "Ramesh", "email": "ramesh@gmail.com", "password": "password"},
    )
    assert res.status_code == 400


def test_2_jwt_validation_revocation_and_cookies(client):
    # Register valid user -> gets bcrypt hash, access JWT, HttpOnly refresh cookie
    res = client.post(
        "/api/auth/register",
        json={"fullName": "User A", "email": "usera@gmail.com", "password": "UserPass#123"},
    )
    assert res.status_code == 200
    token = res.json()["token"]
    assert "agriai_refresh_token" in res.cookies

    # Protected endpoint works
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200

    # Forged alg=none token rejected
    hdr = security.b64url_encode(b'{"alg":"none","typ":"JWT"}')
    pld = security.b64url_encode(b'{"sub":"usr_admin_portal","role":"Administrator","exp":9999999999,"iss":"agriai-auth"}')
    forged = f"{hdr}.{pld}."
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401

    # Refresh token cannot be used as Bearer access token
    refresh_tok = security.create_jwt_token({"sub": "usr_a", "role": "Verified Gmail Grower"}, token_type="refresh")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {refresh_tok}"}).status_code == 401

    # Logout revokes access token
    out = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert out.status_code == 200
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_3_rbac_admin_and_google_takeover_protection(client, reset_state_and_mock_db):
    # Register normal user
    reg = client.post(
        "/api/auth/register",
        json={"fullName": "Normal Farmer", "email": "farmer1@gmail.com", "password": "Farmer#123"},
    )
    user_token = reg.json()["token"]

    # User blocked from ALL admin & DB routes
    for method, path in [
        ("GET", "/api/admin/users"),
        ("GET", "/api/admin/support-requests"),
        ("GET", "/api/admin/security-events"),
        ("POST", "/api/admin/backup"),
        ("GET", "/api/db/status"),
        ("POST", "/api/db/connect"),
        ("GET", "/api/stats"),
    ]:
        r = client.request(method, path, headers={"Authorization": f"Bearer {user_token}"})
        assert r.status_code == 403, f"Expected 403 for {method} {path}, got {r.status_code}"

    # Forged token claiming Administrator role for non-admin email is rejected
    fake_admin_jwt = security.create_jwt_token(
        {"sub": "usr_evil", "email": "evil@gmail.com", "role": "Administrator"}
    )
    assert client.get("/api/admin/users", headers={"Authorization": f"Bearer {fake_admin_jwt}"}).status_code == 403

    # Google login cannot hijack password-registered account or admin account
    hijack = client.post(
        "/api/auth/google",
        json={"email": "farmer1@gmail.com", "fullName": "Attacker"},
    )
    assert hijack.status_code == 403
    adm_hijack = client.post(
        "/api/auth/google",
        json={"email": "secadmin@gmail.com", "fullName": "Fake Admin"},
    )
    assert adm_hijack.status_code == 403

    # Valid admin login succeeds and accesses admin endpoints
    adm = client.post(
        "/api/auth/admin/login",
        json={"email": "secadmin@gmail.com", "password": "AdminStrong#2026"},
    )
    assert adm.status_code == 200
    adm_token = adm.json()["token"]
    assert client.get("/api/admin/users", headers={"Authorization": f"Bearer {adm_token}"}).status_code == 200


def test_4_idor_scan_access_and_deletion(client):
    token_a = security.create_jwt_token(
        {"sub": "usr_a", "email": "usera@gmail.com", "role": "Verified Gmail Grower"}
    )

    # Unauthenticated access & deletion rejected
    assert client.get("/api/scans").status_code == 401
    assert client.get("/api/scans/SCN-2026-USERB").status_code == 401
    assert client.delete("/api/scans/SCN-2026-USERB").status_code == 401

    # User A gets ONLY User A scans
    scans_a = client.get("/api/scans", headers={"Authorization": f"Bearer {token_a}"})
    assert scans_a.status_code == 200
    ids = [s["id"] for s in scans_a.json()]
    assert "SCN-2026-USERA" in ids
    assert "SCN-2026-USERB" not in ids

    # User A cannot read or delete User B scan (IDOR blocked -> 403)
    assert client.get("/api/scans/SCN-2026-USERB", headers={"Authorization": f"Bearer {token_a}"}).status_code == 403
    assert client.delete("/api/scans/SCN-2026-USERB", headers={"Authorization": f"Bearer {token_a}"}).status_code == 403

    # User A CAN delete own scan
    assert client.delete("/api/scans/SCN-2026-USERA", headers={"Authorization": f"Bearer {token_a}"}).status_code == 200


def test_5_rate_limiting_429(client):
    for i in range(5):
        r = client.post(
            "/api/auth/admin/login",
            json={"email": "secadmin@gmail.com", "password": f"WrongPass#{i}"},
        )
        assert r.status_code == 401

    blocked = client.post(
        "/api/auth/admin/login",
        json={"email": "secadmin@gmail.com", "password": "AdminStrong#2026"},
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers


def test_6_file_upload_security_and_path_traversal(client):
    # Disguised SVG/XSS payload uploaded as .jpg must be rejected
    svg_payload = b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"
    res_svg = client.post(
        "/api/predict",
        files={"image": ("evil.jpg", svg_payload, "image/jpeg")},
    )
    assert res_svg.status_code == 400

    # Random corrupted bytes uploaded as .png rejected
    res_bad = client.post(
        "/api/predict",
        files={"image": ("broken.png", b"not-a-real-image-12345", "image/png")},
    )
    assert res_bad.status_code == 400

    # Oversized file (> MAX_UPLOAD_BYTES) rejected with 413
    old_max = security.MAX_UPLOAD_BYTES
    security.MAX_UPLOAD_BYTES = 1024
    try:
        buf = io.BytesIO()
        Image.new("RGB", (200, 200), color="green").save(buf, format="JPEG")
        res_big = client.post(
            "/api/predict",
            files={"image": ("huge.jpg", buf.getvalue(), "image/jpeg")},
        )
        assert res_big.status_code == 413
    finally:
        security.MAX_UPLOAD_BYTES = old_max

    # Path traversal & SQLi-like ID guards rejected
    assert client.get("/api/scans/' OR 1=1 --", headers={"Authorization": f"Bearer {security.create_jwt_token({'sub':'usr_a','email':'usera@gmail.com','role':'Verified Gmail Grower'})}"}).status_code == 400
    assert security.contains_mongo_operator({"email": {"$ne": ""}})


def test_7_pii_headers_and_secret_redaction(client):
    # Public feedback omits reviewer email
    fb = client.get("/api/feedback")
    assert fb.status_code == 200
    assert "userEmail" not in fb.json()["feedbacks"][0]

    # Public root doesn't leak scans or user emails
    root = client.get("/")
    assert root.status_code == 200
    assert "usera@gmail.com" not in root.text

    # Security headers enforced
    assert root.headers.get("X-Content-Type-Options") == "nosniff"
    assert root.headers.get("X-Frame-Options") == "DENY"
    assert root.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"

    # HTML escaping neutralizes XSS
    escaped = security.esc("<script>alert('xss')</script>")
    assert "<script>" not in escaped

    # Secret redaction scrubs sensitive fields
    scrubbed = security._redact_dict({"password": "abc", "token": "xyz", "brevo_api_key": "k", "safe": "ok"})
    assert scrubbed == {"password": "[REDACTED]", "token": "[REDACTED]", "brevo_api_key": "[REDACTED]", "safe": "ok"}
