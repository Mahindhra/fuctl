"""Train and fine-tune InceptionV3, MobileNetV2, and EfficientNetB0 on Oxford 102 Flowers."""

import argparse
import json
import os
import sys
import time
from pathlib import Path
import certifi

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("KERAS_HOME", str(BASE_DIR / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(BASE_DIR / ".mpl_cache"))
os.environ.setdefault("SSL_CERT_FILE", certifi.where())

import pandas as pd
import tensorflow as tf

from AI_Model.preprocessing.transforms import MODEL_CONFIGS

SPLITS_DIR = BASE_DIR / "AI_Model" / "dataset" / "splits"
SAVED_MODELS_DIR = BASE_DIR / "AI_Model" / "saved_models"
EVAL_DIR = BASE_DIR / "AI_Model" / "evaluation"
NUM_CLASSES = 102


def build_tf_dataset(
    csv_path: Path,
    model_name: str,
    batch_size: int,
    training: bool,
) -> tf.data.Dataset:
    df = pd.read_csv(csv_path)
    paths = df["filepath"].values
    labels = df["label"].values.astype("int32")

    target_h, target_w = MODEL_CONFIGS[model_name]["input_size"]
    preprocess_fn = MODEL_CONFIGS[model_name]["preprocess"]

    aug_layer = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal"),
            tf.keras.layers.RandomRotation(0.12),
            tf.keras.layers.RandomZoom(0.12),
            tf.keras.layers.RandomContrast(0.1),
        ],
        name="data_augmentation",
    )

    def _load(path, label):
        raw = tf.io.read_file(path)
        img = tf.image.decode_jpeg(raw, channels=3)
        img = tf.image.resize(img, [target_h, target_w])
        img = tf.cast(img, tf.float32)
        return img, label

    ds = tf.data.Dataset.from_tensor_slices((paths, labels))
    if training:
        ds = ds.shuffle(buffer_size=min(len(df), 2048), reshuffle_each_iteration=True)
    ds = ds.map(_load, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(batch_size)

    if training:
        ds = ds.map(
            lambda x, y: (preprocess_fn(aug_layer(x, training=True)), y),
            num_parallel_calls=tf.data.AUTOTUNE,
        )
    else:
        ds = ds.map(
            lambda x, y: (preprocess_fn(x), y),
            num_parallel_calls=tf.data.AUTOTUNE,
        )
    return ds.prefetch(tf.data.AUTOTUNE)


def build_transfer_model(model_name: str) -> tuple[tf.keras.Model, tf.keras.Model]:
    h, w = MODEL_CONFIGS[model_name]["input_size"]
    input_shape = (h, w, 3)

    if model_name == "InceptionV3":
        base = tf.keras.applications.InceptionV3(
            include_top=False, weights="imagenet", input_shape=input_shape
        )
    elif model_name == "MobileNetV2":
        base = tf.keras.applications.MobileNetV2(
            include_top=False, weights="imagenet", input_shape=input_shape
        )
    elif model_name == "EfficientNetB0":
        base = tf.keras.applications.EfficientNetB0(
            include_top=False, weights="imagenet", input_shape=input_shape
        )
    else:
        raise ValueError(f"Unsupported architecture: {model_name}")

    base.trainable = False

    inputs = tf.keras.Input(shape=input_shape, name="image_input")
    x = base(inputs, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D(name="global_avg_pool")(x)
    x = tf.keras.layers.BatchNormalization(name="head_bn")(x)
    x = tf.keras.layers.Dropout(0.35, name="head_dropout_1")(x)
    x = tf.keras.layers.Dense(256, activation="relu", name="head_dense")(x)
    x = tf.keras.layers.Dropout(0.25, name="head_dropout_2")(x)
    outputs = tf.keras.layers.Dense(NUM_CLASSES, activation="softmax", name="predictions")(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name=f"FloraVision_{model_name}")
    return model, base


def train_single_model(
    model_name: str,
    epochs_head: int,
    epochs_finetune: int,
    batch_size: int,
):
    print(f"\n{'=' * 64}\nTraining {model_name} on Oxford 102 Flowers\n{'=' * 64}")
    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    EVAL_DIR.mkdir(parents=True, exist_ok=True)

    train_ds = build_tf_dataset(SPLITS_DIR / "train.csv", model_name, batch_size, training=True)
    val_ds = build_tf_dataset(SPLITS_DIR / "val.csv", model_name, batch_size, training=False)

    model, base = build_transfer_model(model_name)
    ckpt_path = SAVED_MODELS_DIR / f"{model_name}_best.keras"

    callbacks_head = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_accuracy", patience=4, restore_best_weights=True, verbose=1
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss", factor=0.4, patience=2, min_lr=1e-6, verbose=1
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(ckpt_path),
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
    ]

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    t_start = time.perf_counter()
    hist_head = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs_head,
        callbacks=callbacks_head,
    )

    combined_history = {
        k: [float(v) for v in vals] for k, vals in hist_head.history.items()
    }

    if epochs_finetune > 0:
        # Unfreeze top 25% of backbone layers while keeping BatchNorm frozen
        base.trainable = True
        fine_tune_at = int(len(base.layers) * 0.75)
        for layer in base.layers[:fine_tune_at]:
            layer.trainable = False
        for layer in base.layers[fine_tune_at:]:
            if isinstance(layer, tf.keras.layers.BatchNormalization):
                layer.trainable = False

        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
            loss="sparse_categorical_crossentropy",
            metrics=["accuracy"],
        )

        callbacks_ft = [
            tf.keras.callbacks.EarlyStopping(
                monitor="val_accuracy", patience=4, restore_best_weights=True, verbose=1
            ),
            tf.keras.callbacks.ReduceLROnPlateau(
                monitor="val_loss", factor=0.3, patience=2, min_lr=1e-6, verbose=1
            ),
            tf.keras.callbacks.ModelCheckpoint(
                filepath=str(ckpt_path),
                monitor="val_accuracy",
                save_best_only=True,
                verbose=1,
            ),
        ]

        hist_ft = model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=epochs_finetune,
            callbacks=callbacks_ft,
        )
        for k, vals in hist_ft.history.items():
            combined_history.setdefault(k, []).extend(float(v) for v in vals)

    total_training_sec = time.perf_counter() - t_start

    meta = {
        "model_name": model_name,
        "training_time_sec": round(total_training_sec, 2),
        "epochs_trained": len(combined_history.get("accuracy", [])),
        "weights_path": f"AI_Model/saved_models/{model_name}_best.keras",
        "history": combined_history,
    }
    (EVAL_DIR / f"{model_name}_history.json").write_text(
        json.dumps(meta, indent=2), encoding="utf-8"
    )
    print(f"Finished {model_name} in {total_training_sec:.1f}s -> saved {ckpt_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train flower classification models")
    parser.add_argument(
        "--models",
        nargs="+",
        default=["MobileNetV2", "EfficientNetB0", "InceptionV3"],
        choices=["InceptionV3", "MobileNetV2", "EfficientNetB0"],
    )
    parser.add_argument("--epochs-head", type=int, default=6)
    parser.add_argument("--epochs-finetune", type=int, default=4)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()

    for m_name in args.models:
        train_single_model(
            model_name=m_name,
            epochs_head=args.epochs_head,
            epochs_finetune=args.epochs_finetune,
            batch_size=args.batch_size,
        )
