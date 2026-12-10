import os
import re
import csv
import json
import time
import shutil
import random
import hashlib
import argparse
from collections import defaultdict, Counter

import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import tensorflow as tf
from tensorflow.keras import layers, models, callbacks
from sklearn.model_selection import StratifiedShuffleSplit
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import (
    precision_recall_fscore_support,
    precision_recall_curve,
    average_precision_score,
    classification_report,
    confusion_matrix,
)

# ==============================================================================
# 1. CONFIGURATION & REPRODUCIBILITY
# ==============================================================================
SEED = 42
random.seed(SEED)
np.random.seed(SEED)
tf.random.set_seed(SEED)

PROJECT_ROOT = r"d:\spidermann\SmartAI"
DATASET_DIR = os.path.join(PROJECT_ROOT, "dataset", "onion datasets")
BACKEND_MODELS_DIR = os.path.join(PROJECT_ROOT, "backend", "models")

OUTPUT_ROOT = os.path.join(PROJECT_ROOT, "training_outputs")
OUT_MODELS_DIR = os.path.join(OUTPUT_ROOT, "models")
OUT_CKPT_DIR = os.path.join(OUTPUT_ROOT, "checkpoints")
OUT_GRAPHS_DIR = os.path.join(OUTPUT_ROOT, "graphs")
OUT_REPORTS_DIR = os.path.join(OUTPUT_ROOT, "reports")
OUT_LOGS_DIR = os.path.join(OUTPUT_ROOT, "logs")

for d in (
    BACKEND_MODELS_DIR,
    OUTPUT_ROOT,
    OUT_MODELS_DIR,
    OUT_CKPT_DIR,
    OUT_GRAPHS_DIR,
    OUT_REPORTS_DIR,
    OUT_LOGS_DIR,
):
    os.makedirs(d, exist_ok=True)

# 4 Requested Classes (sorted alphabetically for deterministic label indexing)
CATEGORY_FOLDERS = {
    "downy_mildew": "Downy mildew",
    "healthy": "Healthy leaves",
    "purple_blotch": "Purple blotch",
    "stemphylium_blight": "stemphylium Leaf Blight",
}
CLASS_NAMES = sorted(CATEGORY_FOLDERS.keys())  # ['downy_mildew', 'healthy', 'purple_blotch', 'stemphylium_blight']
CLASS_DISPLAY_NAMES = {
    "downy_mildew": "Downy Mildew",
    "healthy": "Healthy",
    "purple_blotch": "Purple Blotch",
    "stemphylium_blight": "Stemphylium Blight",
}
CLASS_TO_IDX = {name: i for i, name in enumerate(CLASS_NAMES)}
NUM_CLASSES = len(CLASS_NAMES)

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
INITIAL_EPOCHS = 100
MAX_EPOCHS = 300
BASELINE_EPOCHS = 15
PHASE2_MAX_EPOCHS = 180
INITIAL_LR = 0.001
FINETUNE_LR = 3e-5
FINETUNE_RESUME_LR = 1.5e-5
EARLY_STOP_PATIENCE = 15
AUG_FEATURE_PASSES = 5

# Required Output Paths
BEST_MODEL_PATH = os.path.join(OUT_MODELS_DIR, "best_model.keras")
FINAL_MODEL_PATH = os.path.join(OUT_MODELS_DIR, "final_model.keras")
BASELINE_MODEL_PATH = os.path.join(OUT_MODELS_DIR, "baseline_custom_cnn.keras")

ACC_GRAPH_PATH = os.path.join(OUT_GRAPHS_DIR, "accuracy_graph.png")
LOSS_GRAPH_PATH = os.path.join(OUT_GRAPHS_DIR, "loss_graph.png")
PR_GRAPH_PATH = os.path.join(OUT_GRAPHS_DIR, "precision_recall.png")
CM_GRAPH_PATH = os.path.join(OUT_GRAPHS_DIR, "confusion_matrix.png")

CLASS_REPORT_PATH = os.path.join(OUT_REPORTS_DIR, "classification_report.txt")
SUMMARY_REPORT_PATH = os.path.join(OUT_REPORTS_DIR, "training_summary.txt")
EVAL_JSON_PATH = os.path.join(OUT_REPORTS_DIR, "evaluation_results.json")
SPLIT_MANIFEST_PATH = os.path.join(OUT_REPORTS_DIR, "split_manifest.json")
HISTORY_CSV_PATH = os.path.join(OUT_LOGS_DIR, "training_history.csv")

CKPT_STATE_PATH = os.path.join(OUT_CKPT_DIR, "checkpoint_state.json")
CKPT_HEAD_BEST_PATH = os.path.join(OUT_CKPT_DIR, "best_head.weights.h5")
CKPT_HEAD_LAST_PATH = os.path.join(OUT_CKPT_DIR, "latest_head.weights.h5")
CKPT_PHASE2_LAST_PATH = os.path.join(OUT_CKPT_DIR, "phase2_latest.keras")
CKPT_HIST_PARTIAL_PATH = os.path.join(OUT_CKPT_DIR, "epoch_history_partial.json")
CKPT_BASELINE_PATH = os.path.join(OUT_CKPT_DIR, "baseline_latest.keras")

BACKEND_MODEL_PATH = os.path.join(BACKEND_MODELS_DIR, "onion_disease_model.keras")
BACKEND_CLASS_INFO_PATH = os.path.join(BACKEND_MODELS_DIR, "class_indices.json")
BACKEND_REF_EMB_PATH = os.path.join(BACKEND_MODELS_DIR, "onion_reference_embeddings.npz")


# ==============================================================================
# 2. DATA INTEGRITY, NEAR-DUPLICATE CLUSTERING & ZERO-LEAKAGE 70/15/15 SPLIT
# ==============================================================================
def extract_source_group(filename: str) -> str:
    """Normalize augmented/Roboflow filenames back to source stem to prevent split leakage."""
    stem = os.path.splitext(filename)[0]
    if ".rf." in stem:
        stem = stem.split(".rf.")[0]
    stem = re.sub(r"(\s*-\s*Copie)+$", "", stem, flags=re.IGNORECASE)
    stem = re.sub(r"-[A-Za-z0-9]{6}$", "", stem)
    stem = re.sub(r"_aug_\d+$", "", stem, flags=re.IGNORECASE)
    return stem.strip()


def _dhash_64(gray_arr: np.ndarray) -> np.uint64:
    """Compute 64-bit difference hash (dHash) from 8x9 grayscale array."""
    diff = gray_arr[:, 1:] > gray_arr[:, :-1]
    bits = diff.flatten().astype(np.uint64)
    weights = np.uint64(1) << np.arange(64, dtype=np.uint64)
    return np.uint64(np.sum(bits * weights))


def compute_transform_invariant_hashes(pil_img: Image.Image) -> np.ndarray:
    """Compute 4 dHashes (orig, flipLR, flipTB, rot180) to catch flipped near-duplicates."""
    g = pil_img.convert("L").resize((9, 8), Image.Resampling.BILINEAR)
    a0 = np.asarray(g, dtype=np.int16)
    return np.array([
        _dhash_64(a0),
        _dhash_64(np.fliplr(a0)),
        _dhash_64(np.flipud(a0)),
        _dhash_64(np.rot90(a0, 2)),
    ], dtype=np.uint64)


def popcount64_vec(arr: np.ndarray) -> np.ndarray:
    """Vectorized 64-bit Hamming weight using uint8 byte lookup table."""
    lut = np.array([bin(i).count("1") for i in range(256)], dtype=np.uint8)
    raw = np.ascontiguousarray(arr, dtype=np.uint64).view(np.uint8).reshape(-1, 8)
    return lut[raw].sum(axis=1)


def cluster_near_duplicates(class_records: list, hamming_thresh: int = 6) -> list:
    """
    Group images sharing either normalized filename stem OR transform-invariant dHash
    similarity (Hamming distance <= hamming_thresh) using Union-Find.
    """
    n = len(class_records)
    if n == 0:
        return []

    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    # 1. Union by normalized source filename stem
    stem_first = {}
    for idx, rec in enumerate(class_records):
        st = rec["stem_group"]
        if st in stem_first:
            union(stem_first[st], idx)
        else:
            stem_first[st] = idx

    # 2. Union by flip-invariant perceptual dHash (vectorized)
    base_hashes = np.array([rec["hashes"][0] for rec in class_records], dtype=np.uint64)
    all_variants = np.array([rec["hashes"] for rec in class_records], dtype=np.uint64)  # (N, 4)

    for i in range(n - 1):
        target_h = base_hashes[i]
        cand_variants = all_variants[i + 1:]  # (N-i-1, 4)
        xor_vals = np.bitwise_xor(cand_variants, target_h)
        dists = popcount64_vec(xor_vals.ravel()).reshape(-1, 4).min(axis=1)
        matches = np.where(dists <= hamming_thresh)[0]
        for m in matches:
            union(i, i + 1 + int(m))

    return [f"{class_records[0]['class_name']}::cluster_{find(i)}" for i in range(n)]


def build_or_load_splits():
    """Audit dataset, remove corrupt/exact duplicates, cluster near-duplicates, split 70/15/15."""
    if os.path.exists(SPLIT_MANIFEST_PATH):
        try:
            with open(SPLIT_MANIFEST_PATH, "r", encoding="utf-8") as f:
                manifest = json.load(f)
            if (
                manifest.get("classes") == CLASS_NAMES
                and all(os.path.exists(x["path"]) for x in manifest.get("test_items", [])[:5])
            ):
                print("[Dataset] Loaded existing verified 70/15/15 split manifest:", SPLIT_MANIFEST_PATH, flush=True)
                return (
                    manifest["train_items"],
                    manifest["val_items"],
                    manifest["test_items"],
                    manifest["summary"],
                )
        except Exception as e:
            print(f"[Dataset] Could not reuse split manifest ({e}), regenerating...", flush=True)

    print("=" * 80, flush=True)
    print("STAGE 1: DATASET INTEGRITY AUDIT, CORRUPTION/DUPLICATE REMOVAL & 70/15/15 SPLIT", flush=True)
    print("=" * 80, flush=True)

    valid_exts = (".jpg", ".jpeg", ".png", ".bmp", ".webp")
    md5_seen = {}
    per_class_records = {c: [] for c in CLASS_NAMES}
    raw_counts = Counter()
    dup_counts = Counter()
    corrupt_counts = Counter()

    for cls_name in CLASS_NAMES:
        folder_name = CATEGORY_FOLDERS[cls_name]
        folder_path = os.path.join(DATASET_DIR, folder_name)
        if not os.path.isdir(folder_path):
            raise FileNotFoundError(f"Required dataset folder missing: {folder_path}")

        for fn in sorted(os.listdir(folder_path)):
            if not fn.lower().endswith(valid_exts):
                continue
            raw_counts[cls_name] += 1
            fp = os.path.join(folder_path, fn)
            try:
                with open(fp, "rb") as fd:
                    file_md5 = hashlib.md5(fd.read()).hexdigest()
                with Image.open(fp) as im:
                    im.verify()
                with Image.open(fp) as im2:
                    rgb_im = im2.convert("RGB")
                    hashes = compute_transform_invariant_hashes(rgb_im)
            except Exception:
                corrupt_counts[cls_name] += 1
                continue

            if file_md5 in md5_seen:
                dup_counts[cls_name] += 1
                continue
            md5_seen[file_md5] = fp

            per_class_records[cls_name].append({
                "path": fp,
                "filename": fn,
                "class_name": cls_name,
                "label": CLASS_TO_IDX[cls_name],
                "stem_group": extract_source_group(fn),
                "hashes": hashes,
            })

    all_records = []
    near_dup_clusters = {}
    for cls_name in CLASS_NAMES:
        recs = per_class_records[cls_name]
        cluster_ids = cluster_near_duplicates(recs, hamming_thresh=6)
        near_dup_clusters[cls_name] = len(set(cluster_ids))
        for r, cid in zip(recs, cluster_ids):
            all_records.append({
                "path": r["path"],
                "filename": r["filename"],
                "class_name": r["class_name"],
                "label": r["label"],
                "group_key": cid,
            })

    group_to_items = defaultdict(list)
    group_to_label = {}
    for rec in all_records:
        gk = rec["group_key"]
        group_to_items[gk].append(rec)
        group_to_label[gk] = rec["label"]

    unique_groups = sorted(group_to_items.keys())
    group_labels = np.array([group_to_label[g] for g in unique_groups])

    # Stratified 70% Train / 30% Temp -> 15% Val / 15% Test over leakage-free clusters
    sss1 = StratifiedShuffleSplit(n_splits=1, test_size=0.30, random_state=SEED)
    train_g_idx, temp_g_idx = next(sss1.split(unique_groups, group_labels))

    temp_groups = [unique_groups[i] for i in temp_g_idx]
    temp_labels = group_labels[temp_g_idx]
    sss2 = StratifiedShuffleSplit(n_splits=1, test_size=0.50, random_state=SEED)
    val_rel_idx, test_rel_idx = next(sss2.split(temp_groups, temp_labels))

    train_groups = [unique_groups[i] for i in train_g_idx]
    val_groups = [temp_groups[i] for i in val_rel_idx]
    test_groups = [temp_groups[i] for i in test_rel_idx]

    assert set(train_groups).isdisjoint(val_groups)
    assert set(train_groups).isdisjoint(test_groups)
    assert set(val_groups).isdisjoint(test_groups)

    def expand(g_list):
        out = []
        for g in g_list:
            out.extend(group_to_items[g])
        random.shuffle(out)
        return out

    train_items = expand(train_groups)
    val_items = expand(val_groups)
    test_items = expand(test_groups)

    print(
        f"{'Class':20s} | {'Raw':5s} | {'Corrupt':7s} | {'MD5Dups':7s} | {'Clusters':8s} | {'Train':5s} | {'Val':4s} | {'Test':4s}",
        flush=True,
    )
    print("-" * 80, flush=True)
    summary = {}
    for cls_name in CLASS_NAMES:
        tr_c = sum(1 for x in train_items if x["class_name"] == cls_name)
        va_c = sum(1 for x in val_items if x["class_name"] == cls_name)
        te_c = sum(1 for x in test_items if x["class_name"] == cls_name)
        summary[cls_name] = {
            "raw_files": raw_counts[cls_name],
            "corrupt_removed": corrupt_counts[cls_name],
            "md5_duplicates_removed": dup_counts[cls_name],
            "near_dup_clusters": near_dup_clusters[cls_name],
            "train_images": tr_c,
            "val_images": va_c,
            "test_images": te_c,
        }
        print(
            f"{cls_name:20s} | {raw_counts[cls_name]:5d} | {corrupt_counts[cls_name]:7d} | "
            f"{dup_counts[cls_name]:7d} | {near_dup_clusters[cls_name]:8d} | "
            f"{tr_c:5d} | {va_c:4d} | {te_c:4d}",
            flush=True,
        )

    total_unique = len(train_items) + len(val_items) + len(test_items)
    print(
        f"Total clean unique images: {total_unique} "
        f"(Train: {len(train_items)} | Val: {len(val_items)} | Test: {len(test_items)})",
        flush=True,
    )

    with open(SPLIT_MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(
            {
                "classes": CLASS_NAMES,
                "class_to_idx": CLASS_TO_IDX,
                "summary": summary,
                "counts": {
                    "total_unique": total_unique,
                    "train": len(train_items),
                    "val": len(val_items),
                    "test": len(test_items),
                },
                "train_items": train_items,
                "val_items": val_items,
                "test_items": test_items,
            },
            f,
            indent=2,
        )

    return train_items, val_items, test_items, summary


def load_split_arrays(items):
    n = len(items)
    x_arr = np.empty((n, IMG_SIZE[0], IMG_SIZE[1], 3), dtype=np.uint8)
    y_idx = np.empty((n,), dtype=np.int32)
    for i, item in enumerate(items):
        with Image.open(item["path"]) as im:
            im = im.convert("RGB").resize(IMG_SIZE, Image.Resampling.BILINEAR)
            x_arr[i] = np.asarray(im, dtype=np.uint8)
        y_idx[i] = item["label"]
    y_oh = tf.keras.utils.to_categorical(y_idx, num_classes=NUM_CLASSES).astype(np.float32)
    return x_arr, y_idx, y_oh


# ==============================================================================
# 3. CUSTOM EPOCH MONITORING + CHECKPOINT RESUME CALLBACK
# ==============================================================================
def _compute_prf(y_true_idx: np.ndarray, probs: np.ndarray):
    y_pred_idx = np.argmax(probs, axis=1)
    p, r, f1, _ = precision_recall_fscore_support(
        y_true_idx, y_pred_idx, average="macro", zero_division=0
    )
    return float(p), float(r), float(f1)


class DetailedEpochMonitor(callbacks.Callback):
    """Logs exact requested metrics per epoch, writes CSV, saves best model & resumable checkpoints."""

    def __init__(
        self,
        model_label: str,
        x_val_input,
        y_val_idx: np.ndarray,
        total_epochs_display: int,
        epoch_records: list,
        csv_path: str,
        best_tracker: dict,
        epoch_offset: int = 0,
        sync_full_model=None,
        best_model_save_path: str = None,
        ckpt_head_best_path: str = None,
        ckpt_head_last_path: str = None,
        ckpt_full_last_path: str = None,
        ckpt_state_path: str = None,
        ckpt_hist_partial_path: str = None,
    ):
        super().__init__()
        self.model_label = model_label
        self.x_val_input = x_val_input
        self.y_val_idx = y_val_idx
        self.total_epochs_display = total_epochs_display
        self.epoch_records = epoch_records
        self.csv_path = csv_path
        self.best_tracker = best_tracker
        self.epoch_offset = epoch_offset
        self.sync_full_model = sync_full_model
        self.best_model_save_path = best_model_save_path
        self.ckpt_head_best_path = ckpt_head_best_path
        self.ckpt_head_last_path = ckpt_head_last_path
        self.ckpt_full_last_path = ckpt_full_last_path
        self.ckpt_state_path = ckpt_state_path
        self.ckpt_hist_partial_path = ckpt_hist_partial_path
        self.t0 = None

    def on_epoch_begin(self, epoch, logs=None):
        self.t0 = time.time()

    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        dt = round(time.time() - self.t0, 2)
        global_ep = self.epoch_offset + epoch + 1

        lr_obj = self.model.optimizer.learning_rate
        lr_val = float(lr_obj.numpy() if hasattr(lr_obj, "numpy") else lr_obj)

        # Compute exact Validation Precision, Recall, F1 at end of every epoch
        val_probs = self.model.predict(self.x_val_input, batch_size=64, verbose=0)
        val_prec, val_rec, val_f1 = _compute_prf(self.y_val_idx, val_probs)

        tr_acc = float(logs.get("accuracy", 0.0))
        va_acc = float(logs.get("val_accuracy", 0.0))
        tr_loss = float(logs.get("loss", 0.0))
        va_loss = float(logs.get("val_loss", 0.0))

        rec = {
            "epoch": global_ep,
            "stage": self.model_label,
            "train_accuracy": round(tr_acc, 6),
            "val_accuracy": round(va_acc, 6),
            "train_loss": round(tr_loss, 6),
            "val_loss": round(va_loss, 6),
            "val_precision": round(val_prec, 6),
            "val_recall": round(val_rec, 6),
            "val_f1": round(val_f1, 6),
            "learning_rate": lr_val,
            "duration_sec": dt,
        }
        self.epoch_records.append(rec)

        write_header = not os.path.exists(self.csv_path) or os.path.getsize(self.csv_path) == 0
        with open(self.csv_path, "a", newline="", encoding="utf-8") as cf:
            cw = csv.writer(cf)
            if write_header:
                cw.writerow([
                    "epoch", "stage", "train_accuracy", "val_accuracy",
                    "train_loss", "val_loss", "val_precision", "val_recall",
                    "val_f1", "learning_rate", "duration_sec"
                ])
            cw.writerow([
                rec["epoch"], rec["stage"], rec["train_accuracy"], rec["val_accuracy"],
                rec["train_loss"], rec["val_loss"], rec["val_precision"], rec["val_recall"],
                rec["val_f1"], rec["learning_rate"], rec["duration_sec"]
            ])

        # Save best checkpoint by (val_f1 primary, -val_loss tie-break) or val_accuracy
        improved = (
            va_acc > self.best_tracker["best_val_acc"] + 1e-5
            or (
                abs(va_acc - self.best_tracker["best_val_acc"]) <= 1e-5
                and va_loss < self.best_tracker["best_val_loss"]
            )
        )
        best_tag = ""
        if improved:
            self.best_tracker["best_val_acc"] = va_acc
            self.best_tracker["best_val_loss"] = va_loss
            self.best_tracker["best_epoch"] = global_ep
            target_model = self.sync_full_model if self.sync_full_model is not None else self.model
            if self.best_model_save_path:
                target_model.save(self.best_model_save_path)
            if self.ckpt_head_best_path:
                self.model.save_weights(self.ckpt_head_best_path)
            best_tag = " [NEW BEST SAVED]"

        if self.ckpt_head_last_path:
            self.model.save_weights(self.ckpt_head_last_path)
        if self.ckpt_full_last_path:
            target_full = self.sync_full_model if self.sync_full_model is not None else self.model
            target_full.save(self.ckpt_full_last_path)
        if self.ckpt_hist_partial_path:
            with open(self.ckpt_hist_partial_path, "w", encoding="utf-8") as hf:
                json.dump(self.epoch_records, hf)
        if self.ckpt_state_path:
            with open(self.ckpt_state_path, "w", encoding="utf-8") as sf:
                json.dump({
                    "last_epoch": global_ep,
                    "stage": self.model_label,
                    "best_val_acc": self.best_tracker["best_val_acc"],
                    "best_val_loss": self.best_tracker["best_val_loss"],
                    "best_epoch": self.best_tracker["best_epoch"],
                }, sf, indent=2)

        print(
            f"\nEpoch {global_ep}/{self.total_epochs_display} ({self.model_label}){best_tag}\n"
            f"Training Accuracy: {tr_acc*100:.2f}%\n"
            f"Validation Accuracy: {va_acc*100:.2f}%\n"
            f"Training Loss: {tr_loss:.4f}\n"
            f"Validation Loss: {va_loss:.4f}\n"
            f"Precision: {val_prec*100:.2f}% | Recall: {val_rec*100:.2f}% | F1-score: {val_f1*100:.2f}%\n"
            f"Learning Rate: {lr_val:.6f} ({dt:.2f}s)",
            flush=True,
        )


# ==============================================================================
# 4. MODEL BUILDERS
# ==============================================================================
def build_baseline_custom_cnn(data_augmentation):
    """Lightweight scratch CNN using Conv2D + SeparableConv2D + BN + MaxPool + GAP + Dense."""
    inp = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), dtype="float32", name="input_image")
    x = data_augmentation(inp)
    x = layers.Conv2D(24, (3, 3), strides=2, padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.15)(x)

    x = layers.SeparableConv2D(48, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.20)(x)

    x = layers.SeparableConv2D(96, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.25)(x)

    x = layers.SeparableConv2D(192, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.ReLU()(x)
    x = layers.GlobalAveragePooling2D(name="global_avg_pool")(x)

    x = layers.Dense(128, activation="relu", kernel_regularizer=tf.keras.regularizers.l2(1e-4))(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.35)(x)
    out = layers.Dense(NUM_CLASSES, activation="softmax", name="disease_predictions")(x)
    return models.Model(inp, out, name="Custom_Scratch_Onion_CNN")


def build_mobilenet_models():
    """Build Transfer Learning MobileNetV2 backbone + classification head + unified 224x224 model."""
    base_cnn = tf.keras.applications.MobileNetV2(
        weights="imagenet",
        include_top=False,
        input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3),
    )
    base_cnn.trainable = False

    feat_in = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), dtype="float32")
    feat_x = layers.Rescaling(scale=2.0, offset=-1.0)(feat_in)
    feat_x = base_cnn(feat_x, training=False)
    feat_out = layers.GlobalAveragePooling2D()(feat_x)
    backbone_gap = models.Model(feat_in, feat_out, name="mobilenetv2_gap")

    head_in = layers.Input(shape=(1280,), name="gap_features")
    hx = layers.BatchNormalization(name="head_bn1")(head_in)
    hx = layers.Dropout(0.42, name="head_dropout1")(hx)
    hx = layers.Dense(
        256,
        activation="relu",
        kernel_regularizer=tf.keras.regularizers.l2(2.5e-4),
        name="head_dense1",
    )(hx)
    hx = layers.BatchNormalization(name="head_bn2")(hx)
    hx = layers.Dropout(0.38, name="head_dropout2")(hx)
    hx = layers.Dense(
        128,
        activation="relu",
        kernel_regularizer=tf.keras.regularizers.l2(2e-4),
        name="head_dense2",
    )(hx)
    hx = layers.BatchNormalization(name="head_bn3")(hx)
    hx = layers.Dropout(0.28, name="head_dropout3")(hx)
    head_out = layers.Dense(NUM_CLASSES, activation="softmax", name="disease_predictions")(hx)
    head_model = models.Model(head_in, head_out, name="cnn_head")

    full_in = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), dtype="float32", name="input_image")
    full_x = layers.Rescaling(scale=2.0, offset=-1.0, name="norm_to_mobilenet")(full_in)
    full_x = base_cnn(full_x, training=False)
    full_x = layers.GlobalAveragePooling2D(name="global_avg_pool")(full_x)
    full_out = head_model(full_x)
    full_model = models.Model(full_in, full_out, name="AgriAI_MobileNetV2_4Class_CNN")

    return base_cnn, backbone_gap, head_model, full_model


# ==============================================================================
# 5. EVALUATION, MISCLASSIFICATION AUDIT & GRAPH GENERATION
# ==============================================================================
def evaluate_model_on_split(model, x_ds, y_true_idx, items=None):
    probs = model.predict(x_ds, verbose=0)
    loss_val, acc_val = model.evaluate(x_ds, verbose=0)
    y_pred = np.argmax(probs, axis=1)

    prec_m, rec_m, f1_m, _ = precision_recall_fscore_support(y_true_idx, y_pred, average="macro", zero_division=0)
    prec_w, rec_w, f1_w, _ = precision_recall_fscore_support(y_true_idx, y_pred, average="weighted", zero_division=0)
    cm = confusion_matrix(y_true_idx, y_pred, labels=list(range(NUM_CLASSES)))
    rep_txt = classification_report(y_true_idx, y_pred, target_names=CLASS_NAMES, digits=4, zero_division=0)
    rep_dict = classification_report(y_true_idx, y_pred, target_names=CLASS_NAMES, output_dict=True, zero_division=0)

    per_class_acc = {}
    for i, cname in enumerate(CLASS_NAMES):
        row_sum = int(cm[i].sum())
        per_class_acc[cname] = round(float(cm[i, i] / row_sum) * 100.0, 2) if row_sum > 0 else 0.0

    misclassified = []
    if items is not None:
        for idx, (yt, yp) in enumerate(zip(y_true_idx, y_pred)):
            if int(yt) != int(yp):
                misclassified.append({
                    "file": items[idx]["filename"],
                    "path": items[idx]["path"],
                    "true_class": CLASS_NAMES[int(yt)],
                    "predicted_class": CLASS_NAMES[int(yp)],
                    "true_prob_pct": round(float(probs[idx, int(yt)]) * 100.0, 2),
                    "predicted_prob_pct": round(float(probs[idx, int(yp)]) * 100.0, 2),
                })

    return {
        "loss": round(float(loss_val), 4),
        "accuracy_pct": round(float(acc_val) * 100.0, 2),
        "macro_precision_pct": round(float(prec_m) * 100.0, 2),
        "macro_recall_pct": round(float(rec_m) * 100.0, 2),
        "macro_f1_pct": round(float(f1_m) * 100.0, 2),
        "weighted_precision_pct": round(float(prec_w) * 100.0, 2),
        "weighted_recall_pct": round(float(rec_w) * 100.0, 2),
        "weighted_f1_pct": round(float(f1_w) * 100.0, 2),
        "per_class_accuracy_pct": per_class_acc,
        "confusion_matrix": cm,
        "classification_report_text": rep_txt,
        "classification_report_dict": rep_dict,
        "probs": probs,
        "y_pred": y_pred,
        "misclassified": misclassified,
    }


def generate_all_graphs(epoch_records, test_eval, y_test_idx):
    ep = [r["epoch"] for r in epoch_records]
    tr_acc = [r["train_accuracy"] * 100.0 for r in epoch_records]
    va_acc = [r["val_accuracy"] * 100.0 for r in epoch_records]
    tr_loss = [r["train_loss"] for r in epoch_records]
    va_loss = [r["val_loss"] for r in epoch_records]
    va_prec = [r["val_precision"] * 100.0 for r in epoch_records]
    va_rec = [r["val_recall"] * 100.0 for r in epoch_records]
    va_f1 = [r["val_f1"] * 100.0 for r in epoch_records]

    best_idx = int(np.argmax(va_acc))
    best_ep = ep[best_idx]

    # 1. accuracy_graph.png
    fig, ax = plt.subplots(figsize=(9, 5.5), dpi=150)
    ax.plot(ep, tr_acc, label="Training Accuracy (%)", color="#10b981", linewidth=2)
    ax.plot(ep, va_acc, label="Validation Accuracy (%)", color="#3b82f6", linewidth=2)
    ax.axhline(test_eval["accuracy_pct"], color="#06b6d4", linestyle="-.", linewidth=1.4, label=f"Untouched Test Accuracy ({test_eval['accuracy_pct']:.2f}%)")
    ax.axvline(best_ep, color="#f59e0b", linestyle="--", linewidth=1.4, label=f"Best Epoch ({best_ep}: {va_acc[best_idx]:.2f}%)")
    ax.set_title("Model Accuracy vs Epoch", fontsize=13, fontweight="bold")
    ax.set_xlabel("Epoch")
    ax.set_ylabel("Accuracy (%)")
    ax.grid(True, alpha=0.25)
    ax.legend(loc="lower right", fontsize=9)
    plt.tight_layout()
    plt.savefig(ACC_GRAPH_PATH)
    plt.close(fig)

    # 2. loss_graph.png
    fig, ax = plt.subplots(figsize=(9, 5.5), dpi=150)
    ax.plot(ep, tr_loss, label="Training Loss", color="#ef4444", linewidth=2)
    ax.plot(ep, va_loss, label="Validation Loss", color="#8b5cf6", linewidth=2)
    ax.axvline(best_ep, color="#f59e0b", linestyle="--", linewidth=1.4, label=f"Best Epoch ({best_ep})")
    ax.set_title("Categorical Crossentropy Loss vs Epoch", fontsize=13, fontweight="bold")
    ax.set_xlabel("Epoch")
    ax.set_ylabel("Loss")
    ax.grid(True, alpha=0.25)
    ax.legend(loc="upper right", fontsize=9)
    plt.tight_layout()
    plt.savefig(LOSS_GRAPH_PATH)
    plt.close(fig)

    # 3. precision_recall.png (Epoch trajectories + Test Precision-Recall curves per class)
    fig, axes = plt.subplots(1, 2, figsize=(14, 5.5), dpi=150)
    axes[0].plot(ep, va_prec, label="Val Macro Precision (%)", color="#0ea5e9", linewidth=1.9)
    axes[0].plot(ep, va_rec, label="Val Macro Recall (%)", color="#10b981", linewidth=1.9)
    axes[0].plot(ep, va_f1, label="Val Macro F1 (%)", color="#f59e0b", linewidth=2.1)
    axes[0].axvline(best_ep, color="#64748b", linestyle="--", linewidth=1.2, label=f"Best Epoch ({best_ep})")
    axes[0].set_title("Validation Precision, Recall & F1 vs Epoch", fontsize=12, fontweight="bold")
    axes[0].set_xlabel("Epoch")
    axes[0].set_ylabel("Score (%)")
    axes[0].grid(True, alpha=0.25)
    axes[0].legend(loc="lower right", fontsize=9)

    y_test_oh = tf.keras.utils.to_categorical(y_test_idx, num_classes=NUM_CLASSES)
    colors = ["#8b5cf6", "#10b981", "#ec4899", "#f59e0b"]
    for i, cname in enumerate(CLASS_NAMES):
        prec_c, rec_c, _ = precision_recall_curve(y_test_oh[:, i], test_eval["probs"][:, i])
        ap = average_precision_score(y_test_oh[:, i], test_eval["probs"][:, i])
        axes[1].plot(rec_c, prec_c, color=colors[i % len(colors)], linewidth=2, label=f"{CLASS_DISPLAY_NAMES[cname]} (AP={ap:.3f})")
    axes[1].set_title("Independent Test Precision-Recall Curve (4 Classes)", fontsize=12, fontweight="bold")
    axes[1].set_xlabel("Recall")
    axes[1].set_ylabel("Precision")
    axes[1].set_xlim([0.0, 1.02])
    axes[1].set_ylim([0.0, 1.05])
    axes[1].grid(True, alpha=0.25)
    axes[1].legend(loc="lower left", fontsize=8.5)
    plt.tight_layout()
    plt.savefig(PR_GRAPH_PATH)
    plt.close(fig)

    # 4. confusion_matrix.png
    cm = test_eval["confusion_matrix"]
    fig_cm, ax_cm = plt.subplots(figsize=(8.5, 7), dpi=150)
    cm_norm = cm.astype(np.float32) / np.maximum(cm.sum(axis=1, keepdims=True), 1)
    im_cm = ax_cm.imshow(cm_norm, interpolation="nearest", cmap="Greens", vmin=0.0, vmax=1.0)
    plt.colorbar(im_cm, ax=ax_cm, fraction=0.046, pad=0.04, label="Recall / Row Proportion")
    display_labels = [CLASS_DISPLAY_NAMES[c] for c in CLASS_NAMES]
    ax_cm.set(
        xticks=np.arange(NUM_CLASSES),
        yticks=np.arange(NUM_CLASSES),
        xticklabels=display_labels,
        yticklabels=display_labels,
        xlabel="Predicted Class",
        ylabel="True Class",
        title=f"4-Class Onion Disease Test Confusion Matrix (Acc: {test_eval['accuracy_pct']:.2f}%)",
    )
    plt.setp(ax_cm.get_xticklabels(), rotation=22, ha="right")
    for i in range(NUM_CLASSES):
        for j in range(NUM_CLASSES):
            txt_color = "white" if cm_norm[i, j] > 0.55 else "black"
            ax_cm.text(j, i, f"{cm[i, j]}\n({cm_norm[i, j]*100:.1f}%)", ha="center", va="center", color=txt_color, fontsize=9.5)
    plt.tight_layout()
    plt.savefig(CM_GRAPH_PATH)
    plt.close(fig_cm)


def main():
    parser = argparse.ArgumentParser(description="AgriAI 4-Class Onion Disease CNN Training & Evaluation Pipeline")
    parser.add_argument("--resume", action="store_true", help="Resume Phase 1 training from saved checkpoint state")
    parser.add_argument("--resume-phase2", action="store_true", help="Continue Phase 2 end-to-end fine-tuning from last completed epoch")
    parser.add_argument("--no-early-stop-phase2", action="store_true", help="Run all remaining epochs up to MAX_EPOCHS (300) without Phase 2 EarlyStopping")
    parser.add_argument("--skip-baseline", action="store_true", help="Skip scratch CNN comparison if already evaluated")
    args = parser.parse_args()

    t_pipeline_start = time.time()
    print("=" * 80, flush=True)
    print("AgriAI 4-Class Onion Disease CNN Training & Optimization Pipeline", flush=True)
    print(f"Classes (4): {[CLASS_DISPLAY_NAMES[c] for c in CLASS_NAMES]}", flush=True)
    print("=" * 80, flush=True)

    train_items, val_items, test_items, split_summary = build_or_load_splits()

    print("\nPreloading 224x224 RGB image arrays...", flush=True)
    t_img = time.time()
    X_train, y_train_idx, Y_train = load_split_arrays(train_items)
    X_val, y_val_idx, Y_val = load_split_arrays(val_items)
    X_test, y_test_idx, Y_test = load_split_arrays(test_items)
    print(f"Loaded Train={len(X_train)}, Val={len(X_val)}, Test={len(X_test)} in {time.time() - t_img:.1f}s.", flush=True)

    raw_cw = compute_class_weight(class_weight="balanced", classes=np.arange(NUM_CLASSES), y=y_train_idx)
    class_weight_dict = {i: float(np.clip(w, 0.35, 8.0)) for i, w in enumerate(raw_cw)}
    print("Bounded training class weights:", {CLASS_NAMES[i]: round(v, 3) for i, v in class_weight_dict.items()}, flush=True)

    # Training-only data augmentation pipeline (never applied to Val or Test)
    train_augmentation = tf.keras.Sequential([
        layers.RandomFlip("horizontal_and_vertical"),
        layers.RandomRotation(0.14),
        layers.RandomZoom(0.12),
        layers.RandomTranslation(0.07, 0.07),
        layers.RandomContrast(0.12),
    ], name="train_only_augmentation")

    val_ds_live = tf.data.Dataset.from_tensor_slices((X_val, Y_val)).batch(BATCH_SIZE).map(
        lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by), num_parallel_calls=tf.data.AUTOTUNE
    ).prefetch(tf.data.AUTOTUNE)
    test_ds_live = tf.data.Dataset.from_tensor_slices((X_test, Y_test)).batch(BATCH_SIZE).map(
        lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by), num_parallel_calls=tf.data.AUTOTUNE
    ).prefetch(tf.data.AUTOTUNE)
    train_clean_ds_live = tf.data.Dataset.from_tensor_slices((X_train, Y_train)).batch(BATCH_SIZE).map(
        lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by), num_parallel_calls=tf.data.AUTOTUNE
    ).prefetch(tf.data.AUTOTUNE)

    # ==========================================================================
    # MODEL COMPARISON A: BASELINE CUSTOM SCRATCH CNN (224x224)
    # ==========================================================================
    baseline_results = None
    prev_duration_sec = 0.0
    if args.resume_phase2 and os.path.exists(EVAL_JSON_PATH):
        try:
            with open(EVAL_JSON_PATH, "r", encoding="utf-8") as ef:
                prev_eval = json.load(ef)
            baseline_results = prev_eval.get("model_comparison", {}).get("baseline_scratch_cnn")
            prev_duration_sec = float(prev_eval.get("training_duration_sec", 0.0))
        except Exception:
            pass

    if not args.skip_baseline and not args.resume_phase2:
        print("\n" + "=" * 80, flush=True)
        print(f"STAGE 2: BASELINE CUSTOM SCRATCH CNN ({BASELINE_EPOCHS} Epochs, 224x224) FOR MODEL COMPARISON", flush=True)
        print("=" * 80, flush=True)

        t_base = time.time()
        baseline_cnn = build_baseline_custom_cnn(train_augmentation)
        print(f"Custom Scratch CNN Parameters: {baseline_cnn.count_params():,}", flush=True)
        baseline_cnn.compile(
            optimizer=tf.keras.optimizers.AdamW(learning_rate=INITIAL_LR, weight_decay=1e-4),
            loss="categorical_crossentropy",
            metrics=["accuracy"],
        )

        train_ds_scratch = (
            tf.data.Dataset.from_tensor_slices((X_train, Y_train))
            .shuffle(len(X_train), seed=SEED, reshuffle_each_iteration=True)
            .batch(BATCH_SIZE)
            .map(lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by), num_parallel_calls=tf.data.AUTOTUNE)
            .prefetch(tf.data.AUTOTUNE)
        )

        baseline_history = baseline_cnn.fit(
            train_ds_scratch,
            validation_data=val_ds_live,
            epochs=BASELINE_EPOCHS,
            class_weight=class_weight_dict,
            callbacks=[
                callbacks.ModelCheckpoint(CKPT_BASELINE_PATH, monitor="val_accuracy", save_best_only=True, verbose=0),
                callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=3, min_lr=1e-5, verbose=0),
                callbacks.EarlyStopping(monitor="val_loss", patience=6, restore_best_weights=True, verbose=1),
            ],
            verbose=2,
        )
        baseline_cnn.save(BASELINE_MODEL_PATH)
        base_test_eval = evaluate_model_on_split(baseline_cnn, test_ds_live, y_test_idx, test_items)
        base_dur = round(time.time() - t_base, 1)
        baseline_results = {
            "architecture": "Custom_Scratch_Separable_CNN_224x224",
            "params": int(baseline_cnn.count_params()),
            "epochs_ran": len(baseline_history.history.get("loss", [])),
            "duration_sec": base_dur,
            "best_val_accuracy_pct": round(max(baseline_history.history.get("val_accuracy", [0])) * 100.0, 2),
            "test_accuracy_pct": base_test_eval["accuracy_pct"],
            "test_loss": base_test_eval["loss"],
            "macro_precision_pct": base_test_eval["macro_precision_pct"],
            "macro_recall_pct": base_test_eval["macro_recall_pct"],
            "macro_f1_pct": base_test_eval["macro_f1_pct"],
            "per_class_accuracy_pct": base_test_eval["per_class_accuracy_pct"],
        }
        print(
            f"[Baseline Scratch CNN Result] Val Acc={baseline_results['best_val_accuracy_pct']}% | "
            f"Test Acc={baseline_results['test_accuracy_pct']}% | Macro F1={baseline_results['macro_f1_pct']}% ({base_dur}s)",
            flush=True,
        )
        del baseline_cnn

    # ==========================================================================
    # MODEL COMPARISON B: OPTIMIZED MOBILENETV2 TRANSFER-LEARNING CNN (100-300 EPOCHS)
    # ==========================================================================
    print("\n" + "=" * 80, flush=True)
    print("STAGE 3: EXTRACTING TRAINING-ONLY AUGMENTED VIEWS & CLEAN VAL/TEST EMBEDDINGS", flush=True)
    print("=" * 80, flush=True)

    base_cnn, backbone_gap, head_model, full_model = build_mobilenet_models()
    print(f"MobileNetV2 Transfer CNN Total Parameters: {full_model.count_params():,}", flush=True)

    epoch_records = []
    best_tracker = {"best_val_acc": -1.0, "best_val_loss": 1e9, "best_epoch": 0}
    epochs_done_p1 = 0

    if args.resume_phase2:
        if not os.path.exists(CKPT_HIST_PARTIAL_PATH) or not (os.path.exists(CKPT_PHASE2_LAST_PATH) or os.path.exists(FINAL_MODEL_PATH)):
            raise FileNotFoundError("Cannot --resume-phase2: missing partial history or saved Phase 2 model.")
        with open(CKPT_HIST_PARTIAL_PATH, "r", encoding="utf-8") as hf:
            epoch_records = json.load(hf)
        if os.path.exists(CKPT_STATE_PATH):
            with open(CKPT_STATE_PATH, "r", encoding="utf-8") as sf:
                st = json.load(sf)
            best_tracker["best_val_acc"] = float(st.get("best_val_acc", -1.0))
            best_tracker["best_val_loss"] = float(st.get("best_val_loss", 1e9))
            best_tracker["best_epoch"] = int(st.get("best_epoch", 0))
        epochs_done_p1 = len(epoch_records)
        resume_model_path = CKPT_PHASE2_LAST_PATH if os.path.exists(CKPT_PHASE2_LAST_PATH) else FINAL_MODEL_PATH
        print(
            f"[Resume Phase 2] Restored {epochs_done_p1} completed epochs. "
            f"Best so far: Epoch {best_tracker['best_epoch']} ({best_tracker['best_val_acc']*100:.2f}% Val Acc). "
            f"Loading {resume_model_path}...",
            flush=True,
        )
    else:
        val_norm_ds = tf.data.Dataset.from_tensor_slices(X_val).batch(64).map(
            lambda bx: tf.cast(bx, tf.float32) / 255.0, num_parallel_calls=tf.data.AUTOTUNE
        ).prefetch(tf.data.AUTOTUNE)
        F_val = backbone_gap.predict(val_norm_ds, verbose=0)

        # Multi-pass training feature extraction + balanced augmentation specifically on Downy Mildew (train-only!)
        aug_feats = []
        aug_labels = []
        t_ext = time.time()
        for p in range(AUG_FEATURE_PASSES):
            if p == 0:
                ds_p = tf.data.Dataset.from_tensor_slices(X_train).batch(64).map(
                    lambda bx: tf.cast(bx, tf.float32) / 255.0, num_parallel_calls=tf.data.AUTOTUNE
                ).prefetch(tf.data.AUTOTUNE)
            else:
                ds_p = tf.data.Dataset.from_tensor_slices(X_train).batch(64).map(
                    lambda bx: tf.clip_by_value(train_augmentation(tf.cast(bx, tf.float32) / 255.0, training=True), 0.0, 1.0),
                    num_parallel_calls=tf.data.AUTOTUNE,
                ).prefetch(tf.data.AUTOTUNE)
            fp = backbone_gap.predict(ds_p, verbose=0)
            aug_feats.append(fp)
            aug_labels.append(Y_train)

        # Extra training-only augmented views for minority Downy Mildew so gradient representation is robust
        downy_idx = CLASS_TO_IDX["downy_mildew"]
        downy_mask = (y_train_idx == downy_idx)
        if np.any(downy_mask):
            X_downy = X_train[downy_mask]
            Y_downy = Y_train[downy_mask]
            for _ in range(10):
                ds_d = tf.data.Dataset.from_tensor_slices(X_downy).batch(16).map(
                    lambda bx: tf.clip_by_value(train_augmentation(tf.cast(bx, tf.float32) / 255.0, training=True), 0.0, 1.0),
                    num_parallel_calls=tf.data.AUTOTUNE,
                )
                aug_feats.append(backbone_gap.predict(ds_d, verbose=0))
                aug_labels.append(Y_downy)

        F_train = np.vstack(aug_feats)
        Y_train_aug = np.vstack(aug_labels)
        perm = np.random.permutation(len(F_train))
        F_train = F_train[perm]
        Y_train_aug = Y_train_aug[perm]
        print(f"Feature pool built: {F_train.shape} in {time.time() - t_ext:.1f}s (Downy minority train oversampled safely).", flush=True)

        # Recompute exact weights on augmented training pool
        y_train_aug_idx = np.argmax(Y_train_aug, axis=1)
        aug_cw_arr = compute_class_weight("balanced", classes=np.arange(NUM_CLASSES), y=y_train_aug_idx)
        aug_cw_dict = {i: float(np.clip(w, 0.4, 4.5)) for i, w in enumerate(aug_cw_arr)}

        # Resume check
        initial_epoch = 0
        if args.resume and os.path.exists(CKPT_STATE_PATH) and os.path.exists(CKPT_HEAD_LAST_PATH) and os.path.exists(CKPT_HIST_PARTIAL_PATH):
            with open(CKPT_STATE_PATH, "r", encoding="utf-8") as sf:
                st = json.load(sf)
            with open(CKPT_HIST_PARTIAL_PATH, "r", encoding="utf-8") as hf:
                epoch_records = json.load(hf)
            head_model.load_weights(CKPT_HEAD_LAST_PATH)
            initial_epoch = int(st.get("last_epoch", 0))
            best_tracker["best_val_acc"] = float(st.get("best_val_acc", -1.0))
            best_tracker["best_val_loss"] = float(st.get("best_val_loss", 1e9))
            best_tracker["best_epoch"] = int(st.get("best_epoch", 0))
            print(f"[Resume] Restored checkpoint at epoch {initial_epoch}.", flush=True)
        else:
            if os.path.exists(HISTORY_CSV_PATH):
                os.remove(HISTORY_CSV_PATH)

        print("\n" + "=" * 80, flush=True)
        print(f"STAGE 4: PHASE 1 TRAINING (Min Target: {INITIAL_EPOCHS}, Max: {MAX_EPOCHS} Epochs, EarlyStopping Patience={EARLY_STOP_PATIENCE})", flush=True)
        print("=" * 80, flush=True)

        # Gentle AdamW + L2 + label smoothing helps sustained monotonic generalization beyond 100 epochs
        head_model.compile(
            optimizer=tf.keras.optimizers.AdamW(learning_rate=INITIAL_LR * 0.45, weight_decay=2e-4),
            loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.02),
            metrics=["accuracy"],
        )

        p1_monitor = DetailedEpochMonitor(
            model_label="Phase1_TransferHead",
            x_val_input=F_val,
            y_val_idx=y_val_idx,
            total_epochs_display=MAX_EPOCHS,
            epoch_records=epoch_records,
            csv_path=HISTORY_CSV_PATH,
            best_tracker=best_tracker,
            epoch_offset=0,
            sync_full_model=full_model,
            best_model_save_path=BEST_MODEL_PATH,
            ckpt_head_best_path=CKPT_HEAD_BEST_PATH,
            ckpt_head_last_path=CKPT_HEAD_LAST_PATH,
            ckpt_state_path=CKPT_STATE_PATH,
            ckpt_hist_partial_path=CKPT_HIST_PARTIAL_PATH,
        )

        head_model.fit(
            F_train,
            Y_train_aug,
            validation_data=(F_val, Y_val),
            batch_size=BATCH_SIZE,
            initial_epoch=initial_epoch,
            epochs=MAX_EPOCHS,
            class_weight=aug_cw_dict,
            callbacks=[
                p1_monitor,
                callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.65, patience=5, min_lr=1e-6, verbose=1),
                callbacks.EarlyStopping(
                    monitor="val_loss",
                    patience=EARLY_STOP_PATIENCE,
                    min_delta=1e-4,
                    restore_best_weights=True,
                    verbose=1,
                ),
            ],
            verbose=0,
        )

        # Ensure best Phase 1 weights are loaded into full_model & saved cleanly
        if os.path.exists(CKPT_HEAD_BEST_PATH):
            head_model.load_weights(CKPT_HEAD_BEST_PATH)
            full_model.save(BEST_MODEL_PATH)

        epochs_done_p1 = len(epoch_records)

    # ==========================================================================
    # PHASE 2: END-TO-END 224x224 SELECTIVE FINE-TUNING
    # ==========================================================================
    if epochs_done_p1 < MAX_EPOCHS and PHASE2_MAX_EPOCHS > 0:
        if args.resume_phase2 and epoch_records:
            active_lr = max(float(epoch_records[-1].get("learning_rate", FINETUNE_RESUME_LR)), 3e-6)
        elif args.resume_phase2:
            active_lr = FINETUNE_RESUME_LR
        else:
            active_lr = FINETUNE_LR
        patience_label = "Disabled (Run to 300)" if args.no_early_stop_phase2 else str(EARLY_STOP_PATIENCE)
        print("\n" + "=" * 80, flush=True)
        print(f"STAGE 5: PHASE 2 END-TO-END 224x224 FINE-TUNING (Starting Epoch {epochs_done_p1 + 1}, Max {MAX_EPOCHS}, EarlyStopping={patience_label}, LR={active_lr})", flush=True)
        print("=" * 80, flush=True)

        src_path = (CKPT_PHASE2_LAST_PATH if os.path.exists(CKPT_PHASE2_LAST_PATH) else FINAL_MODEL_PATH) if args.resume_phase2 else BEST_MODEL_PATH
        loaded_p2_full = tf.keras.models.load_model(src_path, compile=False)
        full_model.set_weights(loaded_p2_full.get_weights())

        base_cnn.trainable = True
        for layer in base_cnn.layers[:-20]:
            layer.trainable = False
        for layer in base_cnn.layers[-20:]:
            layer.trainable = not isinstance(layer, layers.BatchNormalization)

        full_model.compile(
            optimizer=tf.keras.optimizers.AdamW(learning_rate=active_lr, weight_decay=1e-4),
            loss=tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.02),
            metrics=["accuracy"],
        )

        train_ds_live = (
            tf.data.Dataset.from_tensor_slices((X_train, Y_train))
            .shuffle(len(X_train), seed=SEED, reshuffle_each_iteration=True)
            .batch(BATCH_SIZE)
            .map(
                lambda bx, by: (
                    tf.clip_by_value(train_augmentation(tf.cast(bx, tf.float32) / 255.0, training=True), 0.0, 1.0),
                    by,
                ),
                num_parallel_calls=tf.data.AUTOTUNE,
            )
            .prefetch(tf.data.AUTOTUNE)
        )

        p2_monitor = DetailedEpochMonitor(
            model_label="Phase2_FineTune",
            x_val_input=val_ds_live,
            y_val_idx=y_val_idx,
            total_epochs_display=MAX_EPOCHS,
            epoch_records=epoch_records,
            csv_path=HISTORY_CSV_PATH,
            best_tracker=best_tracker,
            epoch_offset=epochs_done_p1,
            sync_full_model=None,
            best_model_save_path=BEST_MODEL_PATH,
            ckpt_head_last_path=None,
            ckpt_full_last_path=CKPT_PHASE2_LAST_PATH,
            ckpt_state_path=CKPT_STATE_PATH,
            ckpt_hist_partial_path=CKPT_HIST_PARTIAL_PATH,
        )

        p2_callbacks = [
            p2_monitor,
            callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=8 if args.no_early_stop_phase2 else 5, min_lr=1e-7, verbose=1),
        ]
        if not args.no_early_stop_phase2:
            p2_callbacks.append(
                callbacks.EarlyStopping(monitor="val_loss", patience=EARLY_STOP_PATIENCE, min_delta=1e-4, restore_best_weights=True, verbose=1)
            )

        p2_epochs = min(PHASE2_MAX_EPOCHS, MAX_EPOCHS - epochs_done_p1)
        full_model.fit(
            train_ds_live,
            validation_data=val_ds_live,
            epochs=p2_epochs,
            class_weight=class_weight_dict,
            callbacks=p2_callbacks,
            verbose=0,
        )

    full_model.save(FINAL_MODEL_PATH)

    # ==========================================================================
    # 6. EVALUATION ON TRAIN / VAL / UNTOUCHED TEST + GRAPHS & REPORTS
    # ==========================================================================
    print("\n" + "=" * 80, flush=True)
    print("STAGE 6: FINAL EVALUATION ON UNTOUCHED TEST SET & GRAPH/REPORT EXPORT", flush=True)
    print("=" * 80, flush=True)

    best_model = tf.keras.models.load_model(BEST_MODEL_PATH, compile=False)
    best_model.compile(
        optimizer=tf.keras.optimizers.AdamW(learning_rate=FINETUNE_LR, weight_decay=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )

    train_eval = evaluate_model_on_split(best_model, train_clean_ds_live, y_train_idx)
    val_eval = evaluate_model_on_split(best_model, val_ds_live, y_val_idx)
    test_eval = evaluate_model_on_split(best_model, test_ds_live, y_test_idx, test_items)

    generate_all_graphs(epoch_records, test_eval, y_test_idx)

    best_train_acc = max(r["train_accuracy"] for r in epoch_records) * 100.0
    best_val_acc = best_tracker["best_val_acc"] * 100.0
    best_ep = best_tracker["best_epoch"]
    total_dur = round(prev_duration_sec + (time.time() - t_pipeline_start), 2)

    train_test_gap = round(train_eval["accuracy_pct"] - test_eval["accuracy_pct"], 2)
    val_test_gap = round(val_eval["accuracy_pct"] - test_eval["accuracy_pct"], 2)

    overfit_status = (
        "Healthy generalization (Train-Test gap <= 4%)"
        if abs(train_test_gap) <= 4.0
        else (
            "Mild generalization gap; monitor class-level recall"
            if abs(train_test_gap) <= 8.0
            else "Noticeable overfitting (Train significantly higher than Test)"
        )
    )

    with open(CLASS_REPORT_PATH, "w", encoding="utf-8") as f:
        f.write("AgriAI 4-Class Onion Disease Classification Report (Untouched Test Set)\n")
        f.write("=" * 72 + "\n\n")
        f.write(test_eval["classification_report_text"])
        f.write("\nPer-Class Accuracy (%):\n")
        for c, acc in test_eval["per_class_accuracy_pct"].items():
            f.write(f"  - {CLASS_DISPLAY_NAMES[c]} ({c}): {acc:.2f}%\n")
        f.write("\nConfusion Matrix (rows=True, cols=Predicted):\n")
        f.write(f"Classes: {CLASS_NAMES}\n")
        f.write(str(test_eval["confusion_matrix"]) + "\n")
        f.write(f"\nMisclassified Test Images ({len(test_eval['misclassified'])}/{len(test_items)}):\n")
        for m in test_eval["misclassified"][:50]:
            f.write(
                f"  - {m['file']} | True: {m['true_class']} ({m['true_prob_pct']}%) "
                f"-> Pred: {m['predicted_class']} ({m['predicted_prob_pct']}%)\n"
            )

    eval_json = {
        "classes": CLASS_NAMES,
        "class_display_names": CLASS_DISPLAY_NAMES,
        "dataset_split_summary": split_summary,
        "training_config": {
            "img_size": list(IMG_SIZE),
            "batch_size": BATCH_SIZE,
            "initial_epochs_target": INITIAL_EPOCHS,
            "max_epochs": MAX_EPOCHS,
            "early_stopping_patience": EARLY_STOP_PATIENCE,
            "optimizer": "AdamW",
            "initial_lr": INITIAL_LR,
            "finetune_lr": FINETUNE_LR,
        },
        "total_epochs_completed": len(epoch_records),
        "best_epoch": best_ep,
        "best_training_accuracy_pct": round(best_train_acc, 2),
        "best_validation_accuracy_pct": round(best_val_acc, 2),
        "best_validation_loss": round(best_tracker["best_val_loss"], 4),
        "final_clean_train_accuracy_pct": train_eval["accuracy_pct"],
        "final_val_accuracy_pct": val_eval["accuracy_pct"],
        "final_test_accuracy_pct": test_eval["accuracy_pct"],
        "final_test_loss": test_eval["loss"],
        "test_macro_precision_pct": test_eval["macro_precision_pct"],
        "test_macro_recall_pct": test_eval["macro_recall_pct"],
        "test_macro_f1_pct": test_eval["macro_f1_pct"],
        "test_weighted_precision_pct": test_eval["weighted_precision_pct"],
        "test_weighted_recall_pct": test_eval["weighted_recall_pct"],
        "test_weighted_f1_pct": test_eval["weighted_f1_pct"],
        "per_class_accuracy_pct": test_eval["per_class_accuracy_pct"],
        "confusion_matrix": test_eval["confusion_matrix"].tolist(),
        "misclassified_count": len(test_eval["misclassified"]),
        "misclassified_samples": test_eval["misclassified"],
        "overfitting_analysis": {
            "train_minus_test_pct": train_test_gap,
            "val_minus_test_pct": val_test_gap,
            "assessment": overfit_status,
        },
        "training_duration_sec": total_dur,
        "model_comparison": {
            "baseline_scratch_cnn": baseline_results,
            "mobilenetv2_transfer_cnn": {
                "architecture": "AgriAI MobileNetV2-CNN (4 Onion Pathology Classes, 224x224)",
                "params": int(best_model.count_params()),
                "test_accuracy_pct": test_eval["accuracy_pct"],
                "macro_f1_pct": test_eval["macro_f1_pct"],
            },
        },
    }

    with open(EVAL_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(eval_json, f, indent=2)

    with open(SUMMARY_REPORT_PATH, "w", encoding="utf-8") as f:
        f.write("AgriAI 4-Class Onion Disease CNN - Final Training Summary\n")
        f.write("=" * 72 + "\n")
        f.write(f"Total Epochs Completed:    {len(epoch_records)}\n")
        f.write(f"Best Epoch Number:         {best_ep}\n")
        f.write(f"Best Training Accuracy:    {best_train_acc:.2f}%\n")
        f.write(f"Best Validation Accuracy:  {best_val_acc:.2f}%\n")
        f.write(f"Final Test Accuracy:       {test_eval['accuracy_pct']:.2f}%\n")
        f.write(f"Macro Precision / Recall / F1: {test_eval['macro_precision_pct']:.2f}% / {test_eval['macro_recall_pct']:.2f}% / {test_eval['macro_f1_pct']:.2f}%\n")
        f.write(f"Weighted Precision / Recall / F1: {test_eval['weighted_precision_pct']:.2f}% / {test_eval['weighted_recall_pct']:.2f}% / {test_eval['weighted_f1_pct']:.2f}%\n")
        f.write(f"Training Duration:         {total_dur:.1f}s ({total_dur/60.0:.2f} min)\n")
        f.write(f"Overfitting Analysis:      {overfit_status} (Train-Test gap={train_test_gap:+.2f}%)\n")
        f.write(f"Saved Best Model:          {BEST_MODEL_PATH}\n")
        f.write(f"Saved Backend Model:       {BACKEND_MODEL_PATH}\n\n")
        if baseline_results:
            f.write("Model Comparison (Same Untouched 15% Test Set):\n")
            f.write(f"  - Custom Scratch CNN ({baseline_results['epochs_ran']} epochs): Test Acc={baseline_results['test_accuracy_pct']}% | Macro F1={baseline_results['macro_f1_pct']}%\n")
            f.write(f"  - MobileNetV2 Transfer CNN ({len(epoch_records)} epochs): Test Acc={test_eval['accuracy_pct']}% | Macro F1={test_eval['macro_f1_pct']}%\n")

    # ==========================================================================
    # 7. EXPORT & INTEGRATE WINNING MODEL INTO EXISTING FASTAPI BACKEND
    # ==========================================================================
    print("\n" + "=" * 80, flush=True)
    print("STAGE 7: INTEGRATING MODEL INTO BACKEND & REBUILDING REFERENCE EMBEDDINGS", flush=True)
    print("=" * 80, flush=True)

    shutil.copy2(BEST_MODEL_PATH, BACKEND_MODEL_PATH)

    class_info = {
        "architecture": "AgriAI MobileNetV2-CNN (4 Onion Pathology Classes, 224x224)",
        "classes": CLASS_NAMES,
        "display_names": CLASS_DISPLAY_NAMES,
        "class_to_idx": CLASS_TO_IDX,
        "img_size": list(IMG_SIZE),
        "val_accuracy": round(best_val_acc, 2),
        "val_loss": round(best_tracker["best_val_loss"], 4),
        "test_accuracy": test_eval["accuracy_pct"],
        "macro_f1": test_eval["macro_f1_pct"],
        "total_images": len(X_train) + len(X_val) + len(X_test),
        "trained_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    with open(BACKEND_CLASS_INFO_PATH, "w", encoding="utf-8") as f:
        json.dump(class_info, f, indent=2)

    # Rebuild normalized onion_reference_embeddings.npz from loaded backend model's global_avg_pool
    loaded_backend_model = tf.keras.models.load_model(BACKEND_MODEL_PATH, compile=False)
    gap_layer = loaded_backend_model.get_layer("global_avg_pool")
    gap_extractor = tf.keras.Model(inputs=loaded_backend_model.input, outputs=gap_layer.output)

    ref_sample_idx = np.linspace(0, len(X_train) - 1, num=min(500, len(X_train)), dtype=int)
    ref_ds = tf.data.Dataset.from_tensor_slices(X_train[ref_sample_idx]).batch(64).map(
        lambda bx: tf.cast(bx, tf.float32) / 255.0
    )
    ref_embs = gap_extractor.predict(ref_ds, verbose=0).astype(np.float32)
    ref_norms = np.linalg.norm(ref_embs, axis=1, keepdims=True) + 1e-8
    ref_embs_norm = (ref_embs / ref_norms).astype(np.float32)
    np.savez_compressed(BACKEND_REF_EMB_PATH, embeddings=ref_embs_norm)
    print(f"Rebuilt onion reference embeddings: {ref_embs_norm.shape} -> {BACKEND_REF_EMB_PATH}", flush=True)

    # Verify sample predictions per class from unseen test set
    print("\nSample Unseen Test Set Predictions Verification:", flush=True)
    for cname in CLASS_NAMES:
        idx_matches = np.where(y_test_idx == CLASS_TO_IDX[cname])[0]
        if len(idx_matches) == 0:
            continue
        si = int(idx_matches[0])
        sample_tensor = np.expand_dims(X_test[si].astype(np.float32) / 255.0, axis=0)
        preds = np.asarray(loaded_backend_model(sample_tensor, training=False)[0])
        pred_cls = CLASS_NAMES[int(np.argmax(preds))]
        conf = float(np.max(preds)) * 100.0
        print(
            f"  Sample ({test_items[si]['filename']}): True={cname} | "
            f"Pred={pred_cls} ({conf:.2f}%)",
            flush=True,
        )

    print("\nTraining & integration pipeline completed successfully!", flush=True)


if __name__ == "__main__":
    main()
