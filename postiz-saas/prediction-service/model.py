"""
Scoring model for SignalPost's Prediction Engine.

Per the blueprint: the *score* itself never comes from an LLM. In production
this is a LightGBM model trained per-account (or per-account-cluster once
there's enough cross-account data) on the engineered features below. This
file ships a transparent baseline z-score version so the service runs
end-to-end without a trained model artifact — swap `score_features` for a
real LightGBM `.predict()` call once you have training data, keeping the
same input/output contract.
"""

from dataclasses import dataclass
from typing import Optional
import math


@dataclass
class Features:
    length: int
    media_type: str  # none | image | video | link
    hashtag_count: int
    mention_count: int
    post_hour: int
    day_of_week: int


@dataclass
class Baseline:
    post_count: int
    avg_engagement: float
    std_dev_engagement: float
    engagement_by_hour: dict  # {"0": avg, ..., "23": avg}
    engagement_by_format: dict  # {"none": avg, "image": avg, ...}


@dataclass
class ScoreResult:
    predicted_percentile: int  # 0-100
    confidence_score: float  # 0-1
    sample_size: int
    predicted_best_hour: Optional[int]
    top_feature: str
    top_feature_direction: str  # "above" | "below"
    top_feature_lift_pct: int


def _percentile_from_zscore(z: float) -> int:
    # Standard normal CDF approximation, converted to a 0-100 percentile.
    cdf = 0.5 * (1 + math.erf(z / math.sqrt(2)))
    return max(1, min(99, round(cdf * 100)))


def score_features(features: Features, baseline: Baseline) -> ScoreResult:
    format_avg = baseline.engagement_by_format.get(features.media_type, baseline.avg_engagement)

    # A simple composite proxy for "expected relative engagement" — the real
    # model replaces this line with a trained LightGBM prediction over the
    # full feature vector, but keeps the same z-score-against-baseline framing
    # so percentiles stay account-relative rather than absolute.
    expected = format_avg
    if 1 <= features.hashtag_count <= 3:
        expected *= 1.08
    if features.mention_count > 0:
        expected *= 1.03
    hour_avg = baseline.engagement_by_hour.get(str(features.post_hour), baseline.avg_engagement)
    expected = (expected + hour_avg) / 2

    std_dev = baseline.std_dev_engagement or 1.0
    z = (expected - baseline.avg_engagement) / std_dev
    percentile = _percentile_from_zscore(z)

    # Confidence grows with sample size, capped — never presented as 100%
    # regardless of history depth, since the model is a proxy, not ground truth.
    confidence = min(0.92, baseline.post_count / 200)

    best_hour = None
    if baseline.engagement_by_hour:
        best_hour = int(max(baseline.engagement_by_hour, key=lambda h: baseline.engagement_by_hour[h]))

    # Identify the single strongest feature driver, for the explanation LLM call.
    format_lift = (format_avg / baseline.avg_engagement - 1) * 100 if baseline.avg_engagement else 0
    top_feature = "media_type"
    top_lift = format_lift
    if 1 <= features.hashtag_count <= 3 and abs(8) > abs(top_lift):
        top_feature, top_lift = "hashtag_count", 8

    return ScoreResult(
        predicted_percentile=percentile,
        confidence_score=round(confidence, 2),
        sample_size=baseline.post_count,
        predicted_best_hour=best_hour,
        top_feature=top_feature,
        top_feature_direction="above" if top_lift >= 0 else "below",
        top_feature_lift_pct=round(abs(top_lift)),
    )
