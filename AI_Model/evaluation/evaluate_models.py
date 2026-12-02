"""Evaluate trained models on the held-out test split, generate charts, and update MySQL."""

import json
import os
import sys
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("KERAS_HOME", str(BASE_DIR / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(BASE_DIR / ".mpl_cache"))
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
import tensorflow as tf

from AI_Model.preprocessing.transforms import MODEL_CONFIGS
from database.oxford102_catalog import OXFORD_102_SPECIES

SPLITS_DIR = BASE_DIR / "AI_Model" / "dataset" / "splits"
SAVED_MODELS_DIR = BASE_DIR / "AI_Model" / "saved_models"
EVAL_DIR = BASE_DIR / "AI_Model" / "evaluation"
REPORTS_DIR = BASE_DIR / "reports"

CLASS_NAMES = [item[1] for item in OXFORD_102_SPECIES]


def _build_test_dataset(csv_path: Path, model_name: str, batch_size: int = 32):
    df = pd.read_csv(csv_path)
    paths = df["filepath"].values
    labels = df["label"].values.astype("int32")
    h, w = MODEL_CONFIGS[model_name]["input_size"]
    preprocess_fn = MODEL_CONFIGS[model_name]["preprocess"]

    def _load(path, label):
        raw = tf.io.read_file(path)
        img = tf.image.decode_jpeg(raw, channels=3)
        img = tf.image.resize(img, [h, w])
        img = preprocess_fn(tf.cast(img, tf.float32))
        return img, label

    ds = tf.data.Dataset.from_tensor_slices((paths, labels))
    ds = ds.map(_load, num_parallel_calls=tf.data.AUTOTUNE)
    return ds.batch(batch_size).prefetch(tf.data.AUTOTUNE), labels


def _plot_curves(model_name: str, history: dict):
    if not history or not history.get("accuracy"):
        return
    plt.style.use("dark_background")
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.5), facecolor="#050807")
    epochs = range(1, len(history["accuracy"]) + 1)

    axes[0].set_facecolor("#0b120f")
    axes[0].plot(epochs, [a * 100 for a in history["accuracy"]], label="Train", color="#34d399", lw=2)
    axes[0].plot(epochs, [a * 100 for a in history.get("val_accuracy", [])], label="Val", color="#e7c873", lw=2)
    axes[0].set_title(f"{model_name} Accuracy (%)", color="#f4f7f5")
    axes[0].set_xlabel("Epoch")
    axes[0].legend()
    axes[0].grid(alpha=0.15)

    axes[1].set_facecolor("#0b120f")
    axes[1].plot(epochs, history["loss"], label="Train", color="#34d399", lw=2)
    axes[1].plot(epochs, history.get("val_loss", []), label="Val", color="#e7c873", lw=2)
    axes[1].set_title(f"{model_name} Loss", color="#f4f7f5")
    axes[1].set_xlabel("Epoch")
    axes[1].legend()
    axes[1].grid(alpha=0.15)

    fig.tight_layout()
    fig.savefig(REPORTS_DIR / f"{model_name}_curves.png", dpi=150, facecolor="#050807")
    plt.close(fig)


def _plot_confusion_matrix(model_name: str, cm: np.ndarray):
    plt.style.use("dark_background")
    fig, ax = plt.subplots(figsize=(10, 8), facecolor="#050807")
    ax.set_facecolor("#0b120f")
    # Visualize top 20 most populated classes in test split for readability
    top_k = min(20, cm.shape[0])
    sub_cm = cm[:top_k, :top_k]
    sub_labels = [c[:14] for c in CLASS_NAMES[:top_k]]
    sns.heatmap(
        sub_cm,
        annot=False,
        cmap="YlGn",
        xticklabels=sub_labels,
        yticklabels=sub_labels,
        ax=ax,
    )
    ax.set_title(f"{model_name} Confusion Matrix (Classes 1–{top_k})", color="#f4f7f5")
    ax.set_xlabel("Predicted Species")
    ax.set_ylabel("True Species")
    plt.xticks(rotation=45, ha="right", fontsize=8)
    plt.yticks(fontsize=8)
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / f"{model_name}_confusion_matrix.png", dpi=160, facecolor="#050807")
    plt.close(fig)


def _plot_comparison(results: list[dict]):
    if not results:
        return
    plt.style.use("dark_background")
    fig, ax = plt.subplots(figsize=(10, 5), facecolor="#050807")
    ax.set_facecolor("#0b120f")

    names = [r["model_name"] for r in results]
    x = np.arange(len(names))
    w = 0.2

    ax.bar(x - 1.5 * w, [r["accuracy"] * 100 for r in results], w, label="Accuracy", color="#34d399")
    ax.bar(x - 0.5 * w, [r["precision_score"] * 100 for r in results], w, label="Precision", color="#e7c873")
    ax.bar(x + 0.5 * w, [r["recall_score"] * 100 for r in results], w, label="Recall", color="#10b981")
    ax.bar(x + 1.5 * w, [r["f1_score"] * 100 for r in results], w, label="F1-Score", color="#f6df9b")

    ax.set_xticks(x)
    ax.set_xticklabels(names)
    ax.set_ylim(0, 118)
    ax.set_ylabel("Score (%)")
    ax.set_title("Transfer Learning Model Benchmark (Oxford 102 Held-Out Test Set)", color="#f4f7f5", pad=12)
    ax.legend(loc="upper center", ncol=4, frameon=True, facecolor="#050807", edgecolor="#34d399")
    ax.grid(axis="y", alpha=0.15)
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "model_comparison.png", dpi=160, facecolor="#050807")
    plt.close(fig)


def evaluate_all(sync_db: bool = True):
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    test_csv = SPLITS_DIR / "test.csv"
    if not test_csv.exists():
        raise FileNotFoundError("test.csv not found. Run prepare_oxford102.py first.")

    results = []
    for model_name, cfg in MODEL_CONFIGS.items():
        weights_path = SAVED_MODELS_DIR / f"{model_name}_best.keras"
        if not weights_path.exists():
            print(f"Skipping {model_name}: weights not found at {weights_path}")
            continue

        print(f"Evaluating {model_name} on held-out test split...")
        model = tf.keras.models.load_model(weights_path, compile=False)
        test_ds, y_true = _build_test_dataset(test_csv, model_name, batch_size=32)

        # Warmup single pass, then measure actual inference latency
        for batch_x, _ in test_ds.take(1):
            _ = model(batch_x, training=False)

        t0 = time.perf_counter()
        probs = model.predict(test_ds, verbose=0)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        per_image_ms = elapsed_ms / max(len(y_true), 1)
        y_pred = np.argmax(probs, axis=1)

        acc = float(accuracy_score(y_true, y_pred))
        prec, rec, f1, _ = precision_recall_fscore_support(
            y_true, y_pred, average="macro", zero_division=0
        )
        cm = confusion_matrix(y_true, y_pred, labels=list(range(len(CLASS_NAMES))))
        report_dict = classification_report(
            y_true,
            y_pred,
            labels=list(range(len(CLASS_NAMES))),
            target_names=CLASS_NAMES,
            output_dict=True,
            zero_division=0,
        )

        hist_file = EVAL_DIR / f"{model_name}_history.json"
        hist_meta = (
            json.loads(hist_file.read_text(encoding="utf-8"))
            if hist_file.exists()
            else {}
        )
        history = hist_meta.get("history", {})

        _plot_curves(model_name, history)
        _plot_confusion_matrix(model_name, cm)

        per_class_sample = []
        for cname in CLASS_NAMES[:25]:
            entry = report_dict.get(cname, {})
            per_class_sample.append(
                {
                    "class_name": cname,
                    "precision": float(entry.get("precision", 0.0)),
                    "recall": float(entry.get("recall", 0.0)),
                    "f1_score": float(entry.get("f1-score", 0.0)),
                    "support": int(entry.get("support", 0)),
                }
            )

        eval_extra = {
            "training_history": history if history else None,
            "confusion_matrix": {
                "labels": CLASS_NAMES[:15],
                "matrix": cm[:15, :15].tolist(),
            },
            "classification_report": {
                "macro_avg": {
                    "precision": float(report_dict["macro avg"]["precision"]),
                    "recall": float(report_dict["macro avg"]["recall"]),
                    "f1_score": float(report_dict["macro avg"]["f1-score"]),
                },
                "weighted_avg": {
                    "precision": float(report_dict["weighted avg"]["precision"]),
                    "recall": float(report_dict["weighted avg"]["recall"]),
                    "f1_score": float(report_dict["weighted avg"]["f1-score"]),
                },
                "per_class_sample": per_class_sample,
            },
            "report_charts": {
                "curves": f"/reports/{model_name}_curves.png",
                "confusion_matrix": f"/reports/{model_name}_confusion_matrix.png",
            },
        }

        results.append(
            {
                "model_name": model_name,
                "architecture": cfg["architecture_desc"],
                "input_size": cfg["input_size_str"],
                "accuracy": round(acc, 6),
                "precision_score": round(float(prec), 6),
                "recall_score": round(float(rec), 6),
                "f1_score": round(float(f1), 6),
                "training_time_sec": float(hist_meta.get("training_time_sec", 0.0)),
                "inference_time_ms": round(per_image_ms, 3),
                "parameters_millions": cfg["params_millions"],
                "epochs_trained": int(hist_meta.get("epochs_trained", 0)),
                "weights_path": f"AI_Model/saved_models/{model_name}_best.keras",
                "status": "trained",
                "is_best_model": False,
                "evaluation_extra": eval_extra,
            }
        )

    if results:
        best = max(results, key=lambda r: (r["f1_score"], r["accuracy"]))
        best["is_best_model"] = True
        _plot_comparison(results)

    (EVAL_DIR / "evaluation_summary.json").write_text(
        json.dumps(results, indent=2), encoding="utf-8"
    )

    if sync_db and results:
        try:
            from backend.models.repositories import ModelRepository

            for res in results:
                ModelRepository.upsert_evaluation(res)
            print("Synced verified evaluation metrics to MySQL model_details table.")
        except Exception as exc:
            print(f"Warning: could not sync to MySQL yet ({exc}). JSON summary was saved.")

    for res in results:
        print(
            f"  {res['model_name']}: Acc={res['accuracy']*100:.2f}%, "
            f"F1={res['f1_score']*100:.2f}%, Inference={res['inference_time_ms']:.2f}ms/img "
            f"{'[BEST]' if res['is_best_model'] else ''}"
        )


if __name__ == "__main__":
    evaluate_all(sync_db=True)
