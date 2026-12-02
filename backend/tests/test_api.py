"""Integration tests for FloraVision Flask API, auth, MySQL persistence, and AI inference."""

import io
import os
import sys
import uuid
from pathlib import Path
from PIL import Image

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))
os.environ.setdefault("KERAS_HOME", str(ROOT_DIR / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(ROOT_DIR / ".mpl_cache"))

import pandas as pd
from backend.app import create_app


def _make_sample_jpeg_bytes() -> bytes:
    splits_test = ROOT_DIR / "AI_Model" / "dataset" / "splits" / "test.csv"
    if splits_test.exists():
        df = pd.read_csv(splits_test)
        sample_path = Path(df.iloc[0]["filepath"])
        if sample_path.exists():
            return sample_path.read_bytes()
    img = Image.new("RGB", (256, 256), color=(34, 165, 112))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.read()


def run_integration_tests():
    app = create_app()
    client = app.test_client()

    # 1. Health endpoint
    health = client.get("/api/health")
    health_json = health.get_json()
    print("GET /api/health ->", health.status_code, health_json)
    if health.status_code != 200:
        print("Database not connected yet; skipping DB-dependent integration checks.")
        return

    # 2. Flowers catalog & search filter
    flowers = client.get("/api/flowers")
    assert flowers.status_code == 200
    flower_list = flowers.get_json()["flowers"]
    assert len(flower_list) == 102, f"Expected 102 species, got {len(flower_list)}"
    assert flower_list[0]["image_url"] is not None
    lotus_search = client.get("/api/flowers?search=Lotus")
    assert lotus_search.status_code == 200 and len(lotus_search.get_json()["flowers"]) >= 1
    print("GET /api/flowers -> 200 (102 species with thumbnails + search verified)")

    # 3. Models endpoint
    models = client.get("/api/models")
    assert models.status_code == 200
    models_json = models.get_json()
    assert models_json["models_trained"] is True
    print("GET /api/models -> 200, best_model:", models_json["best_model"])

    # 4. Auth register, login, and role protection
    test_email = f"test_{uuid.uuid4().hex[:8]}@floravision.ai"
    reg = client.post(
        "/api/register",
        json={"full_name": "Test Researcher", "email": test_email, "password": "Password123!"},
    )
    assert reg.status_code == 201, reg.get_json()
    token = reg.get_json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/me", headers=headers)
    assert me.status_code == 200 and me.get_json()["user"]["email"] == test_email

    # Non-admin user must receive 403 on admin route
    admin_denied = client.get("/api/admin/analytics", headers=headers)
    assert admin_denied.status_code == 403
    print("Auth & RBAC checks -> PASSED")

    # 5. Real AI inference + Grad-CAM + MySQL persistence
    img_bytes = _make_sample_jpeg_bytes()
    pred = client.post(
        "/api/predict",
        headers=headers,
        data={"image": (io.BytesIO(img_bytes), "specimen.jpg"), "model_name": "EfficientNetB0"},
        content_type="multipart/form-data",
    )
    assert pred.status_code == 200, pred.get_json()
    pred_json = pred.get_json()
    assert len(pred_json["top_five"]) == 5
    assert pred_json["gradcam"] is not None
    print(
        f"POST /api/predict -> 200 ({pred_json['predicted_label']}, "
        f"{pred_json['confidence']*100:.2f}%, {pred_json['inference_time_ms']} ms)"
    )

    # 6. History persistence
    hist = client.get("/api/history", headers=headers)
    assert hist.status_code == 200
    hist_json = hist.get_json()
    assert hist_json["stats"]["total_predictions"] >= 1
    print("GET /api/history -> 200, persisted predictions:", hist_json["stats"]["total_predictions"])

    # 7. Admin login & analytics RBAC verification
    admin_pw = os.getenv("DEFAULT_ADMIN_PASSWORD")
    admin_email = os.getenv("DEFAULT_ADMIN_EMAIL")
    if admin_email and admin_pw:
        admin_login = client.post("/api/login", json={"email": admin_email, "password": admin_pw})
        assert admin_login.status_code == 200, admin_login.get_json()
        admin_token = admin_login.get_json()["token"]
        admin_res = client.get(
            "/api/admin/analytics",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert admin_res.status_code == 200, admin_res.get_json()
        analytics = admin_res.get_json()
        assert analytics["trained_models_count"] == 3
        print(
            "GET /api/admin/analytics -> 200, users:",
            analytics["total_users"],
            "predictions:",
            analytics["total_predictions"],
            "trained_models:",
            analytics["trained_models_count"],
        )

    print("ALL FULL-STACK INTEGRATION TESTS PASSED!")


if __name__ == "__main__":
    run_integration_tests()
