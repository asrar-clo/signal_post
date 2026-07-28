import os
from fastapi import FastAPI
from pydantic import BaseModel

from model import Features, Baseline, score_features

app = FastAPI(title="SignalPost Prediction Service")

FEATURE_NAMES = {
    "media_type": "the media type on this post",
    "hashtag_count": "using 1-3 hashtags",
}


class ScoreRequest(BaseModel):
    channel_id: str
    features: dict


# In production, this hits Postgres for the account's real AccountBaseline row.
# Stubbed here so the service runs standalone; replace with a DB call.
def get_baseline(channel_id: str) -> Baseline:
    return Baseline(
        post_count=42,
        avg_engagement=120.0,
        std_dev_engagement=35.0,
        engagement_by_hour={"9": 140.0, "13": 110.0, "19": 160.0},
        engagement_by_format={"none": 100.0, "image": 135.0, "video": 150.0, "link": 90.0},
    )


def generate_explanation(result, features: Features) -> str:
    """
    The LLM's only job is turning the model's top feature contribution into
    one plain-language sentence — it never sees or decides the score itself.
    Falls back to a templated sentence if no API key / no network is available,
    so the service degrades gracefully rather than failing the whole prediction.
    """
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    label = FEATURE_NAMES.get(result.top_feature, result.top_feature)
    direction = "outperformed" if result.top_feature_direction == "above" else "underperformed"
    template = (
        f"Posts with {label} have {direction} this account's average by "
        f"{result.top_feature_lift_pct}% over the last {result.sample_size} posts."
    )

    if not api_key:
        return template

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)
        msg = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=60,
            messages=[
                {
                    "role": "user",
                    "content": (
                        "Rewrite this as one short, plain-language sentence for a "
                        f"social media creator, keep the numbers exact: {template}"
                    ),
                }
            ],
        )
        text = "".join(b.text for b in msg.content if getattr(b, "type", "") == "text")
        return text.strip() or template
    except Exception:
        return template


@app.post("/score")
def score(req: ScoreRequest):
    features = Features(
        length=req.features.get("length", 0),
        media_type=req.features.get("mediaType", "none"),
        hashtag_count=req.features.get("hashtagCount", 0),
        mention_count=req.features.get("mentionCount", 0),
        post_hour=req.features.get("postHour", 12),
        day_of_week=req.features.get("dayOfWeek", 0),
    )
    baseline = get_baseline(req.channel_id)
    result = score_features(features, baseline)
    explanation = generate_explanation(result, features)

    return {
        "predicted_percentile": result.predicted_percentile,
        "confidence_score": result.confidence_score,
        "sample_size": result.sample_size,
        "explanation_text": explanation,
        "predicted_best_hour": result.predicted_best_hour,
    }


@app.get("/health")
def health():
    return {"status": "ok"}
