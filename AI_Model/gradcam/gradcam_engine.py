"""Grad-CAM explainability engine for TensorFlow/Keras flower classifiers."""

from pathlib import Path
from typing import Any
import cv2
import numpy as np
import tensorflow as tf


def _find_last_conv_in_layer_container(container: tf.keras.Model, hint: str | None = None) -> str:
    """Find the last 4D spatial convolutional/activation layer inside a Keras Model."""
    if hint:
        try:
            layer = container.get_layer(hint)
            if len(layer.output.shape) == 4:
                return layer.name
        except ValueError:
            pass

    for layer in reversed(container.layers):
        if isinstance(layer, tf.keras.Model):
            continue
        try:
            if len(layer.output.shape) == 4:
                return layer.name
        except Exception:
            continue
    raise ValueError("Could not locate a 4D convolutional feature layer for Grad-CAM.")


def _compute_spatial_explanation(cam_norm: np.ndarray, species_name: str) -> dict[str, Any]:
    h, w = cam_norm.shape
    high_mask = cam_norm >= 0.5
    coverage_pct = float(np.mean(high_mask) * 100.0)

    # Identify spatial quadrant / central focus of peak activation
    peak_y, peak_x = np.unravel_index(np.argmax(cam_norm), cam_norm.shape)
    rel_y, rel_x = peak_y / max(h - 1, 1), peak_x / max(w - 1, 1)

    if 0.28 <= rel_x <= 0.72 and 0.28 <= rel_y <= 0.72:
        peak_region = "Central Corolla & Stamen Core"
    else:
        v_pos = "Upper" if rel_y < 0.45 else ("Lower" if rel_y > 0.55 else "Mid")
        h_pos = "Left" if rel_x < 0.45 else ("Right" if rel_x > 0.55 else "Center")
        peak_region = f"{v_pos}-{h_pos} Petal Margin"

    summary = (
        f"Grad-CAM localized strongest positive evidence for {species_name} in the "
        f"{peak_region.lower()}, covering {coverage_pct:.1f}% of the normalized specimen frame."
    )
    return {
        "peak_region": peak_region,
        "high_attention_coverage_pct": round(coverage_pct, 2),
        "activation_summary": summary,
    }


def generate_gradcam_artifacts(
    model: tf.keras.Model,
    preprocessed_batch: np.ndarray,
    original_image_path: str | Path,
    class_index: int,
    species_name: str,
    heatmap_out_path: str | Path,
    overlay_out_path: str | Path,
    last_conv_hint: str | None = None,
) -> dict[str, Any]:
    """
    Compute Grad-CAM heatmap for `class_index` and save both heatmap and blended overlay.
    Supports both flat Functional models and models with a nested pretrained backbone.
    """
    nested_backbone: tf.keras.Model | None = None
    backbone_idx: int | None = None

    for idx, layer in enumerate(model.layers):
        if isinstance(layer, tf.keras.Model):
            nested_backbone = layer
            backbone_idx = idx
            break

    input_tensor = tf.cast(preprocessed_batch, tf.float32)

    if nested_backbone is not None and backbone_idx is not None:
        target_layer_name = _find_last_conv_in_layer_container(nested_backbone, last_conv_hint)
        conv_extractor = tf.keras.Model(
            inputs=nested_backbone.inputs,
            outputs=[
                nested_backbone.get_layer(target_layer_name).output,
                nested_backbone.output,
            ],
        )
        head_layers = model.layers[backbone_idx + 1 :]

        with tf.GradientTape() as tape:
            conv_outputs, backbone_out = conv_extractor(input_tensor, training=False)
            tape.watch(conv_outputs)
            x = backbone_out
            for layer in head_layers:
                x = layer(x, training=False)
            class_channel = x[:, class_index]

        grads = tape.gradient(class_channel, conv_outputs)
    else:
        target_layer_name = _find_last_conv_in_layer_container(model, last_conv_hint)
        grad_model = tf.keras.Model(
            inputs=model.inputs,
            outputs=[model.get_layer(target_layer_name).output, model.output],
        )
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(input_tensor, training=False)
            tape.watch(conv_outputs)
            class_channel = predictions[:, class_index]

        grads = tape.gradient(class_channel, conv_outputs)

    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
    conv_map = conv_outputs[0]
    cam = tf.reduce_sum(conv_map * pooled_grads, axis=-1)
    cam = tf.maximum(cam, 0)
    max_val = tf.reduce_max(cam)
    if float(max_val) > 1e-8:
        cam = cam / max_val
    cam_np = cam.numpy().astype(np.float32)

    # Load full-resolution original RGB image via OpenCV (BGR)
    orig_bgr = cv2.imread(str(original_image_path))
    if orig_bgr is None:
        raise ValueError("Unable to read uploaded image for Grad-CAM overlay.")

    h, w = orig_bgr.shape[:2]
    cam_resized = cv2.resize(cam_np, (w, h), interpolation=cv2.INTER_CUBIC)
    cam_resized = np.clip(cam_resized, 0.0, 1.0)

    heatmap_uint8 = np.uint8(255 * cam_resized)
    heatmap_bgr = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
    overlay_bgr = cv2.addWeighted(orig_bgr, 0.56, heatmap_bgr, 0.44, 0)

    Path(heatmap_out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(overlay_out_path).parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(heatmap_out_path), heatmap_bgr)
    cv2.imwrite(str(overlay_out_path), overlay_bgr)

    explanation = _compute_spatial_explanation(cam_resized, species_name)
    explanation["target_layer"] = target_layer_name
    return explanation
