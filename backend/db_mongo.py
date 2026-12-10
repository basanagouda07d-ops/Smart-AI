import os
import re
import json
import time
from datetime import datetime, timezone
from typing import Optional, Dict, List, Any
import pymongo
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
import certifi

from security import (
    is_production_env,
    contains_mongo_operator,
    set_security_event_writer,
    set_token_revocation_store,
)

# Load environment variable or default
DEFAULT_MONGO_URI = os.getenv("MONGODB_URI", os.getenv("MONGO_URI", "mongodb://localhost:27017"))
DB_NAME = os.getenv("MONGODB_DB_NAME", "agriai_db")

_client: Optional[MongoClient] = None
_db = None
_last_connection_check = 0
_is_connected = False
_connection_error = None

def get_mongo_connection_uri() -> str:
    # Check .env in backend directory if present
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(env_path):
        try:
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("MONGODB_URI=") or line.startswith("MONGO_URI="):
                        val = line.split("=", 1)[1].strip().strip('"').strip("'")
                        if val:
                            return val
        except Exception:
            pass
    return os.getenv("MONGODB_URI", os.getenv("MONGO_URI", DEFAULT_MONGO_URI))

def init_mongo(uri: Optional[str] = None) -> bool:
    global _client, _db, _is_connected, _connection_error, _last_connection_check
    target_uri = uri or get_mongo_connection_uri()
    _last_connection_check = time.time()
    
    try:
        if _client:
            try:
                _client.close()
            except Exception:
                pass
        
        # Configure TLS and certificate bundle for cross-platform resilience
        client_kwargs = {
            "serverSelectionTimeoutMS": 5000,
            "connectTimeoutMS": 5000
        }
        if "mongodb+srv://" in target_uri or "ssl=true" in target_uri.lower() or "tls=true" in target_uri.lower():
            client_kwargs["tlsCAFile"] = certifi.where()
            if not is_production_env() and os.getenv("MONGO_TLS_INSECURE", "false").strip().lower() in ("1", "true", "yes"):
                print("[MongoDB] WARNING: MONGO_TLS_INSECURE enabled in non-production environment.")
                client_kwargs["tlsAllowInvalidCertificates"] = True

        _client = MongoClient(target_uri, **client_kwargs)
        # Test connection with ping
        _client.admin.command('ping')
        _db = _client[DB_NAME]
        
        # Create indexes
        _db.users.create_index("email", unique=True)
        _db.users.create_index("id", unique=True)
        _db.scans.create_index("id", unique=True)
        _db.scans.create_index([("created_at", pymongo.DESCENDING)])
        _db.password_reset_otps.create_index("email", unique=True)
        _db.revoked_tokens.create_index("jti", unique=True)
        _db.revoked_tokens.create_index("expires_at_dt", expireAfterSeconds=0)
        _db.security_events.create_index([("timestamp", pymongo.DESCENDING)])
        
        _is_connected = True
        _connection_error = None
        print(f"[MongoDB] Successfully connected to MongoDB at {target_uri.split('@')[-1] if '@' in target_uri else target_uri} | DB: {DB_NAME}")
        return True
    except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
        _is_connected = False
        _connection_error = str(e)
        _client = None
        _db = None
        print(f"[MongoDB] Notice: Could not connect to MongoDB ({target_uri}): {_connection_error}. MongoDB Direct mode is waiting for an active connection.")
        return False

def is_mongo_connected() -> bool:
    global _is_connected, _last_connection_check
    now = time.time()
    # Re-check every 15s when connected or 20s when disconnected so Atlas recovery takes effect automatically
    check_interval = 15 if _is_connected else 20
    if now - _last_connection_check > check_interval:
        _last_connection_check = now
        if _client:
            try:
                _client.admin.command('ping')
                _is_connected = True
            except Exception:
                _is_connected = False
        else:
            _is_connected = init_mongo()
    return _is_connected

def get_db():
    if is_mongo_connected():
        return _db
    return None

def get_db_status() -> Dict[str, Any]:
    connected = is_mongo_connected()
    uri = get_mongo_connection_uri()
    masked_uri = uri
    if "@" in uri:
        # Mask password in mongodb+srv://user:pass@cluster.mongodb.net
        prefix = uri.split("@")[0]
        suffix = uri.split("@")[1]
        user_part = prefix.split("//")[1].split(":")[0] if ":" in prefix.split("//")[1] else "user"
        masked_uri = f"{prefix.split('//')[0]}//{user_part}:****@{suffix}"
    
    total_users = 0
    total_scans = 0
    latency_ms = None
    
    if connected and _db is not None:
        try:
            t0 = time.time()
            _client.admin.command('ping')
            latency_ms = round((time.time() - t0) * 1000, 2)
            total_users = _db.users.count_documents({})
            total_scans = _db.scans.count_documents({})
        except Exception as e:
            connected = False
            
    return {
        "connected": connected,
        "database": DB_NAME,
        "provider": "MongoDB (pymongo)",
        "uri": masked_uri,
        "latency_ms": latency_ms,
        "collections": {
            "users": total_users,
            "scans": total_scans
        },
        "last_error": _connection_error if not connected else None,
        "mongo_only": True
    }

# ==========================================
#  USER OPERATIONS IN MONGODB
# ==========================================
def mongo_save_user(user_data: Dict[str, Any]) -> bool:
    db = get_db()
    if db is None or contains_mongo_operator(user_data):
        return False
    try:
        user_doc = user_data.copy()
        user_doc["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db.users.update_one(
            {"email": user_doc["email"]},
            {"$set": user_doc},
            upsert=True
        )
        return True
    except Exception as e:
        print(f"[MongoDB] Error saving user: {e}")
        return False

def mongo_update_user_password(email: str, new_password_hash: str) -> bool:
    db = get_db()
    if db is None:
        return False
    try:
        res = db.users.update_one(
            {"email": email.strip().lower()},
            {"$set": {"password_hash": new_password_hash, "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")}}
        )
        return res.matched_count > 0
    except Exception as e:
        print(f"[MongoDB] Error updating user password: {e}")
        return False

def mongo_find_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    db = get_db()
    if db is None:
        return None
    try:
        doc = db.users.find_one({"email": email.strip().lower()}, {"_id": 0})
        return doc
    except Exception as e:
        print(f"[MongoDB] Error finding user: {e}")
        return None

def mongo_find_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    db = get_db()
    if db is None:
        return None
    try:
        doc = db.users.find_one({"id": user_id}, {"_id": 0})
        return doc
    except Exception as e:
        print(f"[MongoDB] Error finding user by id: {e}")
        return None

def mongo_count_users() -> int:
    db = get_db()
    if db is None:
        return 0
    try:
        return db.users.count_documents({})
    except Exception:
        return 0

def mongo_get_all_users() -> Optional[List[Dict[str, Any]]]:
    db = get_db()
    if db is None:
        return None
    try:
        cursor = db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", pymongo.DESCENDING)
        users = []
        for doc in cursor:
            users.append({
                "id": doc.get("id"),
                "fullName": doc.get("full_name") or doc.get("fullName", "Grower"),
                "email": doc.get("email"),
                "farmName": doc.get("farm_name") or doc.get("farmName", "Grower Farm"),
                "acreage": doc.get("acreage", "1 Acre"),
                "region": doc.get("region", "Onion Cultivation Sector"),
                "role": doc.get("role", "Verified Gmail Grower"),
                "authProvider": doc.get("auth_provider") or doc.get("authProvider", "gmail_password"),
                "createdAt": doc.get("created_at") or doc.get("createdAt")
            })
        return users
    except Exception as e:
        print(f"[MongoDB] Error fetching users: {e}")
        return None

# ==========================================
#  SCAN OPERATIONS IN MONGODB
# ==========================================
def mongo_save_scan(scan_data: Dict[str, Any]) -> bool:
    db = get_db()
    if db is None or contains_mongo_operator(scan_data):
        return False
    try:
        scan_doc = scan_data.copy()
        db.scans.update_one(
            {"id": scan_doc["id"]},
            {"$set": scan_doc},
            upsert=True
        )
        return True
    except Exception as e:
        print(f"[MongoDB] Error saving scan: {e}")
        return False

def _format_scan_doc(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Normalizes a MongoDB scan document to match the frontend scan contract."""
    return {
        "id": doc.get("id"),
        "diseaseId": doc.get("disease_id") or doc.get("diseaseId"),
        "diseaseName": doc.get("disease_name") or doc.get("diseaseName"),
        "scientificName": doc.get("scientific_name") or doc.get("scientificName"),
        "severity": doc.get("severity"),
        "confidence": doc.get("confidence"),
        "foliarCoverage": doc.get("foliar_coverage") or doc.get("foliarCoverage"),
        "lesionArea": doc.get("lesion_area") or doc.get("lesionArea"),
        "chlorophyllIndex": doc.get("chlorophyll_index") or doc.get("chlorophyllIndex"),
        "image": doc.get("image_url") or doc.get("image"),
        "location": doc.get("location_tag") or doc.get("location") or "Field Sector A",
        "timestamp": doc.get("created_at") or doc.get("timestamp"),
        "diagnosticBasis": doc.get("diagnostic_basis") or doc.get("diagnosticBasis"),
        "probabilities": doc.get("probabilities", []),
        "inferenceTimeMs": doc.get("inference_time_ms") or doc.get("inferenceTimeMs", 65),
        "source": doc.get("source", "Deep Learning CNN Model"),
        "userId": doc.get("user_id") or doc.get("userId"),
        "userEmail": doc.get("user_email") or doc.get("userEmail")
    }

def mongo_get_all_scans() -> Optional[List[Dict[str, Any]]]:
    db = get_db()
    if db is None:
        return None
    try:
        cursor = db.scans.find({}, {"_id": 0}).sort("created_at", pymongo.DESCENDING)
        return [_format_scan_doc(doc) for doc in cursor]
    except Exception as e:
        print(f"[MongoDB] Error getting scans: {e}")
        return None

def mongo_get_scans_by_user(user_id: Optional[str] = None, user_email: Optional[str] = None) -> Optional[List[Dict[str, Any]]]:
    """Returns all scans belonging to a specific user (matched by user_id or user_email), newest first."""
    db = get_db()
    if db is None:
        return None

    clauses = []
    clean_id = (user_id or "").strip()
    clean_email = (user_email or "").strip().lower()
    if clean_id:
        clauses.extend([{"user_id": clean_id}, {"userId": clean_id}])
    if clean_email:
        email_regex = {"$regex": f"^{re.escape(clean_email)}$", "$options": "i"}
        clauses.extend([{"user_email": email_regex}, {"userEmail": email_regex}])

    if not clauses:
        return []

    try:
        cursor = db.scans.find({"$or": clauses}, {"_id": 0}).sort("created_at", pymongo.DESCENDING)
        return [_format_scan_doc(doc) for doc in cursor]
    except Exception as e:
        print(f"[MongoDB] Error getting user scans: {e}")
        return None

def mongo_get_single_scan(scan_id: str) -> Optional[Dict[str, Any]]:
    db = get_db()
    if db is None:
        return None
    try:
        doc = db.scans.find_one({"id": scan_id}, {"_id": 0})
        if not doc:
            return None
        return _format_scan_doc(doc)
    except Exception as e:
        print(f"[MongoDB] Error finding single scan: {e}")
        return None

def mongo_delete_scan(scan_id: str) -> Optional[str]:
    db = get_db()
    if db is None:
        return None
    try:
        doc = db.scans.find_one({"id": scan_id})
        if not doc:
            return None
        filename = doc.get("filename") or ""
        db.scans.delete_one({"id": scan_id})
        return filename
    except Exception as e:
        print(f"[MongoDB] Error deleting scan: {e}")
        return None

def mongo_get_stats() -> Optional[Dict[str, Any]]:
    scans = mongo_get_all_scans()
    if scans is None:
        return None
    
    total_scans = len(scans)
    if total_scans == 0:
        return {
            "totalScans": 0,
            "healthyCount": 0,
            "activeAlerts": 0,
            "healthyRatio": "0.0",
            "avgAccuracy": "0.0",
            "diseaseDistribution": [],
            "recentScans": []
        }

    healthy_count = sum(1 for r in scans if r.get("diseaseId") == "healthy")
    active_alerts = total_scans - healthy_count
    healthy_ratio = round((healthy_count / total_scans) * 100, 1)
    avg_accuracy = round(sum(float(r.get("confidence") or 0) for r in scans) / total_scans, 1)

    dist_map = {}
    for r in scans:
        d_name = r.get("diseaseName") or "Unknown"
        dist_map[d_name] = dist_map.get(d_name, 0) + 1

    dist_colors = {
        "Healthy Onion Crop": "#10b981",
        "Purple Blotch": "#a855f7",
        "Stemphylium Leaf Blight": "#f59e0b",
        "Iris Yellow Spot Virus (IYSV)": "#ef4444",
        "Early Blight": "#f97316",
        "Downy Mildew": "#06b6d4"
    }

    disease_distribution = [
        {
            "name": name,
            "value": count,
            "color": dist_colors.get(name, "#10b981")
        }
        for name, count in dist_map.items()
    ]

    recent_scans = []
    for r in scans[:5]:
        recent_scans.append({
            "id": r["id"],
            "diseaseName": r["diseaseName"],
            "severity": r["severity"],
            "confidence": r["confidence"],
            "image": r["image"],
            "timestamp": r["timestamp"]
        })

    return {
        "totalScans": total_scans,
        "healthyCount": healthy_count,
        "activeAlerts": active_alerts,
        "healthyRatio": str(healthy_ratio),
        "avgAccuracy": str(avg_accuracy),
        "diseaseDistribution": disease_distribution,
        "recentScans": recent_scans
    }

# ==========================================
#  AGRONOMY SUPPORT REQUESTS MONGO HELPERS
# ==========================================
def mongo_save_support_request(req_data: dict) -> bool:
    db = get_db()
    if db is None:
        return False
    try:
        db.support_requests.update_one({"id": req_data["id"]}, {"$set": req_data}, upsert=True)
        return True
    except Exception as e:
        print(f"[MongoDB] Error saving support request: {e}")
        return False

def mongo_get_all_support_requests() -> Optional[List[Dict[str, Any]]]:
    db = get_db()
    if db is None:
        return None
    try:
        requests = list(db.support_requests.find({}, {"_id": 0}).sort("created_at", pymongo.DESCENDING))
        return requests
    except Exception as e:
        print(f"[MongoDB] Error getting support requests: {e}")
        return None

def mongo_update_support_request_status(req_id: str, status: str) -> bool:
    db = get_db()
    if db is None:
        return False
    try:
        res = db.support_requests.update_one({"id": req_id}, {"$set": {"status": status}})
        return res.modified_count > 0 or res.matched_count > 0
    except Exception as e:
        print(f"[MongoDB] Error updating support request status: {e}")
        return False

def mongo_delete_support_request(req_id: str) -> bool:
    db = get_db()
    if db is None:
        return False
    try:
        res = db.support_requests.delete_one({"id": req_id})
        return res.deleted_count > 0
    except Exception as e:
        print(f"[MongoDB] Error deleting support request: {e}")
        return False

# ==========================================
#  USER FEEDBACK & REVIEWS MONGO HELPERS
# ==========================================
def mongo_save_feedback(data: dict) -> bool:
    """
    Saves user reviews and feedback directly into the 'Reviews' collection in MongoDB Compass,
    as well as 'feedbacks' for dual-sync reliability.
    """
    db = get_db()
    if db is None:
        return False
    try:
        # Primary: store in user's 'Reviews' collection (visible in MongoDB Compass)
        db["Reviews"].update_one({"id": data["id"]}, {"$set": data}, upsert=True)
        # Secondary: keep 'feedbacks' collection synchronized
        db["feedbacks"].update_one({"id": data["id"]}, {"$set": data}, upsert=True)
        return True
    except Exception as e:
        print(f"[MongoDB] Error saving review to MongoDB Compass collection: {e}")
        return False

def mongo_get_all_feedbacks() -> Optional[List[Dict[str, Any]]]:
    """
    Retrieves all real user reviews from MongoDB Compass 'Reviews' collection (or 'feedbacks' fallback),
    excluding any legacy dummy seeded entries.
    """
    db = get_db()
    if db is None:
        return None
    try:
        real_filter = {"id": {"$not": {"$regex": "^fb_seed_"}}}
        reviews = list(db["Reviews"].find(real_filter, {"_id": 0}).sort("created_at", pymongo.DESCENDING))
        if not reviews:
            reviews = list(db["feedbacks"].find(real_filter, {"_id": 0}).sort("created_at", pymongo.DESCENDING))
        return reviews
    except Exception as e:
        print(f"[MongoDB] Error getting reviews: {e}")
        return None

def mongo_delete_feedback(feedback_id: str) -> bool:
    """
    Deletes user review from both 'Reviews' and 'feedbacks' collections in MongoDB.
    """
    db = get_db()
    if db is None:
        return False
    try:
        res1 = db["Reviews"].delete_one({"id": feedback_id})
        res2 = db["feedbacks"].delete_one({"id": feedback_id})
        return res1.deleted_count > 0 or res2.deleted_count > 0
    except Exception as e:
        print(f"[MongoDB] Error deleting review from MongoDB Compass: {e}")
        return False

# ==========================================
#  USER CREATE, LOGIN AUDIT & SUMMARY HELPERS
# ==========================================
def mongo_create_user(user_data: Dict[str, Any]) -> str:
    """Atomically inserts a new user into MongoDB. Returns 'ok', 'duplicate', or 'error'."""
    db = get_db()
    if db is None:
        return "error"
    try:
        user_doc = user_data.copy()
        user_doc["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db.users.insert_one(user_doc)
        return "ok"
    except pymongo.errors.DuplicateKeyError:
        return "duplicate"
    except Exception as e:
        print(f"[MongoDB] Error creating user: {e}")
        return "error"

def mongo_record_user_login(user_id: str, email: str, full_name: str, role: str) -> bool:
    """Records a user login event in MongoDB user_logins collection for audit and admin reporting."""
    db = get_db()
    if db is None:
        return False
    try:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        db.user_logins.insert_one({
            "user_id": user_id,
            "email": email.strip().lower(),
            "full_name": full_name,
            "role": role,
            "login_time": now_str,
            "created_at": now_str
        })
        return True
    except Exception as e:
        print(f"[MongoDB] Error recording user login: {e}")
        return False

def mongo_get_scan_counts_by_email() -> Dict[str, int]:
    """Aggregates scan counts grouped by user_email directly in MongoDB."""
    db = get_db()
    if db is None:
        return {}
    try:
        pipeline = [
            {"$match": {"user_email": {"$ne": None}}},
            {"$group": {"_id": "$user_email", "count": {"$sum": 1}}}
        ]
        return {doc["_id"]: doc["count"] for doc in db.scans.aggregate(pipeline) if doc.get("_id")}
    except Exception as e:
        print(f"[MongoDB] Error aggregating scan counts: {e}")
        return {}

def mongo_get_user_activity_summary() -> Dict[str, Any]:
    """Fetches user registrations, login counts, and scan metrics directly from MongoDB."""
    empty_summary = {
        "total_registered": 0,
        "unique_logged_in": 1,
        "logins_today": 1,
        "total_scans": 0,
        "healthy_scans": 0,
        "diseased_scans": 0,
        "recent_users": []
    }
    db = get_db()
    if db is None:
        return empty_summary
    try:
        today_prefix = datetime.now().strftime("%Y-%m-%d")
        total_registered = db.users.count_documents({})
        unique_logged_in = len(db.user_logins.distinct("email"))
        logins_today = db.user_logins.count_documents({"login_time": {"$regex": f"^{today_prefix}"}})
        total_scans = db.scans.count_documents({})
        healthy_scans = db.scans.count_documents({"disease_id": "healthy"})
        recent_users = list(
            db.users.find(
                {},
                {"_id": 0, "full_name": 1, "email": 1, "farm_name": 1, "role": 1, "created_at": 1}
            ).sort("created_at", pymongo.DESCENDING).limit(8)
        )
        return {
            "total_registered": total_registered,
            "unique_logged_in": max(unique_logged_in, 1),
            "logins_today": max(logins_today, 1),
            "total_scans": total_scans,
            "healthy_scans": healthy_scans,
            "diseased_scans": max(0, total_scans - healthy_scans),
            "recent_users": recent_users
        }
    except Exception as e:
        print(f"[MongoDB] Error fetching activity summary: {e}")
        return empty_summary

def mongo_save_password_reset_otp(email: str, record: Dict[str, Any]) -> bool:
    """Persists or updates an active password reset OTP record in MongoDB."""
    db = get_db()
    if db is None:
        return False
    try:
        clean_email = email.strip().lower()
        doc = {**record, "email": clean_email}
        db.password_reset_otps.update_one(
            {"email": clean_email},
            {"$set": doc},
            upsert=True
        )
        return True
    except Exception as e:
        print(f"[MongoDB] Error saving password reset OTP: {e}")
        return False

def mongo_get_password_reset_otp(email: str) -> Optional[Dict[str, Any]]:
    """Retrieves an active password reset OTP record from MongoDB."""
    db = get_db()
    if db is None:
        return None
    try:
        return db.password_reset_otps.find_one({"email": email.strip().lower()}, {"_id": 0})
    except Exception as e:
        print(f"[MongoDB] Error fetching password reset OTP: {e}")
        return None

def mongo_delete_password_reset_otp(email: str) -> bool:
    """Deletes a consumed or expired password reset OTP record from MongoDB."""
    db = get_db()
    if db is None:
        return False
    try:
        db.password_reset_otps.delete_one({"email": email.strip().lower()})
        return True
    except Exception as e:
        print(f"[MongoDB] Error deleting password reset OTP: {e}")
        return False


# ==========================================
#  JWT REVOCATION & SECURITY EVENTS STORE
# ==========================================
def mongo_revoke_token(jti: str, expires_at_ts: float) -> bool:
    db = get_db()
    if db is None or not jti:
        return False
    try:
        exp_dt = datetime.fromtimestamp(float(expires_at_ts), tz=timezone.utc)
        db.revoked_tokens.update_one(
            {"jti": str(jti)},
            {"$set": {"jti": str(jti), "expires_at": float(expires_at_ts), "expires_at_dt": exp_dt}},
            upsert=True,
        )
        return True
    except Exception:
        return False


def mongo_is_token_revoked(jti: str) -> bool:
    db = get_db()
    if db is None or not jti:
        return False
    try:
        doc = db.revoked_tokens.find_one({"jti": str(jti)}, {"_id": 0, "jti": 1})
        return doc is not None
    except Exception:
        return False


def mongo_save_security_event(record: Dict[str, Any]) -> bool:
    db = get_db()
    if db is None or contains_mongo_operator(record):
        return False
    try:
        db.security_events.insert_one(record.copy())
        return True
    except Exception:
        return False


def mongo_get_security_events(limit: int = 100) -> List[Dict[str, Any]]:
    db = get_db()
    if db is None:
        return []
    try:
        safe_limit = max(1, min(500, int(limit)))
        return list(db.security_events.find({}, {"_id": 0}).sort("timestamp", pymongo.DESCENDING).limit(safe_limit))
    except Exception:
        return []


# Wire revocation & security event persistence into security core
set_token_revocation_store(mongo_revoke_token, mongo_is_token_revoked)
set_security_event_writer(mongo_save_security_event)
