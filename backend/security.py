"""
AlliumAI Security Core Module
===========================
Centralized security utilities covering:
- Secret validation & CSPRNG helpers
- Bcrypt password hashing (with legacy SHA-256 auto-upgrade verification) & password policy
- Hardened HS256 JWT access/refresh creation, strict verification & JTI revocation
- Thread-safe sliding-window API rate limiter (HTTP 429 + Retry-After)
- Image upload magic-byte / Pillow / size / path-traversal validation
- Structured security audit logging with automatic secret redaction
- Input validation & HTML escaping helpers
"""
import os
import re
import io
import html
import json
import time
import hmac
import uuid
import base64
import hashlib
import secrets
import threading
import logging
from logging.handlers import RotatingFileHandler
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Optional, Tuple, Dict, Any

from fastapi import HTTPException, Request
from PIL import Image, ImageOps

try:
    import bcrypt  # type: ignore
    HAS_BCRYPT = True
except ImportError:
    bcrypt = None
    HAS_BCRYPT = False


# ==========================================
#  ENVIRONMENT & SECRET RESOLUTION
# ==========================================
_KNOWN_WEAK_SECRETS = {
    "",
    "agriai_jwt_super_secret_key_2026_onion_disease_vision",
    "replace-with-strong-random-jwt-secret",
    "changeme",
    "secret",
}

_EPHEMERAL_JWT_SECRET: Optional[str] = None
_SECRET_LOCK = threading.Lock()


def is_production_env() -> bool:
    return bool(
        os.getenv("RENDER")
        or os.getenv("ENVIRONMENT", "").strip().lower() in ("prod", "production")
        or os.getenv("ENV", "").strip().lower() in ("prod", "production")
    )


def get_jwt_secret() -> str:
    """
    Returns a strong JWT signing secret from environment variables.
    If unset or matching known insecure placeholders, generates a strong ephemeral CSPRNG
    secret instead of falling back to a predictable hardcoded string.
    """
    global _EPHEMERAL_JWT_SECRET
    env_secret = (os.getenv("JWT_SECRET") or "").strip()
    if env_secret and env_secret not in _KNOWN_WEAK_SECRETS and len(env_secret) >= 32:
        return env_secret

    with _SECRET_LOCK:
        if _EPHEMERAL_JWT_SECRET is None:
            _EPHEMERAL_JWT_SECRET = secrets.token_urlsafe(64)
            print(
                "[CRITICAL SECURITY WARNING] JWT_SECRET env var is missing or weak (<32 chars). "
                "Using an ephemeral CSPRNG signing key (sessions will reset on server restart). "
                "Set a strong random 64+ char JWT_SECRET in backend/.env or host environment!"
            )
        return _EPHEMERAL_JWT_SECRET


# ==========================================
#  STRUCTURED SECURITY AUDIT LOGGER
# ==========================================
_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
_DATA_DIR = (os.getenv("DATA_DIR") or _BASE_DIR).strip()
_LOG_DIR = os.path.join(_DATA_DIR, "logs")
os.makedirs(_LOG_DIR, exist_ok=True)
_AUDIT_LOG_PATH = os.path.join(_LOG_DIR, "security_audit.log")

_sec_logger = logging.getLogger("agriai.security")
_sec_logger.setLevel(logging.INFO)
if not _sec_logger.handlers:
    try:
        _handler = RotatingFileHandler(
            _AUDIT_LOG_PATH, maxBytes=2 * 1024 * 1024, backupCount=5, encoding="utf-8"
        )
        _handler.setFormatter(logging.Formatter("%(message)s"))
        _sec_logger.addHandler(_handler)
    except Exception as _log_init_err:
        print(f"[SecurityLogger] Could not attach file logger: {_log_init_err}")

_SENSITIVE_KEY_FRAGMENTS = (
    "password",
    "passwd",
    "secret",
    "token",
    "api_key",
    "apikey",
    "authorization",
    "cookie",
    "otp",
    "reset_token",
    "salt",
)

_OPTIONAL_MONGO_EVENT_WRITER = None


def set_security_event_writer(writer_fn) -> None:
    """Allows db_mongo to register a persistence callback for security_events."""
    global _OPTIONAL_MONGO_EVENT_WRITER
    _OPTIONAL_MONGO_EVENT_WRITER = writer_fn


def _redact_dict(data: Any) -> Any:
    if isinstance(data, dict):
        sanitized = {}
        for k, v in data.items():
            key_lower = str(k).lower()
            if any(frag in key_lower for frag in _SENSITIVE_KEY_FRAGMENTS):
                sanitized[k] = "[REDACTED]"
            else:
                sanitized[k] = _redact_dict(v)
        return sanitized
    if isinstance(data, list):
        return [_redact_dict(item) for item in data[:25]]
    if isinstance(data, str) and len(data) > 500:
        return data[:500] + "..."
    return data


def extract_client_ip(request: Optional[Request]) -> str:
    if request is None:
        return "unknown"
    forwarded_for = (request.headers.get("x-forwarded-for") or "").strip()
    if forwarded_for:
        # Render / reverse-proxy prepends client IP first
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip[:64]
    real_ip = (request.headers.get("x-real-ip") or "").strip()
    if real_ip:
        return real_ip[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return "unknown"


def log_security_event(
    event_type: str,
    severity: str = "INFO",
    actor_email: Optional[str] = None,
    ip_address: Optional[str] = None,
    path: Optional[str] = None,
    outcome: str = "recorded",
    details: Optional[Dict[str, Any]] = None,
) -> None:
    """
    Records security events cleanly while guaranteeing passwords, tokens, OTPs,
    and API secrets are never written to logs or database.
    """
    record = {
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "event": event_type,
        "severity": severity.upper(),
        "actor": (actor_email or "anonymous").strip().lower(),
        "ip": ip_address or "unknown",
        "path": path or "",
        "outcome": outcome,
        "details": _redact_dict(details or {}),
    }
    try:
        _sec_logger.info(json.dumps(record, separators=(",", ":")))
    except Exception:
        pass

    if _OPTIONAL_MONGO_EVENT_WRITER is not None:
        try:
            _OPTIONAL_MONGO_EVENT_WRITER(record)
        except Exception:
            pass


# ==========================================
#  PASSWORD STRENGTH & BCRYPT HASHING
# ==========================================
_COMMON_WEAK_PASSWORDS = {
    "password", "password1", "password123", "123456", "12345678", "123456789",
    "1234567890", "qwerty", "qwerty123", "admin", "admin123", "admin2507",
    "letmein", "welcome", "welcome1", "abc123", "onion123", "agriai123",
    "iloveyou", "pass1234", "changeme", "default",
}


def validate_password_strength(password: str, email: str = "") -> Tuple[bool, str]:
    """
    Enforces strong password requirements:
    - 8 to 72 UTF-8 bytes (safe for bcrypt 72-byte input boundary)
    - At least 1 uppercase letter, 1 lowercase letter, and 1 digit
    - Blocks common breached/default passwords and email-derived passwords
    """
    if not password or not isinstance(password, str):
        return False, "Password is required."
    if len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if len(password.encode("utf-8")) > 72:
        return False, "Password must not exceed 72 bytes."

    lowered = password.strip().lower()
    if lowered in _COMMON_WEAK_PASSWORDS:
        return False, "This password is too common and easily guessed. Choose a stronger password."

    if email and "@" in email:
        local_part = email.split("@", 1)[0].strip().lower()
        if len(local_part) >= 4 and local_part in lowered:
            return False, "Password cannot contain your email username."

    if not re.search(r"[a-z]", password):
        return False, "Password must include at least one lowercase letter (a-z)."
    if not re.search(r"[A-Z]", password):
        return False, "Password must include at least one uppercase letter (A-Z)."
    if not re.search(r"[0-9]", password):
        return False, "Password must include at least one number (0-9)."

    return True, ""


def hash_password(password: str) -> str:
    """
    Hashes password using bcrypt (cost=12). Falls back to PBKDF2-HMAC-SHA256
    only if the bcrypt C-extension is unavailable in a minimal test container.
    """
    if HAS_BCRYPT and bcrypt is not None:
        salt = bcrypt.gensalt(rounds=12)
        return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

    # Fallback: PBKDF2-HMAC-SHA256 with random 16-byte per-password salt
    rand_salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), rand_salt, 310_000)
    return f"$pbkdf2_sha256$310000${base64.b64encode(rand_salt).decode()}${base64.b64encode(dk).decode()}"


def _legacy_sha256_hash(password: str) -> str:
    salt = os.getenv("PASSWORD_SALT") or "agriai_secure_foliar_salt"
    return hashlib.sha256((password + salt).encode("utf-8")).hexdigest()


def verify_password(password: str, stored_hash: Optional[str]) -> Tuple[bool, bool]:
    """
    Verifies a plaintext password against a stored hash.
    Returns (is_valid, needs_rehash).
    Supports bcrypt ($2a$/$2b$/$2y$), PBKDF2 ($pbkdf2_sha256$), and legacy 64-hex SHA-256
    (triggering automatic transparent upgrade to bcrypt upon successful login).
    """
    if not password or not stored_hash or not isinstance(stored_hash, str):
        return False, False

    if stored_hash.startswith(("$2a$", "$2b$", "$2y$")):
        if not HAS_BCRYPT or bcrypt is None:
            return False, False
        try:
            ok = bcrypt.checkpw(password.encode("utf-8"), stored_hash.encode("utf-8"))
            return ok, False
        except Exception:
            return False, False

    if stored_hash.startswith("$pbkdf2_sha256$"):
        try:
            _, _, iter_str, salt_b64, dk_b64 = stored_hash.split("$", 4)
            iterations = int(iter_str)
            rand_salt = base64.b64decode(salt_b64)
            expected_dk = base64.b64decode(dk_b64)
            actual_dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), rand_salt, iterations)
            ok = hmac.compare_digest(actual_dk, expected_dk)
            return ok, HAS_BCRYPT
        except Exception:
            return False, False

    # Legacy 64-char hex SHA-256 support for pre-hardening accounts
    if re.fullmatch(r"[0-9a-fA-F]{64}", stored_hash):
        candidate = _legacy_sha256_hash(password)
        ok = hmac.compare_digest(candidate.lower(), stored_hash.lower())
        return ok, True

    return False, False


# ==========================================
#  HARDENED JWT AUTHENTICATION + REVOCATION
# ==========================================
JWT_ALGORITHM = "HS256"
JWT_ISSUER = "agriai-auth"
ACCESS_EXPIRATION_HOURS_USER = int(os.getenv("JWT_USER_HOURS", "24"))
ACCESS_EXPIRATION_HOURS_ADMIN = int(os.getenv("JWT_ADMIN_HOURS", "8"))
REFRESH_EXPIRATION_HOURS_USER = int(os.getenv("JWT_REFRESH_USER_HOURS", "168"))   # 7 days
REFRESH_EXPIRATION_HOURS_ADMIN = int(os.getenv("JWT_REFRESH_ADMIN_HOURS", "24"))  # 1 day

_REVOKED_JTIS: Dict[str, float] = {}
_REVOKED_LOCK = threading.Lock()
_OPTIONAL_MONGO_REVOKE_WRITER = None
_OPTIONAL_MONGO_REVOKE_CHECKER = None


def set_token_revocation_store(writer_fn, checker_fn) -> None:
    global _OPTIONAL_MONGO_REVOKE_WRITER, _OPTIONAL_MONGO_REVOKE_CHECKER
    _OPTIONAL_MONGO_REVOKE_WRITER = writer_fn
    _OPTIONAL_MONGO_REVOKE_CHECKER = checker_fn


def revoke_token_jti(jti: str, exp_ts: Optional[float] = None) -> None:
    if not jti:
        return
    expires_at = float(exp_ts or (time.time() + 7 * 86400))
    with _REVOKED_LOCK:
        # Prune stale entries first
        now = time.time()
        expired_keys = [k for k, v in _REVOKED_JTIS.items() if v < now]
        for k in expired_keys:
            _REVOKED_JTIS.pop(k, None)
        _REVOKED_JTIS[jti] = expires_at
    if _OPTIONAL_MONGO_REVOKE_WRITER is not None:
        try:
            _OPTIONAL_MONGO_REVOKE_WRITER(jti, expires_at)
        except Exception:
            pass


def is_token_jti_revoked(jti: str) -> bool:
    if not jti:
        return False
    now = time.time()
    with _REVOKED_LOCK:
        exp = _REVOKED_JTIS.get(jti)
        if exp is not None:
            if exp >= now:
                return True
            _REVOKED_JTIS.pop(jti, None)
    if _OPTIONAL_MONGO_REVOKE_CHECKER is not None:
        try:
            if _OPTIONAL_MONGO_REVOKE_CHECKER(jti):
                with _REVOKED_LOCK:
                    _REVOKED_JTIS[jti] = now + 3600
                return True
        except Exception:
            pass
    return False


def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_jwt_token(
    payload: dict,
    token_type: str = "access",
    expires_hours: Optional[int] = None,
) -> str:
    header = {"alg": JWT_ALGORITHM, "typ": "JWT"}
    is_admin = "admin" in str(payload.get("role") or "").lower()
    if expires_hours is None:
        if token_type == "refresh":
            expires_hours = REFRESH_EXPIRATION_HOURS_ADMIN if is_admin else REFRESH_EXPIRATION_HOURS_USER
        else:
            expires_hours = ACCESS_EXPIRATION_HOURS_ADMIN if is_admin else ACCESS_EXPIRATION_HOURS_USER

    now_ts = int(time.time())
    payload_copy = payload.copy()
    payload_copy["iss"] = JWT_ISSUER
    payload_copy["token_type"] = token_type
    payload_copy["jti"] = secrets.token_urlsafe(16)
    payload_copy["iat"] = now_ts
    payload_copy["exp"] = now_ts + (expires_hours * 3600)

    secret = get_jwt_secret()
    header_b64 = b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = b64url_encode(json.dumps(payload_copy, separators=(",", ":")).encode("utf-8"))

    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    signature = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = b64url_encode(signature)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def verify_jwt_token(token: str, expected_type: str = "access") -> dict:
    if not token or not isinstance(token, str):
        raise HTTPException(status_code=401, detail="Missing authentication token.")
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Invalid JWT token structure")

    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(b64url_decode(header_b64).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Malformed JWT header")

    if header.get("alg") != JWT_ALGORITHM or header.get("typ") != "JWT":
        raise HTTPException(status_code=401, detail="Unsupported JWT header algorithm or type")

    secret = get_jwt_secret()
    signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
    expected_sig = b64url_encode(hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest())

    if not hmac.compare_digest(sig_b64, expected_sig):
        raise HTTPException(status_code=401, detail="Invalid JWT token signature")

    try:
        payload = json.loads(b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Malformed JWT payload")

    if not isinstance(payload, dict):
        raise HTTPException(status_code=401, detail="Malformed JWT claims")

    if "exp" not in payload or not isinstance(payload["exp"], (int, float)):
        raise HTTPException(status_code=401, detail="JWT token missing expiration claim")

    if payload["exp"] < time.time():
        raise HTTPException(status_code=401, detail="JWT token has expired. Please sign in again.")

    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="JWT token missing subject claim")

    if payload.get("iss") != JWT_ISSUER:
        raise HTTPException(status_code=401, detail="Invalid JWT token issuer")

    token_type = payload.get("token_type", "access")
    if expected_type and token_type != expected_type:
        raise HTTPException(status_code=401, detail="Invalid JWT token type for this operation")

    jti = payload.get("jti")
    if jti and is_token_jti_revoked(str(jti)):
        raise HTTPException(status_code=401, detail="Session has been revoked. Please sign in again.")

    return payload


# ==========================================
#  SLIDING-WINDOW RATE LIMITER
# ==========================================
class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._buckets: Dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def check_and_consume(self, key: str, limit: int, window_seconds: int) -> Tuple[bool, int]:
        """Returns (allowed, retry_after_seconds)."""
        now = time.time()
        cutoff = now - window_seconds
        with self._lock:
            dq = self._buckets[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= limit:
                retry_after = max(1, int(dq[0] + window_seconds - now) + 1)
                return False, retry_after
            dq.append(now)
            # Periodic cleanup if map grows large
            if len(self._buckets) > 10_000:
                stale = [k for k, q in self._buckets.items() if not q or q[-1] <= cutoff]
                for k in stale[:2000]:
                    self._buckets.pop(k, None)
            return True, 0

    def reset_all(self) -> None:
        with self._lock:
            self._buckets.clear()


GLOBAL_RATE_LIMITER = SlidingWindowRateLimiter()


def enforce_rate_limit(
    request: Optional[Request],
    scope: str,
    limit: int,
    window_seconds: int,
    identity: Optional[str] = None,
) -> None:
    ip = extract_client_ip(request)
    key = f"{scope}:ip:{ip}"
    allowed, retry_after = GLOBAL_RATE_LIMITER.check_and_consume(key, limit, window_seconds)
    if not allowed:
        log_security_event(
            event_type="RATE_LIMIT_EXCEEDED",
            severity="WARNING",
            actor_email=identity,
            ip_address=ip,
            path=str(request.url.path) if request else "",
            outcome="blocked",
            details={"scope": scope, "limit": limit, "window_seconds": window_seconds},
        )
        raise HTTPException(
            status_code=429,
            detail=f"Too many requests. Please wait {retry_after} seconds before trying again.",
            headers={"Retry-After": str(retry_after)},
        )

    if identity:
        ident_key = f"{scope}:id:{identity.strip().lower()}"
        allowed_id, retry_after_id = GLOBAL_RATE_LIMITER.check_and_consume(ident_key, limit, window_seconds)
        if not allowed_id:
            log_security_event(
                event_type="RATE_LIMIT_EXCEEDED",
                severity="WARNING",
                actor_email=identity,
                ip_address=ip,
                path=str(request.url.path) if request else "",
                outcome="blocked",
                details={"scope": f"{scope}_identity", "limit": limit, "window_seconds": window_seconds},
            )
            raise HTTPException(
                status_code=429,
                detail=f"Too many requests for this account. Please wait {retry_after_id} seconds and try again.",
                headers={"Retry-After": str(retry_after_id)},
            )


# ==========================================
#  IMAGE UPLOAD CONTENT & PATH SECURITY
# ==========================================
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))  # 10 MB
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "BMP"}
_FORMAT_TO_EXT = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
    "BMP": ".jpg",  # Normalize BMP -> compressed JPG on disk
}

# Prevent Pillow decompression bomb DoS
Image.MAX_IMAGE_PIXELS = 25_000_000


async def read_and_validate_image_upload(image_file, request: Optional[Request] = None) -> Tuple[Image.Image, str]:
    """
    Safely reads an UploadFile up to MAX_UPLOAD_BYTES, verifies actual binary
    image structure via Pillow (blocks disguised scripts, SVGs, polyglots, or
    decompression bombs), and returns (normalized_RGB_image, safe_extension).
    """
    chunks = []
    total_bytes = 0
    chunk_size = 512 * 1024
    while True:
        chunk = await image_file.read(chunk_size)
        if not chunk:
            break
        total_bytes += len(chunk)
        if total_bytes > MAX_UPLOAD_BYTES:
            log_security_event(
                event_type="SUSPICIOUS_UPLOAD_REJECTED",
                severity="WARNING",
                ip_address=extract_client_ip(request),
                path="/api/predict",
                outcome="rejected_oversized",
                details={"max_bytes": MAX_UPLOAD_BYTES},
            )
            raise HTTPException(
                status_code=413,
                detail=f"Image file is too large. Maximum allowed upload size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)

    contents = b"".join(chunks)
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    # Reject obvious text/SVG/HTML/script payloads immediately
    head_sample = contents[:256].lstrip().lower()
    if head_sample.startswith((b"<svg", b"<?xml", b"<!doctype", b"<html", b"<script", b"#!")):
        log_security_event(
            event_type="SUSPICIOUS_UPLOAD_REJECTED",
            severity="HIGH",
            ip_address=extract_client_ip(request),
            path="/api/predict",
            outcome="rejected_script_or_svg",
            details={"filename": os.path.basename(image_file.filename or "")},
        )
        raise HTTPException(status_code=400, detail="Unsupported or unsafe file content. Upload a real JPG, PNG, or WEBP photo.")

    # Verify structural integrity via Pillow verify() first
    try:
        probe = Image.open(io.BytesIO(contents))
        detected_format = (probe.format or "").upper()
        probe.verify()
    except Image.DecompressionBombError:
        log_security_event(
            event_type="SUSPICIOUS_UPLOAD_REJECTED",
            severity="HIGH",
            ip_address=extract_client_ip(request),
            path="/api/predict",
            outcome="rejected_decompression_bomb",
        )
        raise HTTPException(status_code=400, detail="Image resolution exceeds maximum safe dimensions.")
    except Exception:
        log_security_event(
            event_type="SUSPICIOUS_UPLOAD_REJECTED",
            severity="WARNING",
            ip_address=extract_client_ip(request),
            path="/api/predict",
            outcome="rejected_corrupt_or_non_image",
            details={"filename": os.path.basename(image_file.filename or "")},
        )
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file. Please upload a valid JPG, PNG, or WEBP photo.")

    if detected_format not in ALLOWED_IMAGE_FORMATS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are accepted.",
        )

    # Re-open cleanly after verify() and re-encode pixels (strips embedded executable payloads / EXIF traps)
    try:
        pil_img = Image.open(io.BytesIO(contents))
        pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
        if max(pil_img.size) > 1280:
            pil_img.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to decode uploaded image.")

    safe_ext = _FORMAT_TO_EXT.get(detected_format, ".jpg")
    return pil_img, safe_ext


def safe_path_within_dir(base_dir: str, filename: str) -> str:
    """
    Generates a sanitized path strictly inside base_dir, raising HTTP 400 on
    any path traversal attempt (e.g. '../', null bytes, drive prefixes).
    """
    clean_name = os.path.basename((filename or "").replace("\x00", "").strip())
    if not clean_name or clean_name in (".", ".."):
        raise HTTPException(status_code=400, detail="Invalid file path.")
    base_real = os.path.realpath(base_dir)
    target_real = os.path.realpath(os.path.join(base_real, clean_name))
    if os.path.commonpath([base_real, target_real]) != base_real:
        raise HTTPException(status_code=400, detail="Invalid file path traversal attempt.")
    return target_real


# ==========================================
#  INPUT VALIDATION & HTML ESCAPING
# ==========================================
_SAFE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{3,64}$")
_SAFE_MONGODB_URI_RE = re.compile(r"^mongodb(\+srv)?://[^\s]+$", re.IGNORECASE)


def validate_safe_id(value: str, label: str = "Identifier") -> str:
    clean = (value or "").strip()
    if not _SAFE_ID_RE.fullmatch(clean):
        raise HTTPException(status_code=400, detail=f"Invalid {label} format.")
    return clean


def validate_mongo_uri(uri: str) -> str:
    clean = (uri or "").strip()
    if not clean or not _SAFE_MONGODB_URI_RE.fullmatch(clean):
        raise HTTPException(status_code=400, detail="MongoDB URI must start with mongodb:// or mongodb+srv:// and contain no whitespace.")
    return clean


def sanitize_text_field(value: Optional[str], max_len: int = 2000) -> str:
    text = (value or "").replace("\x00", "").strip()
    if len(text) > max_len:
        text = text[:max_len]
    return text


def contains_mongo_operator(obj: Any) -> bool:
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(k, str) and (k.startswith("$") or "." in k):
                return True
            if contains_mongo_operator(v):
                return True
    elif isinstance(obj, list):
        return any(contains_mongo_operator(i) for i in obj)
    return False


def esc(value: Any) -> str:
    """Escapes untrusted text before interpolation into HTML templates or emails."""
    return html.escape(str(value if value is not None else ""), quote=True)
