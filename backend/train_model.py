import os
import json
import time
import random
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models, callbacks
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight

print("=" * 70)
print("  AgriAI High-Performance Onion Disease Training Pipeline (Fast CNN)")
print("=" * 70)

np.random.seed(42)
tf.random.set_seed(42)
random.seed(42)

BASE_DIR = r"d:\spidermann\SmartAI\dataset\onion datasets"

CATEGORY_MAPPING = {
    "Alternaria_D": "early_blight",
    "Botrytis Leaf Blight": "botrytis_blight",
    "Bulb Rot": "bulb_rot",
    "Bulb_blight-D": "bulb_rot",
    "Caterpillar-P": "caterpillar_pest",
    "Downy mildew": "downy_mildew",
    "Fusarium-D": "fusarium_rot",
    "Healthy leaves": "healthy",
    "Iris yellow virus_augment": "iris_yellow_virus",
    "Purple blotch": "purple_blotch",
    "Rust": "rust",
    "stemphylium Leaf Blight": "stemphylium_blight",
    "Virosis-D": "virosis",
    "Xanthomonas Leaf Blight": "xanthomonas_blight",
    "onion1": "anthracnose"
}

CLASS_NAMES = sorted(list(set(CATEGORY_MAPPING.values())))
CLASS_TO_IDX = {name: idx for idx, name in enumerate(CLASS_NAMES)}

valid_exts = ('.jpg', '.jpeg', '.png', '.bmp')
file_paths = []
labels = []

for folder, class_name in CATEGORY_MAPPING.items():
    folder_path = os.path.join(BASE_DIR, folder)
    if not os.path.exists(folder_path):
        continue
    for f in os.listdir(folder_path):
        if f.lower().endswith(valid_exts):
            file_paths.append(os.path.join(folder_path, f))
            labels.append(CLASS_TO_IDX[class_name])

total_images = len(file_paths)
print(f"Total Images: {total_images} across {len(CLASS_NAMES)} classes.")

# 80/20 train/val split
train_files, val_files, train_labels, val_labels = train_test_split(
    file_paths, labels, test_size=0.20, random_state=42, stratify=labels
)

# Compute class weights
class_weights_arr = compute_class_weight(
    class_weight='balanced',
    classes=np.arange(len(CLASS_NAMES)),
    y=np.array(train_labels)
)
class_weights_dict = {i: float(np.clip(w, 0.25, 6.0)) for i, w in enumerate(class_weights_arr)}

IMG_SIZE = (96, 96)
BATCH_SIZE = 128

def process_path(file_path, label):
    img = tf.io.read_file(file_path)
    img = tf.io.decode_image(img, channels=3, expand_animations=False)
    img = tf.image.resize(img, IMG_SIZE)
    img.set_shape([IMG_SIZE[0], IMG_SIZE[1], 3])
    img = tf.cast(img, tf.float32) / 255.0
    return img, label

def create_dataset(paths, lbls, is_training=True):
    ds = tf.data.Dataset.from_tensor_slices((paths, lbls))
    if is_training:
        ds = ds.shuffle(buffer_size=4096, seed=42)
    ds = ds.map(process_path, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(BATCH_SIZE)
    ds = ds.prefetch(buffer_size=tf.data.AUTOTUNE)
    return ds

train_ds = create_dataset(train_files, train_labels, is_training=True)
val_ds = create_dataset(val_files, val_labels, is_training=False)

# Efficient Mobile-Inspired Depthwise Separable CNN
inputs = layers.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), name="input_image")
x = layers.RandomFlip("horizontal_and_vertical")(inputs)
x = layers.RandomRotation(0.10)(x)
x = layers.RandomZoom(0.08)(x)

# Initial feature stem
x = layers.Conv2D(32, (3, 3), strides=2, padding='same', use_bias=False)(x)
x = layers.BatchNormalization()(x)
x = layers.ReLU()(x)

# Block 1
x = layers.SeparableConv2D(64, (3, 3), padding='same', use_bias=False)(x)
x = layers.BatchNormalization()(x)
x = layers.ReLU()(x)
x = layers.MaxPooling2D((2, 2))(x)
x = layers.Dropout(0.15)(x)

# Block 2
x = layers.SeparableConv2D(128, (3, 3), padding='same', use_bias=False)(x)
x = layers.BatchNormalization()(x)
x = layers.ReLU()(x)
x = layers.MaxPooling2D((2, 2))(x)
x = layers.Dropout(0.2)(x)

# Block 3
x = layers.SeparableConv2D(256, (3, 3), padding='same', use_bias=False)(x)
x = layers.BatchNormalization()(x)
x = layers.ReLU()(x)
x = layers.MaxPooling2D((2, 2))(x)
x = layers.Dropout(0.25)(x)

# Dense head
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dense(128, activation='relu')(x)
x = layers.BatchNormalization()(x)
x = layers.Dropout(0.3)(x)
outputs = layers.Dense(len(CLASS_NAMES), activation='softmax', name='disease_predictions')(x)

model = models.Model(inputs=inputs, outputs=outputs, name="AgriAI_Fast_Onion_CNN")
model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='sparse_categorical_crossentropy',
    metrics=['accuracy']
)

print(f"Total Parameters: {model.count_params():,}")

MODELS_DIR = r"D:\spidermann\SmartAI\backend\models"
os.makedirs(MODELS_DIR, exist_ok=True)
MODEL_PATH = os.path.join(MODELS_DIR, "onion_disease_model.keras")

early_stop = callbacks.EarlyStopping(
    monitor='val_accuracy', patience=3, restore_best_weights=True, verbose=1
)
checkpoint = callbacks.ModelCheckpoint(
    MODEL_PATH, monitor='val_accuracy', save_best_only=True, verbose=1
)
reduce_lr = callbacks.ReduceLROnPlateau(
    monitor='val_loss', factor=0.5, patience=2, verbose=1, min_lr=1e-5
)

print("\nStarting Training (5 Epochs)...")
t0 = time.time()
history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=5,
    class_weight=class_weights_dict,
    callbacks=[early_stop, checkpoint, reduce_lr]
)
duration = time.time() - t0
print(f"\nTraining completed in {duration:.1f}s ({duration/60:.2f} mins)!")

val_loss, val_acc = model.evaluate(val_ds, verbose=0)
print(f"Final Validation Accuracy: {val_acc * 100:.2f}%")
print(f"Final Validation Loss:     {val_loss:.4f}")

class_info = {
    "architecture": "AgriAI Depthwise Separable CNN (Fast Mobile-Inspired Architecture)",
    "classes": CLASS_NAMES,
    "class_to_idx": CLASS_TO_IDX,
    "img_size": list(IMG_SIZE),
    "val_accuracy": round(val_acc * 100, 2),
    "val_loss": round(val_loss, 4),
    "total_images": total_images,
    "trained_at": time.strftime("%Y-%m-%d %H:%M:%S")
}

with open(os.path.join(MODELS_DIR, "class_indices.json"), "w") as f:
    json.dump(class_info, f, indent=2)

print("\nSaved artifacts to backend/models successfully!")
