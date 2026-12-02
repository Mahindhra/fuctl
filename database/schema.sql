CREATE DATABASE IF NOT EXISTS flower_ai_recognition
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE flower_ai_recognition;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS flower_species (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_index INT NOT NULL UNIQUE,
  common_name VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(180) NOT NULL,
  family VARCHAR(120) NOT NULL,
  category VARCHAR(100) NOT NULL,
  origin_region VARCHAR(160) NOT NULL,
  bloom_season VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  botanical_notes TEXT NOT NULL,
  image_url VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_species_category (category),
  INDEX idx_species_common (common_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS model_details (
  id INT AUTO_INCREMENT PRIMARY KEY,
  model_name VARCHAR(80) NOT NULL UNIQUE,
  architecture VARCHAR(120) NOT NULL,
  input_size VARCHAR(32) NOT NULL,
  accuracy DOUBLE NULL,
  precision_score DOUBLE NULL,
  recall_score DOUBLE NULL,
  f1_score DOUBLE NULL,
  training_time_sec DOUBLE NULL,
  inference_time_ms DOUBLE NULL,
  parameters_millions DOUBLE NULL,
  epochs_trained INT NULL,
  dataset_name VARCHAR(120) NOT NULL DEFAULT 'Oxford 102 Flowers',
  num_classes INT NOT NULL DEFAULT 102,
  is_best_model BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('trained', 'unavailable') NOT NULL DEFAULT 'unavailable',
  weights_path VARCHAR(255) NOT NULL,
  evaluation_json LONGTEXT NULL,
  evaluated_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS predictions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  species_id INT NULL,
  model_name VARCHAR(80) NOT NULL,
  predicted_species VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(180) NOT NULL DEFAULT '',
  confidence DOUBLE NOT NULL,
  inference_time_ms DOUBLE NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  heatmap_path VARCHAR(255) NULL,
  overlay_path VARCHAR(255) NULL,
  gradcam_summary TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_predictions_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_predictions_species
    FOREIGN KEY (species_id) REFERENCES flower_species(id) ON DELETE SET NULL,
  INDEX idx_predictions_user (user_id),
  INDEX idx_predictions_created (created_at),
  INDEX idx_predictions_model (model_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS prediction_details (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  prediction_id BIGINT NOT NULL,
  species_id INT NULL,
  rank_order INT NOT NULL,
  class_index INT NOT NULL,
  species_name VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(180) NOT NULL DEFAULT '',
  confidence DOUBLE NOT NULL,
  CONSTRAINT fk_details_prediction
    FOREIGN KEY (prediction_id) REFERENCES predictions(id) ON DELETE CASCADE,
  CONSTRAINT fk_details_species
    FOREIGN KEY (species_id) REFERENCES flower_species(id) ON DELETE SET NULL,
  INDEX idx_details_prediction (prediction_id)
) ENGINE=InnoDB;
