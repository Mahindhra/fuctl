# FloraVision AI — Technical Architecture, Database, & Evaluation Guide

## 1. Deep Learning & Transfer Learning Methodology

FloraVision AI addresses fine-grained botanical species recognition across **102 classes** from the **Oxford 102 Flowers** dataset (`8,189` images).

### Anti-Leakage Partitioning
- `AI_Model/dataset/prepare_oxford102.py` validates every image file using PIL `verify()` and `convert('RGB')`.
- A deterministic stratified split (`random_state=42`) partitions images into:
  - **Training set (70%)**: used for weight optimization with real-time augmentation (`RandomFlip`, `RandomRotation`, `RandomZoom`, `RandomContrast`).
  - **Validation set (15%)**: used strictly for `EarlyStopping`, `ReduceLROnPlateau`, and `ModelCheckpoint`.
  - **Held-out Test set (15%)**: untouched during training and used solely by `AI_Model/evaluation/evaluate_models.py`.

### Architectures Compared
| Architecture | Input Size | Key Mechanism |
|---|---|---|
| **InceptionV3** | `299 × 299 × 3` | Multi-scale factorized convolutions (`mixed10` final spatial map) |
| **MobileNetV2** | `224 × 224 × 3` | Inverted residual bottlenecks & depthwise separable convolutions (`out_relu`) |
| **EfficientNetB0** | `224 × 224 × 3` | Compound width/depth/resolution scaling (`top_activation`) |

### Two-Stage Training Schedule
1. **Stage 1 (Feature Extraction)**: Backbone weights frozen (`ImageNet`), training the custom classification head (`GlobalAveragePooling2D -> BatchNormalization -> Dropout(0.35) -> Dense(256, relu) -> Dropout(0.25) -> Dense(102, softmax)`).
2. **Stage 2 (Fine-Tuning)**: Top 25% of backbone layers unfrozen (with `BatchNormalization` kept frozen for stability) at learning rate `1e-4`.

---

## 2. Explainable AI (Grad-CAM)

`AI_Model/gradcam/gradcam_engine.py` uses `tf.GradientTape` to compute gradients of the predicted class logit with respect to the final 4D convolutional feature map, performs global average pooling over spatial axes to obtain channel importance weights, applies ReLU, upsamples to the original image dimensions, and writes:
- Normalized Jet colormap heatmap (`*_heatmap.png`)
- Blended anatomical overlay (`*_overlay.png`)
- Spatial quadrant peak location and high-attention coverage percentage

---

## 3. MySQL Relational Schema (`flower_ai_recognition`)

- `users`: researcher & administrator accounts (`pbkdf2:sha256` password hashes, role enum `'user' | 'admin'`)
- `flower_species`: 102 Oxford flower taxonomy entries (`class_index`, `common_name`, `scientific_name`, `family`, `category`, `origin_region`, `bloom_season`, `description`, `botanical_notes`)
- `predictions`: inference audit log linked to `users` and `flower_species`, storing confidence, latency, image paths, and Grad-CAM URLs
- `prediction_details`: top-5 softmax candidates per prediction (`FK -> predictions` with `ON DELETE CASCADE`)
- `model_details`: real evaluation telemetry (`accuracy`, `precision_score`, `recall_score`, `f1_score`, `training_time_sec`, `inference_time_ms`, confusion matrices, training curves, classification reports)

---

## 4. API Endpoints

- `GET /api/health` — Backend & MySQL health status
- `POST /api/register` — Register new researcher account (`user` role)
- `POST /api/login` — Authenticate and receive HS256 JWT token
- `GET /api/me` — Current authenticated user profile
- `POST /api/predict` — Multipart image classification + Grad-CAM + MySQL logging
- `GET /api/history` — Authenticated user's predictions & personal analytics
- `GET /api/flowers` & `GET /api/flowers/<id>` — Searchable botanical encyclopedia
- `GET /api/models` — Trained model metrics, curves, confusion matrices, and availability status
- `GET /api/admin/analytics` & `PATCH /api/admin/users/<id>/role` — Admin-only analytics & RBAC management
