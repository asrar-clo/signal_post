const PREDICTION_SERVICE_URL = process.env.PREDICTION_SERVICE_URL || "http://localhost:8000";

export type PredictionFeatures = {
  length: number;
  mediaType: "none" | "image" | "video" | "link";
  hashtagCount: number;
  mentionCount: number;
  postHour: number;
  dayOfWeek: number;
};

export type PredictionResult = {
  predictedPercentile: number;
  confidenceScore: number;
  sampleSize: number;
  explanationText: string;
  predictedBestHour: number | null;
};

// Calls the FastAPI scoring service. The scoring model itself never runs
// inside Next.js — see prediction-service/ for the LightGBM model + the
// Haiku call that turns feature importances into the explanation sentence.
export async function scoreDraft(
  channelId: string,
  features: PredictionFeatures
): Promise<PredictionResult> {
  const res = await fetch(`${PREDICTION_SERVICE_URL}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ channel_id: channelId, features }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`prediction-service returned ${res.status}`);
  }

  const data = await res.json();
  return {
    predictedPercentile: data.predicted_percentile,
    confidenceScore: data.confidence_score,
    sampleSize: data.sample_size,
    explanationText: data.explanation_text,
    predictedBestHour: data.predicted_best_hour ?? null,
  };
}

// Cheap feature extraction from raw draft text — this runs on every
// debounced keystroke before the network call, so it stays purely local.
export function extractFeatures(content: string, mediaType: PredictionFeatures["mediaType"]): PredictionFeatures {
  const now = new Date();
  return {
    length: content.length,
    mediaType,
    hashtagCount: (content.match(/#\w+/g) || []).length,
    mentionCount: (content.match(/@\w+/g) || []).length,
    postHour: now.getHours(),
    dayOfWeek: now.getDay(),
  };
}
