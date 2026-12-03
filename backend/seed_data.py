import os
import glob
import shutil
from datetime import datetime
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

from db_mongo import init_mongo, mongo_save_scan

UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

dataset_dir = os.path.join(os.path.dirname(BASE_DIR), "dataset", "augment")
samples = [
    ("healthy", "Healthy Onion Crop", "Allium cepa", "Healthy", 96.4, os.path.join(dataset_dir, "augment", "healthy_augment", "*.jpg")),
    ("purple_blotch", "Purple Blotch", "Alternaria porri", "Severe", 95.1, os.path.join(dataset_dir, "purple blotch_augment", "*.jpg")),
    ("stemphylium_blight", "Stemphylium Leaf Blight", "Stemphylium vesicarium", "High", 91.8, os.path.join(dataset_dir, "Stemphylium leaf blight and collectrichum leaf blight augment", "*.jpg")),
    ("iris_yellow_virus", "Iris Yellow Spot Virus (IYSV)", "Tospovirus (IYSV)", "Severe", 89.2, os.path.join(dataset_dir, "augment", "Iris yellow virus_augment", "*.jpg"))
]

if not init_mongo():
    raise RuntimeError("Cannot seed scans: MongoDB is not connected. Check MONGODB_URI and Atlas settings.")

for d_id, d_name, sci_name, sev, conf, pattern in samples:
    matching = glob.glob(pattern)
    if matching:
        src_img = matching[0]
        scan_id = f"SCN-20261123-{d_id[:4].upper()}01"
        ext = os.path.splitext(src_img)[1].lower() or ".jpg"
        target_fname = f"{scan_id.lower()}{ext}"
        target_path = os.path.join(UPLOADS_DIR, target_fname)
        shutil.copyfile(src_img, target_path)

        probs = [
            {"id": d_id, "name": d_name, "probability": conf},
            {"id": "healthy" if d_id != "healthy" else "purple_blotch", "name": "Healthy" if d_id != "healthy" else "Purple Blotch", "probability": round(100.0 - conf, 1)}
        ]

        saved = mongo_save_scan({
            "id": scan_id,
            "filename": target_fname,
            "image_url": f"/uploads/{target_fname}",
            "disease_id": d_id,
            "disease_name": d_name,
            "scientific_name": sci_name,
            "severity": sev,
            "confidence": conf,
            "foliar_coverage": 84.0 if d_id != "healthy" else 95.0,
            "lesion_area": 16.0 if d_id != "healthy" else 0.0,
            "chlorophyll_index": 76.0 if d_id != "healthy" else 98.0,
            "diagnostic_basis": f"Verified allium pathology scan from {os.path.basename(src_img)}",
            "probabilities": probs,
            "inference_time_ms": 72,
            "source": "Deep Learning CNN Model",
            "location_tag": "Sector Alpha Plot",
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })
        print(f"Seeded in MongoDB ({saved}): {scan_id} - {d_name} ({conf}%)")

print("Done seeding MongoDB database!")
