"use client";

import { PredictionResult } from "@/lib/prediction-client";

function PulseLine({ confidence }: { confidence: number }) {
  // Amplitude of the waveform scales with confidence — a low-confidence
  // prediction visibly looks flatter/noisier, a high-confidence one reads
  // as a clean, tall signal. This is the product's one signature visual.
  const amp = 4 + confidence * 16;
  const points = Array.from({ length: 9 }, (_, i) => {
    const x = i * 30;
    const jitter = (1 - confidence) * (Math.sin(i * 3.1) * 6);
    const y = 24 - Math.sin(i * 0.9) * amp + jitter;
    return `${x},${y}`;
  });
  const d = `M${points.join(" L")}`;

  return (
    <svg viewBox="0 0 240 48" className="w-full h-12 pulse-line">
      <path d={d} fill="none" stroke="#F5A623" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function PredictionPanel({
  loading,
  result,
  warmingUp,
  warmupCount,
  warmupTarget = 30,
}: {
  loading: boolean;
  result: PredictionResult | null;
  warmingUp?: boolean;
  warmupCount?: number;
  warmupTarget?: number;
}) {
  if (warmingUp) {
    const count = warmupCount ?? 0;
    const pct = Math.min(100, Math.round((count / warmupTarget) * 100));
    return (
      <div className="border border-line rounded-lg p-4 bg-panel">
        <div className="text-sm text-dim mb-2">Prediction engine warming up</div>
        <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
          <div className="h-full bg-signal" style={{ width: `${pct}%` }} />
        </div>
        <div className="text-xs text-dim mt-2 font-mono">
          {count}/{warmupTarget} posts needed for reliable predictions
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="border border-line rounded-lg p-4 bg-panel animate-pulse">
        <div className="h-4 w-32 bg-line rounded mb-3" />
        <div className="h-12 w-full bg-line rounded" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="border border-line rounded-lg p-4 bg-panel text-dim text-sm">
        Start typing to see a prediction.
      </div>
    );
  }

  const topPct = 100 - result.predictedPercentile;

  return (
    <div className="border border-line rounded-lg p-4 bg-panel space-y-3">
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-2xl font-tabular font-mono text-signal">Top {topPct}%</div>
          <div className="text-xs text-dim">of this account's posts</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-dim">confidence</div>
          <div className="text-sm font-mono text-ink">{Math.round(result.confidenceScore * 100)}%</div>
        </div>
      </div>

      <PulseLine confidence={result.confidenceScore} />

      <p className="text-sm text-ink/90">{result.explanationText}</p>

      <div className="flex items-center justify-between text-xs text-dim font-mono">
        <span>based on {result.sampleSize} similar posts</span>
        {result.predictedBestHour !== null && (
          <span>best hour: {result.predictedBestHour}:00</span>
        )}
      </div>
    </div>
  );
}
