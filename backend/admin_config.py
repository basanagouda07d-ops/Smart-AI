"""
AlliumAI Permanent Administrator Credentials & Security Configuration
===================================================================
Reads administrator credentials from environment variables (ADMIN_EMAIL /
ADMIN_PASSWORD_HASH / ADMIN_PASSWORD) first for cloud deployments, falling back
to backend/admin.txt locally. Supports bcrypt-hashed admin credentials and
never returns plaintext passwords in profile dictionaries.
"""
import os
import hmac
from typing import Optional, Tuple, Dict, Any

from security import hash_password, verify_password

ADMIN_TXT_PATH = os.path.join(os.path.dirname(__file__), "admin.txt")


def _load_admin_config() -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """
    Returns (admin_email, password_hash, plaintext_password_if_legacy).
    """
    env_email = (os.getenv("ADMIN_EMAIL") or "").strip().lower()
    env_hash = (os.getenv("ADMIN_PASSWORD_HASH") or "").strip()
    env_pwd = (os.getenv("ADMIN_PASSWORD") or "").strip()

    file_email: Optional[str] = None
    file_hash: Optional[str] = None
    file_pwd: Optional[str] = None

    if os.path.exists(ADMIN_TXT_PATH):
        try:
            with open(ADMIN_TXT_PATH, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    key, val = line.split("=", 1)
                    k = key.strip().lower()
                    v = val.strip()
                    if not v:
                        continue
                    if "gmail" in k or "email" in k or "user" in k:
                        file_email = v.lower()
                    elif "hash" in k:
                        file_hash = v
                    elif "password" in k or "pass" in k:
                        if v.startswith(("$2a$", "$2b$", "$2y$", "$pbkdf2_sha256$")):
                            file_hash = v
                        else:
                            file_pwd = v
        except Exception as e:
            print(f"[AdminConfig] Warning reading admin.txt: {e}")

    resolved_email = env_email or file_email or "agriai456@gmail.com"
    resolved_hash = env_hash or file_hash
    resolved_pwd = env_pwd or file_pwd

    # If a password hash is present from env or file, prefer it over plaintext fallback
    if env_hash:
        resolved_pwd = None
    elif env_pwd:
        resolved_hash = None

    return resolved_email, resolved_hash, resolved_pwd


def load_admin_credentials_from_file():
    """Compatibility helper returning (email, password_or_hash_indicator)."""
    email, pwd_hash, pwd_plain = _load_admin_config()
    return email or "agriai456@gmail.com", (pwd_hash or pwd_plain or "")


def get_admin_email() -> str:
    """Returns active administrator email from environment or backend/admin.txt."""
    email, _, _ = _load_admin_config()
    return email or "agriai456@gmail.com"


def _build_safe_admin_profile(admin_email: str) -> Dict[str, Any]:
    return {
        "id": "usr_admin_portal",
        "email": admin_email,
        "full_name": "AlliumAI System Administrator",
        "role": "Administrator",
        "farm_name": "AlliumAI Operations Center",
        "acreage": "Enterprise Core",
        "region": "Central Control",
        "auth_provider": "admin_portal",
        "created_at": "2026-01-01 00:00:00",
    }


def get_permanent_admin_profiles() -> Dict[str, Dict[str, Any]]:
    """Returns safe administrator profile metadata without plaintext secrets."""
    admin_email = get_admin_email()
    return {admin_email: _build_safe_admin_profile(admin_email)}


def verify_permanent_admin(email: str, password: str) -> Optional[Dict[str, Any]]:
    """
    Validates provided credentials against ADMIN_EMAIL + ADMIN_PASSWORD_HASH /
    ADMIN_PASSWORD or backend/admin.txt using constant-time / bcrypt verification.
    Never falls back to a hardcoded default password in source code.
    """
    clean_email = (email or "").strip().lower()
    clean_pwd = (password or "").strip()
    if not clean_email or not clean_pwd:
        return None

    admin_email, pwd_hash, pwd_plain = _load_admin_config()
    if not admin_email:
        return None

    if not hmac.compare_digest(clean_email, admin_email.lower()):
        return None

    if pwd_hash:
        ok, _ = verify_password(clean_pwd, pwd_hash)
        return _build_safe_admin_profile(admin_email) if ok else None

    if pwd_plain:
        ok = hmac.compare_digest(clean_pwd, pwd_plain)
        return _build_safe_admin_profile(admin_email) if ok else None

    print("[AdminConfig] Security notice: No ADMIN_PASSWORD or ADMIN_PASSWORD_HASH configured.")
    return None


def get_permanent_admin_by_id(admin_id: str) -> Optional[Dict[str, Any]]:
    profiles = get_permanent_admin_profiles()
    for profile in profiles.values():
        if profile.get("id") == admin_id:
            return profile.copy()
    return None


def get_permanent_admin_by_email(email: str) -> Optional[Dict[str, Any]]:
    clean_email = (email or "").strip().lower()
    profiles = get_permanent_admin_profiles()
    profile = profiles.get(clean_email)
    return profile.copy() if profile else None


def update_admin_password_in_file(new_password: str) -> bool:
    """
    Updates the administrator password as a bcrypt hash inside backend/admin.txt
    (and removes any legacy plaintext password line).
    """
    if not os.path.exists(ADMIN_TXT_PATH):
        return False
    try:
        new_hash = hash_password(new_password)
        lines = []
        replaced_hash = False
        with open(ADMIN_TXT_PATH, "r", encoding="utf-8") as f:
            for line in f:
                if "=" in line:
                    key, _ = line.split("=", 1)
                    k = key.strip().lower()
                    if "hash" in k:
                        lines.append(f"administrator password_hash = {new_hash}\n")
                        replaced_hash = True
                        continue
                    if "password" in k or "pass" in k:
                        # Replace plaintext password line with hashed entry
                        if not replaced_hash:
                            lines.append(f"administrator password_hash = {new_hash}\n")
                            replaced_hash = True
                        continue
                lines.append(line)
        if not replaced_hash:
            lines.append(f"administrator password_hash = {new_hash}\n")
        with open(ADMIN_TXT_PATH, "w", encoding="utf-8") as f:
            f.writelines(lines)
        return True
    except Exception as e:
        print(f"[AdminConfig] Error updating admin.txt: {e}")
        return False
