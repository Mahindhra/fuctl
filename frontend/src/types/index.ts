export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface FlowerSpecies {
  id: number;
  class_index: number;
  common_name: string;
  scientific_name: string;
  family: string;
  category: string;
  origin_region: string;
  bloom_season: string;
  description: string;
  botanical_notes: string;
  image_url: string | null;
}

export interface TopPredictionItem {
  rank: number;
  class_index: number;
  common_name: string;
  scientific_name: string;
  confidence: number;
  species_id: number | null;
}

export interface GradCamOutput {
  original_url: string;
  heatmap_url: string;
  overlay_url: string;
  target_layer: string;
  activation_summary: string;
  peak_region: string;
  high_attention_coverage_pct: number;
}

export interface PredictionResult {
  prediction_id: number;
  model_used: string;
  predicted_label: string;
  scientific_name: string;
  category: string;
  confidence: number;
  description: string;
  inference_time_ms: number;
  image_url: string;
  top_five: TopPredictionItem[];
  gradcam: GradCamOutput | null;
  created_at: string;
}

export interface PredictionHistoryItem {
  id: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  model_name: string;
  predicted_species: string;
  scientific_name: string;
  confidence: number;
  inference_time_ms: number;
  image_url: string;
  heatmap_url: string | null;
  overlay_url: string | null;
  created_at: string;
  top_five?: TopPredictionItem[];
}

export interface ClassificationReportSummary {
  macro_avg: { precision: number; recall: number; f1_score: number };
  weighted_avg: { precision: number; recall: number; f1_score: number };
  per_class_sample: Array<{
    class_name: string;
    precision: number;
    recall: number;
    f1_score: number;
    support: number;
  }>;
}

export interface ModelDetail {
  id: number;
  model_name: string;
  architecture: string;
  input_size: string;
  accuracy: number | null;
  precision_score: number | null;
  recall_score: number | null;
  f1_score: number | null;
  training_time_sec: number | null;
  inference_time_ms: number | null;
  parameters_millions: number | null;
  epochs_trained: number | null;
  dataset_name: string;
  num_classes: number;
  is_best_model: boolean;
  status: 'trained' | 'unavailable';
  weights_path: string;
  training_history: {
    accuracy: number[];
    val_accuracy: number[];
    loss: number[];
    val_loss: number[];
  } | null;
  confusion_matrix: {
    labels: string[];
    matrix: number[][];
  } | null;
  classification_report: ClassificationReportSummary | null;
  report_charts: {
    accuracy_curve?: string;
    loss_curve?: string;
    confusion_matrix?: string;
  } | null;
  evaluated_at: string | null;
}

export interface UserDashboardStats {
  total_predictions: number;
  average_confidence: number;
  top_species: string | null;
  distinct_species_count: number;
  species_distribution: Array<{ name: string; count: number }>;
  monthly_activity: Array<{ month: string; predictions: number }>;
  recent_predictions: PredictionHistoryItem[];
}

export interface AdminAnalytics {
  total_users: number;
  total_predictions: number;
  trained_models_count: number;
  average_confidence: number;
  model_usage: Array<{ model_name: string; count: number }>;
  top_recognized_flowers: Array<{ name: string; count: number }>;
  monthly_predictions: Array<{ month: string; count: number }>;
  recent_activity: PredictionHistoryItem[];
  users: User[];
}
