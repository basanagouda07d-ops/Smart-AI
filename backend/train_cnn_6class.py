import os
import re
import csv
import json
import time
import random
import hashlib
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
    classification_report,
    confusion_matrix,
)

# ==============================================================================
# 1. REPRODUCIBILITY & CONFIGURATION
# ==============================================================================
SEED = 42
random.seed(SEED)
np.random.seed(SEED)
tf.random.set_seed(SEED)

DATASET_DIR = r"d:\spidermann\SmartAI\dataset\onion datasets"
MODELS_DIR = r"d:\spidermann\SmartAI\backend\models"
os.makedirs(MODELS_DIR, exist_ok=True)

CATEGORY_FOLDERS = {
    "early_blight": "Alternaria_D",
    "healthy": "Healthy leaves",
    "iris_yellow_virus": "Iris yellow virus_augment",
    "purple_blotch": "Purple blotch",
    "stemphylium_blight": "stemphylium Leaf Blight",
    "virosis": "Virosis-D",
}
CLASS_NAMES = sorted(CATEGORY_FOLDERS.keys())
CLASS_TO_IDX = {name: i for i, name in enumerate(CLASS_NAMES)}
NUM_CLASSES = len(CLASS_NAMES)

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
MAX_EPOCHS = 100
PHASE1_MAX_EPOCHS = 90
PHASE2_MAX_EPOCHS = 6  # CPU budget cap for end-to-end 224x224 fine-tuning (~15 min total runtime)
AUG_FEATURE_PASSES = 3  # 3 augmented forward passes through frozen MobileNetV2 (~3.5 min)
INITIAL_LR = 0.001
FINETUNE_LR = 5e-5
EARLY_STOP_PATIENCE = 10

BEST_MODEL_PATH = os.path.join(MODELS_DIR, "best_onion_cnn_6class.keras")
BACKEND_MODEL_PATH = os.path.join(MODELS_DIR, "onion_disease_model.keras")
FINAL_MODEL_PATH = os.path.join(MODELS_DIR, "final_onion_cnn_6class.keras")
HISTORY_CSV_PATH = os.path.join(MODELS_DIR, "training_history_6class.csv")
HISTORY_JSON_PATH = os.path.join(MODELS_DIR, "training_history_6class.json")
SPLIT_MANIFEST_PATH = os.path.join(MODELS_DIR, "dataset_split_manifest_6class.json")
GRAPHS_PATH = os.path.join(MODELS_DIR, "training_accuracy_loss_6class.png")
CM_PATH = os.path.join(MODELS_DIR, "confusion_matrix_6class.png")
EVAL_JSON_PATH = os.path.join(MODELS_DIR, "evaluation_report_6class.json")
EVAL_MD_PATH = os.path.join(MODELS_DIR, "evaluation_report_6class.md")
CLASS_INFO_PATH = os.path.join(MODELS_DIR, "class_indices.json")


def extract_source_group(filename: str) -> str:
    """Group augmented/copied filenames back to their original source image stem to prevent data leakage."""
    stem = os.path.splitext(filename)[0]
    if ".rf." in stem:
        stem = stem.split(".rf.")[0]
    stem = re.sub(r"(\s*-\s*Copie)+$", "", stem, flags=re.IGNORECASE)
    stem = re.sub(r"-[A-Za-z0-9]{6}$", "", stem)
    stem = re.sub(r"_aug_\d+$", "", stem, flags=re.IGNORECASE)
    return stem.strip()


# ==============================================================================
# 2. DATASET AUDIT, DEDUPLICATION & LEAKAGE-FREE GROUPED SPLIT (70 / 15 / 15)
# ==============================================================================
print("=" * 80, flush=True)
print("STAGE 1 & 2: DATASET AUDIT, MD5 DEDUPLICATION & ZERO-LEAKAGE GROUPED SPLIT", flush=True)
print("=" * 80, flush=True)

valid_exts = (".jpg", ".jpeg", ".png", ".bmp", ".webp")
md5_seen = {}
records = []
raw_counts = Counter()
dup_counts = Counter()
corrupt_counts = Counter()

for cls_name in CLASS_NAMES:
    folder_name = CATEGORY_FOLDERS[cls_name]
    folder_path = os.path.join(DATASET_DIR, folder_name)
    if not os.path.isdir(folder_path):
        raise FileNotFoundError(f"Missing class folder: {folder_path}")

    for fn in sorted(os.listdir(folder_path)):
        if not fn.lower().endswith(valid_exts):
            continue
        raw_counts[cls_name] += 1
        full_path = os.path.join(folder_path, fn)
        try:
            with open(full_path, "rb") as fp:
                file_hash = hashlib.md5(fp.read()).hexdigest()
            with Image.open(full_path) as im:
                im.verify()
        except Exception:
            corrupt_counts[cls_name] += 1
            continue

        if file_hash in md5_seen:
            dup_counts[cls_name] += 1
            continue
        md5_seen[file_hash] = full_path

        grp = f"{cls_name}::{extract_source_group(fn)}"
        records.append({
            "path": full_path,
            "class_name": cls_name,
            "label": CLASS_TO_IDX[cls_name],
            "group_key": grp,
        })

group_to_items = defaultdict(list)
group_to_label = {}
for rec in records:
    gk = rec["group_key"]
    group_to_items[gk].append(rec)
    group_to_label[gk] = rec["label"]

unique_groups = sorted(group_to_items.keys())
group_labels = np.array([group_to_label[g] for g in unique_groups])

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

def expand_groups(g_list):
    items = []
    for g in g_list:
        items.extend(group_to_items[g])
    random.shuffle(items)
    return items

train_items = expand_groups(train_groups)
val_items = expand_groups(val_groups)
test_items = expand_groups(test_groups)

print(f"{'Class':20s} | {'Raw':5s} | {'Dups':5s} | {'Train':5s} | {'Val':5s} | {'Test':5s}", flush=True)
print("-" * 62, flush=True)
split_summary = {}
for cls_name in CLASS_NAMES:
    tr_c = sum(1 for x in train_items if x["class_name"] == cls_name)
    va_c = sum(1 for x in val_items if x["class_name"] == cls_name)
    te_c = sum(1 for x in test_items if x["class_name"] == cls_name)
    split_summary[cls_name] = {
        "raw_files": raw_counts[cls_name],
        "exact_md5_duplicates_removed": dup_counts[cls_name],
        "corrupt_removed": corrupt_counts[cls_name],
        "train_images": tr_c,
        "val_images": va_c,
        "test_images": te_c,
    }
    print(f"{cls_name:20s} | {raw_counts[cls_name]:5d} | {dup_counts[cls_name]:5d} | {tr_c:5d} | {va_c:5d} | {te_c:5d}", flush=True)

print(f"Total unique images -> Train: {len(train_items)}, Val: {len(val_items)}, Independent Test: {len(test_items)}", flush=True)

with open(SPLIT_MANIFEST_PATH, "w") as f:
    json.dump({
        "classes": CLASS_NAMES,
        "class_to_idx": CLASS_TO_IDX,
        "summary": split_summary,
        "counts": {"train": len(train_items), "val": len(val_items), "test": len(test_items)},
        "test_files": [x["path"] for x in test_items],
    }, f, indent=2)


# ==============================================================================
# 3. IN-MEMORY 224x224 PRELOADING & CLASS WEIGHTS
# ==============================================================================
print("\nPre-decoding 224x224 RGB tensors into memory...", flush=True)
t_load = time.time()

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

X_train, y_train_idx, Y_train = load_split_arrays(train_items)
X_val, y_val_idx, Y_val = load_split_arrays(val_items)
X_test, y_test_idx, Y_test = load_split_arrays(test_items)
print(f"Preloaded {len(X_train)+len(X_val)+len(X_test)} images in {time.time() - t_load:.1f}s.", flush=True)

raw_cw = compute_class_weight(
    class_weight="balanced",
    classes=np.arange(NUM_CLASSES),
    y=y_train_idx,
)
class_weight_dict = {i: float(np.clip(w, 0.35, 4.5)) for i, w in enumerate(raw_cw)}
print("Training class weights:", {CLASS_NAMES[i]: round(v, 3) for i, v in class_weight_dict.items()}, flush=True)

data_augmentation = tf.keras.Sequential([
    layers.RandomFlip("horizontal_and_vertical"),
    layers.RandomRotation(0.12),
    layers.RandomZoom(0.10),
    layers.RandomTranslation(0.06, 0.06),
    layers.RandomContrast(0.10),
], name="train_augmentation")


# ==============================================================================
# 4. BUILD END-TO-END 224x224 CNN + FEATURE EXTRACTOR FOR FAST PHASE 1 CONVERGENCE
# ==============================================================================
base_cnn = tf.keras.applications.MobileNetV2(
    weights="imagenet",
    include_top=False,
    input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3),
)
base_cnn.trainable = False

# Backbone feature pipeline (accepts [0, 1] float32 -> GAP 1280-d embeddings)
feat_in = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), dtype="float32")
feat_x = layers.Rescaling(scale=2.0, offset=-1.0)(feat_in)
feat_x = base_cnn(feat_x, training=False)
feat_out = layers.GlobalAveragePooling2D()(feat_x)
backbone_gap = models.Model(feat_in, feat_out, name="mobilenetv2_gap")

# Classification head (identical layers will be attached to full end-to-end model)
head_in = layers.Input(shape=(1280,), name="gap_features")
hx = layers.BatchNormalization(name="head_bn1")(head_in)
hx = layers.Dropout(0.35, name="head_dropout1")(hx)
hx = layers.Dense(256, activation="relu", kernel_regularizer=tf.keras.regularizers.l2(1e-4), name="head_dense")(hx)
hx = layers.BatchNormalization(name="head_bn2")(hx)
hx = layers.Dropout(0.35, name="head_dropout2")(hx)
head_out = layers.Dense(NUM_CLASSES, activation="softmax", name="disease_predictions")(hx)
head_model = models.Model(head_in, head_out, name="cnn_head")

# Assemble unified end-to-end 224x224 CNN sharing exact backbone + head
full_in = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), dtype="float32", name="input_image")
full_x = layers.Rescaling(scale=2.0, offset=-1.0, name="norm_to_mobilenet")(full_in)
full_x = base_cnn(full_x, training=False)
full_x = layers.GlobalAveragePooling2D(name="global_avg_pool")(full_x)
full_out = head_model(full_x)
full_model = models.Model(full_in, full_out, name="AgriAI_Onion_6Class_CNN")


# ==============================================================================
# 5. PRE-EXTRACT AUGMENTED TRAINING PASSES & CLEAN VALIDATION FEATURES FOR PHASE 1
# ==============================================================================
print("\n" + "=" * 80, flush=True)
print(f"STAGE 3: EXTRACTING {AUG_FEATURE_PASSES} AUGMENTED VIEWS THROUGH FROZEN CNN BACKBONE", flush=True)
print("=" * 80, flush=True)

t_ext = time.time()
val_norm_ds = tf.data.Dataset.from_tensor_slices(X_val).batch(64).map(
    lambda bx: tf.cast(bx, tf.float32) / 255.0, num_parallel_calls=tf.data.AUTOTUNE
).prefetch(tf.data.AUTOTUNE)
F_val = backbone_gap.predict(val_norm_ds, verbose=0)

aug_feats_list = []
aug_labels_list = []
for p in range(AUG_FEATURE_PASSES):
    tp = time.time()
    if p == 0:
        # Pass 0: clean un-augmented training views
        ds_pass = tf.data.Dataset.from_tensor_slices(X_train).batch(64).map(
            lambda bx: tf.cast(bx, tf.float32) / 255.0, num_parallel_calls=tf.data.AUTOTUNE
        ).prefetch(tf.data.AUTOTUNE)
    else:
        ds_pass = tf.data.Dataset.from_tensor_slices(X_train).batch(64).map(
            lambda bx: tf.clip_by_value(data_augmentation(tf.cast(bx, tf.float32), training=True) / 255.0, 0.0, 1.0),
            num_parallel_calls=tf.data.AUTOTUNE,
        ).prefetch(tf.data.AUTOTUNE)
    f_pass = backbone_gap.predict(ds_pass, verbose=0)
    aug_feats_list.append(f_pass)
    aug_labels_list.append(Y_train)
    print(f"  Backbone pass {p+1}/{AUG_FEATURE_PASSES} extracted ({f_pass.shape}) in {time.time()-tp:.1f}s", flush=True)

F_train = np.vstack(aug_feats_list)
Y_train_aug = np.vstack(aug_labels_list)
perm = np.random.permutation(len(F_train))
F_train = F_train[perm]
Y_train_aug = Y_train_aug[perm]
print(f"Feature extraction completed in {time.time() - t_ext:.1f}s. Augmented train pool: {F_train.shape}", flush=True)


# ==============================================================================
# 6. EPOCH MONITORING & PHASE 1 FAST CNN HEAD CONVERGENCE (UP TO 90 EPOCHS)
# ==============================================================================
epoch_records = []
csv_file = open(HISTORY_CSV_PATH, "w", newline="")
csv_writer = csv.writer(csv_file)
csv_writer.writerow(["epoch", "phase", "train_accuracy", "val_accuracy", "train_loss", "val_loss", "learning_rate", "duration_sec"])
csv_file.flush()

best_val_acc_tracker = {"best": -1.0}

class EpochMonitorCallback(callbacks.Callback):
    def __init__(self, phase_name: str, epoch_offset: int = 0, sync_full_model: bool = False):
        super().__init__()
        self.phase_name = phase_name
        self.epoch_offset = epoch_offset
        self.sync_full_model = sync_full_model
        self.t0 = None

    def on_epoch_begin(self, epoch, logs=None):
        self.t0 = time.time()

    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        dt = round(time.time() - self.t0, 2)
        global_ep = self.epoch_offset + epoch + 1
        lr_obj = self.model.optimizer.learning_rate
        lr_val = float(lr_obj.numpy() if hasattr(lr_obj, "numpy") else lr_obj)
        rec = {
            "epoch": global_ep,
            "phase": self.phase_name,
            "train_accuracy": round(float(logs.get("accuracy", 0.0)), 6),
            "val_accuracy": round(float(logs.get("val_accuracy", 0.0)), 6),
            "train_loss": round(float(logs.get("loss", 0.0)), 6),
            "val_loss": round(float(logs.get("val_loss", 0.0)), 6),
            "learning_rate": lr_val,
            "duration_sec": dt,
        }
        epoch_records.append(rec)
        csv_writer.writerow([
            rec["epoch"], rec["phase"], rec["train_accuracy"], rec["val_accuracy"],
            rec["train_loss"], rec["val_loss"], rec["learning_rate"], rec["duration_sec"],
        ])
        csv_file.flush()

        saved_msg = ""
        if rec["val_accuracy"] > best_val_acc_tracker["best"]:
            best_val_acc_tracker["best"] = rec["val_accuracy"]
            target = full_model if self.sync_full_model else self.model
            target.save(BEST_MODEL_PATH)
            target.save(BACKEND_MODEL_PATH)
            saved_msg = f"  --> NEW BEST ({rec['val_accuracy']*100:.2f}%)"

        print(
            f"[Epoch {global_ep:3d} | {self.phase_name:14s}] "
            f"train_acc={rec['train_accuracy']*100:6.2f}% | val_acc={rec['val_accuracy']*100:6.2f}% | "
            f"train_loss={rec['train_loss']:.4f} | val_loss={rec['val_loss']:.4f} | "
            f"lr={lr_val:.2e} | {dt:5.2f}s{saved_msg}",
            flush=True,
        )


print("\n" + "=" * 80, flush=True)
print("STAGE 4: PHASE 1 - CNN CLASSIFICATION HEAD TRAINING (Adam LR=0.001, Patience=10)", flush=True)
print("=" * 80, flush=True)

head_model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=INITIAL_LR),
    loss=tf.keras.losses.CategoricalCrossentropy(),
    metrics=["accuracy"],
)

p1_callbacks = [
    EpochMonitorCallback("Phase1_Head", epoch_offset=0, sync_full_model=True),
    callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=3, min_lr=1e-5, verbose=0),
    callbacks.EarlyStopping(monitor="val_accuracy", patience=EARLY_STOP_PATIENCE, mode="max", restore_best_weights=True, verbose=1),
]

head_model.fit(
    F_train, Y_train_aug,
    validation_data=(F_val, Y_val),
    batch_size=BATCH_SIZE,
    epochs=PHASE1_MAX_EPOCHS,
    class_weight=class_weight_dict,
    callbacks=p1_callbacks,
    verbose=0,
)

epochs_done_p1 = len(epoch_records)


# ==============================================================================
# 7. PHASE 2 - END-TO-END 224x224 CNN FINE-TUNING (TOP 30 LAYERS)
# ==============================================================================
print("\n" + "=" * 80, flush=True)
print(f"STAGE 5: PHASE 2 - END-TO-END 224x224 CNN FINE-TUNING (Up to {PHASE2_MAX_EPOCHS} epochs, LR={FINETUNE_LR})", flush=True)
print("=" * 80, flush=True)

# Load best Phase 1 full model directly so weights match cleanly
best_p1_full = tf.keras.models.load_model(BEST_MODEL_PATH)
full_model.set_weights(best_p1_full.get_weights())

base_cnn.trainable = True
for layer in base_cnn.layers[:-30]:
    layer.trainable = False
for layer in base_cnn.layers[-30:]:
    if isinstance(layer, layers.BatchNormalization):
        layer.trainable = False
    else:
        layer.trainable = True

full_model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=FINETUNE_LR),
    loss=tf.keras.losses.CategoricalCrossentropy(),
    metrics=["accuracy"],
)

train_ds_live = tf.data.Dataset.from_tensor_slices((X_train, Y_train))
train_ds_live = train_ds_live.shuffle(buffer_size=len(X_train), seed=SEED, reshuffle_each_iteration=True).batch(BATCH_SIZE).map(
    lambda bx, by: (tf.clip_by_value(data_augmentation(tf.cast(bx, tf.float32), training=True) / 255.0, 0.0, 1.0), by),
    num_parallel_calls=tf.data.AUTOTUNE,
).prefetch(tf.data.AUTOTUNE)

val_ds_live = tf.data.Dataset.from_tensor_slices((X_val, Y_val)).batch(BATCH_SIZE).map(
    lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by),
    num_parallel_calls=tf.data.AUTOTUNE,
).prefetch(tf.data.AUTOTUNE)

test_ds_live = tf.data.Dataset.from_tensor_slices((X_test, Y_test)).batch(BATCH_SIZE).map(
    lambda bx, by: (tf.cast(bx, tf.float32) / 255.0, by),
    num_parallel_calls=tf.data.AUTOTUNE,
).prefetch(tf.data.AUTOTUNE)

p2_epochs = min(PHASE2_MAX_EPOCHS, MAX_EPOCHS - epochs_done_p1)
if p2_epochs > 0:
    p2_callbacks = [
        EpochMonitorCallback("Phase2_FineTune", epoch_offset=epochs_done_p1, sync_full_model=False),
        callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6, verbose=0),
        callbacks.EarlyStopping(monitor="val_accuracy", patience=4, mode="max", restore_best_weights=False, verbose=1),
    ]
    full_model.fit(
        train_ds_live,
        validation_data=val_ds_live,
        epochs=p2_epochs,
        class_weight=class_weight_dict,
        callbacks=p2_callbacks,
        verbose=0,
    )

full_model.save(FINAL_MODEL_PATH)
csv_file.close()

with open(HISTORY_JSON_PATH, "w") as f:
    json.dump(epoch_records, f, indent=2)


# ==============================================================================
# 8. GENERATE TRAINING GRAPHS
# ==============================================================================
ep_nums = [r["epoch"] for r in epoch_records]
tr_acc = [r["train_accuracy"] * 100 for r in epoch_records]
va_acc = [r["val_accuracy"] * 100 for r in epoch_records]
tr_loss = [r["train_loss"] for r in epoch_records]
va_loss = [r["val_loss"] for r in epoch_records]
best_idx = int(np.argmax(va_acc))
best_ep = ep_nums[best_idx]

fig, axes = plt.subplots(1, 2, figsize=(14, 5.5), dpi=150)

axes[0].plot(ep_nums, tr_acc, label="Training Accuracy (%)", color="#10b981", linewidth=2)
axes[0].plot(ep_nums, va_acc, label="Validation Accuracy (%)", color="#3b82f6", linewidth=2)
axes[0].axvline(best_ep, color="#f59e0b", linestyle="--", linewidth=1.4, label=f"Best Epoch ({best_ep}: {va_acc[best_idx]:.2f}%)")
if epochs_done_p1 < len(ep_nums):
    axes[0].axvline(epochs_done_p1 + 0.5, color="#94a3b8", linestyle=":", linewidth=1.3, label="Fine-Tuning Start")
axes[0].set_title("Training vs Validation Accuracy", fontsize=12, fontweight="bold")
axes[0].set_xlabel("Epoch")
axes[0].set_ylabel("Accuracy (%)")
axes[0].grid(True, alpha=0.25)
axes[0].legend(loc="lower right", fontsize=9)

axes[1].plot(ep_nums, tr_loss, label="Training Loss", color="#ef4444", linewidth=2)
axes[1].plot(ep_nums, va_loss, label="Validation Loss", color="#8b5cf6", linewidth=2)
axes[1].axvline(best_ep, color="#f59e0b", linestyle="--", linewidth=1.4, label=f"Best Epoch ({best_ep})")
if epochs_done_p1 < len(ep_nums):
    axes[1].axvline(epochs_done_p1 + 0.5, color="#94a3b8", linestyle=":", linewidth=1.3, label="Fine-Tuning Start")
axes[1].set_title("Training vs Validation Loss", fontsize=12, fontweight="bold")
axes[1].set_xlabel("Epoch")
axes[1].set_ylabel("Categorical Crossentropy Loss")
axes[1].grid(True, alpha=0.25)
axes[1].legend(loc="upper right", fontsize=9)

plt.tight_layout()
plt.savefig(GRAPHS_PATH)
plt.close(fig)


# ==============================================================================
# 9. INDEPENDENT TEST EVALUATION USING BEST CHECKPOINT MODEL
# ==============================================================================
print("\n" + "=" * 80, flush=True)
print("STAGE 6: INDEPENDENT TEST EVALUATION (BEST MODEL)", flush=True)
print("=" * 80, flush=True)

best_model = tf.keras.models.load_model(BEST_MODEL_PATH)
best_model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=FINETUNE_LR),
    loss=tf.keras.losses.CategoricalCrossentropy(),
    metrics=["accuracy"],
)
val_loss_best, val_acc_best = best_model.evaluate(val_ds_live, verbose=0)
test_loss, test_acc = best_model.evaluate(test_ds_live, verbose=0)

test_probs = best_model.predict(test_ds_live, verbose=0)
y_pred = np.argmax(test_probs, axis=1)

prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(y_test_idx, y_pred, average="macro", zero_division=0)
prec_weighted, rec_weighted, f1_weighted, _ = precision_recall_fscore_support(y_test_idx, y_pred, average="weighted", zero_division=0)
cm = confusion_matrix(y_test_idx, y_pred)
cls_report_text = classification_report(y_test_idx, y_pred, target_names=CLASS_NAMES, digits=4, zero_division=0)
cls_report_dict = classification_report(y_test_idx, y_pred, target_names=CLASS_NAMES, output_dict=True, zero_division=0)

per_class_acc = {}
for i, cname in enumerate(CLASS_NAMES):
    row_sum = cm[i].sum()
    per_class_acc[cname] = round(float(cm[i, i] / row_sum) * 100.0, 2) if row_sum > 0 else 0.0

fig_cm, ax_cm = plt.subplots(figsize=(9, 7.5), dpi=150)
cm_norm = cm.astype(np.float32) / np.maximum(cm.sum(axis=1, keepdims=True), 1)
im_cm = ax_cm.imshow(cm_norm, interpolation="nearest", cmap="Greens", vmin=0.0, vmax=1.0)
plt.colorbar(im_cm, ax=ax_cm, fraction=0.046, pad=0.04, label="Recall / Row Proportion")
ax_cm.set(
    xticks=np.arange(NUM_CLASSES),
    yticks=np.arange(NUM_CLASSES),
    xticklabels=CLASS_NAMES,
    yticklabels=CLASS_NAMES,
    xlabel="Predicted Label",
    ylabel="True Label",
    title=f"Independent Test Confusion Matrix (Overall Test Accuracy: {test_acc*100:.2f}%)",
)
plt.setp(ax_cm.get_xticklabels(), rotation=30, ha="right")

for i in range(NUM_CLASSES):
    for j in range(NUM_CLASSES):
        color = "white" if cm_norm[i, j] > 0.55 else "black"
        ax_cm.text(j, i, f"{cm[i, j]}\n({cm_norm[i, j]*100:.1f}%)", ha="center", va="center", color=color, fontsize=8.5)

plt.tight_layout()
plt.savefig(CM_PATH)
plt.close(fig_cm)

eval_payload = {
    "best_epoch": best_ep,
    "total_epochs_trained": len(epoch_records),
    "best_val_accuracy_pct": round(float(val_acc_best) * 100.0, 2),
    "best_val_loss": round(float(val_loss_best), 4),
    "test_accuracy_pct": round(float(test_acc) * 100.0, 2),
    "test_loss": round(float(test_loss), 4),
    "macro_precision_pct": round(float(prec_macro) * 100.0, 2),
    "macro_recall_pct": round(float(rec_macro) * 100.0, 2),
    "macro_f1_pct": round(float(f1_macro) * 100.0, 2),
    "weighted_precision_pct": round(float(prec_weighted) * 100.0, 2),
    "weighted_recall_pct": round(float(rec_weighted) * 100.0, 2),
    "weighted_f1_pct": round(float(f1_weighted) * 100.0, 2),
    "per_class_accuracy_pct": per_class_acc,
    "confusion_matrix": cm.tolist(),
    "classification_report": cls_report_dict,
}

with open(EVAL_JSON_PATH, "w") as f:
    json.dump(eval_payload, f, indent=2)

with open(EVAL_MD_PATH, "w") as f:
    f.write("# Onion Disease 6-Class CNN Evaluation Report\n\n")
    f.write(f"- **Best Epoch:** {best_ep} / {len(epoch_records)}\n")
    f.write(f"- **Best Validation Accuracy:** {eval_payload['best_val_accuracy_pct']}%\n")
    f.write(f"- **Independent Test Accuracy:** {eval_payload['test_accuracy_pct']}%\n")
    f.write(f"- **Macro Precision / Recall / F1:** {eval_payload['macro_precision_pct']}% / {eval_payload['macro_recall_pct']}% / {eval_payload['macro_f1_pct']}%\n")
    f.write(f"- **Weighted Precision / Recall / F1:** {eval_payload['weighted_precision_pct']}% / {eval_payload['weighted_recall_pct']}% / {eval_payload['weighted_f1_pct']}%\n\n")
    f.write("## Per-Class Accuracy\n")
    for k, v in per_class_acc.items():
        f.write(f"- `{k}`: {v}%\n")
    f.write("\n## Classification Report\n```\n" + cls_report_text + "\n```\n")

class_info = {
    "architecture": "AgriAI MobileNetV2-CNN (6 Onion Pathology Classes, 224x224)",
    "classes": CLASS_NAMES,
    "class_to_idx": CLASS_TO_IDX,
    "img_size": list(IMG_SIZE),
    "val_accuracy": eval_payload["best_val_accuracy_pct"],
    "val_loss": eval_payload["best_val_loss"],
    "test_accuracy": eval_payload["test_accuracy_pct"],
    "total_images": len(X_train) + len(X_val) + len(X_test),
    "trained_at": time.strftime("%Y-%m-%d %H:%M:%S"),
}
with open(CLASS_INFO_PATH, "w") as f:
    json.dump(class_info, f, indent=2)

print(f"\nBest Val Accuracy:  {eval_payload['best_val_accuracy_pct']}% (Epoch {best_ep})", flush=True)
print(f"Independent Test Acc: {eval_payload['test_accuracy_pct']}%", flush=True)
print(f"Macro F1: {eval_payload['macro_f1_pct']}% | Weighted F1: {eval_payload['weighted_f1_pct']}%", flush=True)
print("\nPer-Class Accuracy (%):", per_class_acc, flush=True)
print("\nClassification Report:\n" + cls_report_text, flush=True)
print("All artifacts saved cleanly to:", MODELS_DIR, flush=True)
