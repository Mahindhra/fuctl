import json
import time
from pathlib import Path
from typing import Any
import numpy as np
import tensorflow as tf
from AI_Model.gradcam.gradcam_engine import generate_gradcam_artifacts
from AI_Model.preprocessing.transforms import MODEL_CONFIGS, preprocess_for_model
from backend.config import Config
from backend.models.repositories import FlowerRepository


class ModelUnavailableError(RuntimeError):
    """Raised when the requested trained model weights are not present."""


class AIInferenceService:
    _loaded_models: dict[str, tf.keras.Model] = {}
    _class_mapping: dict[int, int] | None = None

    @classmethod
    def _get_weights_path(cls, model_name: str) -> Path | None:
        candidates = [
            Config.SAVED_MODELS_DIR / f"{model_name}_best.keras",
            Config.SAVED_MODELS_DIR / f"{model_name}.keras",
            Config.SAVED_MODELS_DIR / f"{model_name}_best.h5",
        ]
        for path in candidates:
            if path.exists() and path.is_file():
                return path
        return None

    @classmethod
    def is_model_available(cls, model_name: str) -> bool:
        return model_name in MODEL_CONFIGS and cls._get_weights_path(model_name) is not None

    @classmethod
    def load_model(cls, model_name: str) -> tf.keras.Model:
        if model_name not in MODEL_CONFIGS:
            raise ValueError(f"Unknown model name: {model_name}")

        if model_name in cls._loaded_models:
            return cls._loaded_models[model_name]

        weights_path = cls._get_weights_path(model_name)
        if weights_path is None:
            raise ModelUnavailableError(
                f"Trained weights for {model_name} were not found in AI_Model/saved_models/. "
                f"Train and evaluate the models first before running inference."
            )

        model = tf.keras.models.load_model(weights_path, compile=False)
        cls._loaded_models[model_name] = model
        return model

    @classmethod
    def _load_class_mapping(cls) -> dict[int, int]:
        """Map model output neuron index -> Oxford 102 class_index (0..101)."""
        if cls._class_mapping is not None:
            return cls._class_mapping
        mapping_path = Config.EVALUATION_DIR / "class_indices.json"
        if mapping_path.exists():
            raw = json.loads(mapping_path.read_text(encoding="utf-8"))
            cls._class_mapping = {int(k): int(v) for k, v in raw.items()}
        else:
            cls._class_mapping = {i: i for i in range(102)}
        return cls._class_mapping

    @classmethod
    def predict(
        cls,
        image_path: Path,
        image_url: str,
        model_name: str,
    ) -> dict[str, Any]:
        model = cls.load_model(model_name)
        preprocessed_batch, _ = preprocess_for_model(image_path, model_name)

        t0 = time.perf_counter()
        probs = model(preprocessed_batch, training=False).numpy()[0]
        inference_ms = (time.perf_counter() - t0) * 1000.0

        # Ensure probabilities sum cleanly if logits were exported
        if probs.min() < 0 or abs(float(probs.sum()) - 1.0) > 1e-2:
            probs = tf.nn.softmax(probs).numpy()

        top_indices = np.argsort(probs)[::-1][:5]
        class_map = cls._load_class_mapping()

        top_five: list[dict[str, Any]] = []
        primary_species_row = None

        for rank_idx, out_idx in enumerate(top_indices, start=1):
            oxford_idx = class_map.get(int(out_idx), int(out_idx))
            species_row = FlowerRepository.find_by_class_index(oxford_idx)
            common_name = (
                species_row["common_name"] if species_row else f"Flower Class {oxford_idx + 1}"
            )
            scientific_name = species_row["scientific_name"] if species_row else ""
            if rank_idx == 1:
                primary_species_row = species_row

            top_five.append(
                {
                    "rank": rank_idx,
                    "class_index": oxford_idx,
                    "common_name": common_name,
                    "scientific_name": scientific_name,
                    "confidence": float(probs[out_idx]),
                    "species_id": species_row["id"] if species_row else None,
                }
            )

        top1 = top_five[0]
        stem = image_path.stem
        heatmap_name = f"{stem}_heatmap.png"
        overlay_name = f"{stem}_overlay.png"
        heatmap_path = Config.GRADCAM_DIR / heatmap_name
        overlay_path = Config.GRADCAM_DIR / overlay_name

        # Map back to raw model output index for gradient computation
        primary_out_idx = int(top_indices[0])
        gradcam_meta = generate_gradcam_artifacts(
            model=model,
            preprocessed_batch=preprocessed_batch,
            original_image_path=image_path,
            class_index=primary_out_idx,
            species_name=top1["common_name"],
            heatmap_out_path=heatmap_path,
            overlay_out_path=overlay_path,
            last_conv_hint=MODEL_CONFIGS[model_name]["last_conv_hint"],
        )

        return {
            "model_used": model_name,
            "predicted_label": top1["common_name"],
            "scientific_name": top1["scientific_name"],
            "category": primary_species_row["category"] if primary_species_row else "Botanical",
            "description": (
                primary_species_row["description"]
                if primary_species_row
                else f"Classified as {top1['common_name']} by {model_name}."
            ),
            "species_id": top1["species_id"],
            "confidence": top1["confidence"],
            "inference_time_ms": round(inference_ms, 2),
            "image_url": image_url,
            "top_five": top_five,
            "gradcam": {
                "original_url": image_url,
                "heatmap_url": f"/uploads/gradcam/{heatmap_name}",
                "overlay_url": f"/uploads/gradcam/{overlay_name}",
                "target_layer": gradcam_meta["target_layer"],
                "activation_summary": gradcam_meta["activation_summary"],
                "peak_region": gradcam_meta["peak_region"],
                "high_attention_coverage_pct": gradcam_meta["high_attention_coverage_pct"],
            },
        }
