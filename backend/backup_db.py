"""
AlliumAI MongoDB Automated Backup Utility
=======================================
Creates timestamped JSON snapshots of core collections (excluding secret OTPs and
password hashes by default) inside DATA_DIR/backups/ with retention pruning.

Run manually or via cron:
    python backup_db.py
"""
import os
import json
from datetime import datetime, timezone
from typing import Dict, Any

from db_mongo import get_db, init_mongo


def create_safe_backup(backup_dir: str | None = None, keep_last: int = 7) -> Dict[str, Any]:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = (os.getenv("DATA_DIR") or base_dir).strip()
    target_dir = backup_dir or os.path.join(data_dir, "backups")
    os.makedirs(target_dir, exist_ok=True)

    db = get_db()
    if db is None:
        init_mongo()
        db = get_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected; backup aborted.")

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    filename = f"agriai_backup_{timestamp}.json"
    filepath = os.path.join(target_dir, filename)

    # Export non-secret operational collections (redact password_hash from users)
    users_safe = list(db.users.find({}, {"_id": 0, "password_hash": 0}))
    scans = list(db.scans.find({}, {"_id": 0}))
    support_requests = list(db.support_requests.find({}, {"_id": 0}))
    reviews = list(db["Reviews"].find({}, {"_id": 0}))
    user_logins = list(db.user_logins.find({}, {"_id": 0}).limit(5000))

    bundle = {
        "generated_at_utc": timestamp,
        "database": db.name,
        "counts": {
            "users": len(users_safe),
            "scans": len(scans),
            "support_requests": len(support_requests),
            "reviews": len(reviews),
            "user_logins": len(user_logins),
        },
        "collections": {
            "users": users_safe,
            "scans": scans,
            "support_requests": support_requests,
            "Reviews": reviews,
            "user_logins": user_logins,
        },
    }

    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(bundle, f, indent=2, default=str)

    # Retention cleanup: keep newest `keep_last` backups
    existing = sorted(
        [
            os.path.join(target_dir, fn)
            for fn in os.listdir(target_dir)
            if fn.startswith("agriai_backup_") and fn.endswith(".json")
        ],
        reverse=True,
    )
    for old_path in existing[keep_last:]:
        try:
            os.remove(old_path)
        except Exception:
            pass

    return {
        "filename": filename,
        "filepath": filepath,
        "generated_at_utc": timestamp,
        "counts": bundle["counts"],
    }


if __name__ == "__main__":
    result = create_safe_backup()
    print(f"[Backup] Created {result['filename']} -> counts={result['counts']}")
