"""Architecture-specific image preprocessing and model metadata."""

from pathlib import Path
import numpy as np
from PIL import Image
import tensorflow as tf

MODEL_CONFIGS = {
    "InceptionV3": {
        "input_size": (299, 299),
        "input_size_str": "299x299",
        "preprocess": tf.keras.applications.inception_v3.preprocess_input,
        "last_conv_hint": "mixed10",
        "architecture_desc": "InceptionV3 (ImageNet + Fine-Tuned Head)",
        "params_millions": 22.0,
    },
    "MobileNetV2": {
        "input_size": (224, 224),
        "input_size_str": "224x224",
        "preprocess": tf.keras.applications.mobilenet_v2.preprocess_input,
        "last_conv_hint": "out_relu",
        "architecture_desc": "MobileNetV2 (Inverted Residuals + Fine-Tuned Head)",
        "params_millions": 2.4,
    },
    "EfficientNetB0": {
        "input_size": (224, 224),
        "input_size_str": "224x224",
        "preprocess": tf.keras.applications.efficientnet.preprocess_input,
        "last_conv_hint": "top_activation",
        "architecture_desc": "EfficientNetB0 (Compound Scaling + Fine-Tuned Head)",
        "params_millions": 4.2,
    },
}


def load_rgb_image(image_path: str | Path, target_size: tuple[int, int]) -> np.ndarray:
    """Load an image file as RGB float32 numpy array resized to target_size (H, W)."""
    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        # PIL resize takes (width, height)
        resized = rgb.resize((target_size[1], target_size[0]), Image.Resampling.BILINEAR)
        arr = np.asarray(resized, dtype=np.float32)
    return arr


def preprocess_for_model(image_path: str | Path, model_name: str) -> tuple[np.ndarray, np.ndarray]:
    """Return (batched_preprocessed_tensor, original_uint8_resized_array)."""
    if model_name not in MODEL_CONFIGS:
        raise ValueError(f"Unsupported model architecture: {model_name}")

    cfg = MODEL_CONFIGS[model_name]
    raw_arr = load_rgb_image(image_path, cfg["input_size"])
    original_uint8 = np.clip(raw_arr, 0, 255).astype(np.uint8)
    batched = np.expand_dims(raw_arr.copy(), axis=0)
    preprocessed = cfg["preprocess"](batched)
    return preprocessed, original_uint8
