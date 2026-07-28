# SignalPost

Social scheduling tool with a relative-performance Prediction Engine —
scores every draft against the connected account's own posting history,
never an absolute "virality" number.

Scope of this build: the "smallest MVP" from the blueprint — one channel,
inline compose prediction (percentile + explanation + confidence), manual
publish, and a predicted-vs-actual accuracy view. Multi-channel, draft
comparison, best-time suggestions beyond the baseline, team/approval flows,
and billing are intentionally deferred — see the blueprint's Build First /
Wait Until Later lists.

## Structure

```
app/                    Next.js 14 (App Router) — frontend + API routes
  compose/              Draft editor + live Prediction Panel
  channels/              Connect/list accounts
  analytics/             Predicted-vs-actual accuracy view
  api/
    posts/               Create/list posts
    channels/            Create/list channels
    predictions/          Score a draft (calls the prediction-service)
    outcomes/             Reconciliation endpoint (post-publish job hits this)
components/
  Sidebar.tsx
  PredictionPanel.tsx     The core differentiator UI
lib/
  prisma.ts
  prediction-client.ts    Feature extraction + call to prediction-service
prisma/schema.prisma      Full schema incl. AccountBaseline, PredictionFeature,
                            FeedbackEvent (the training-signal tables)
prediction-service/       FastAPI microservice — isolated ML surface
  model.py                Baseline z-score scorer (swap for trained LightGBM)
  main.py                 /score endpoint + Haiku explanation generation
```

## Running locally

Requires Node 18+, Python 3.11+, and a Postgres instance.

```bash
# 1. Frontend/API
cp .env.example .env        # fill in DATABASE_URL
npm install
npm run db:push             # creates tables from prisma/schema.prisma
npm run dev                 # http://localhost:3000

# 2. Prediction service (separate terminal)
cd prediction-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Nothing here has been installed or run in this environment (no network
access in the sandbox this was built in) — the above is what you'll run
locally to bring it up.

## What's intentionally stubbed

- **OAuth**: the Connect buttons on `/channels` are UI-only. Wire them to
  each platform's real OAuth flow, with the callback hitting
  `POST /api/channels` to create the row and kick off a 90-day backfill job.
- **Baseline computation**: `AccountBaseline` rows need a nightly job that
  aggregates a channel's post history into `engagementByHour` /
  `engagementByFormat`. `prediction-service/main.py`'s `get_baseline()` is a
  stub — replace with a real DB read.
- **Scoring model**: `model.py` uses a transparent baseline z-score instead
  of a trained LightGBM model, so the service runs without a training
  pipeline. Same input/output contract either way.
- **Outcome reconciliation**: needs a scheduled job that pulls real
  engagement metrics per platform's analytics API and POSTs to
  `/api/outcomes`.

## Design notes

Dark "signal" palette (`tailwind.config.js`) — one amber accent used only
for the prediction score and its confidence "pulse line," so the one thing
this product does differently is also the one thing that visually pops.
Everything else stays quiet on purpose.
