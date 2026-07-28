"use client";

import { useEffect, useMemo, useState } from "react";
import PredictionPanel from "@/components/PredictionPanel";
import { PredictionResult } from "@/lib/prediction-client";

// A single-channel MVP per the blueprint's "smallest MVP" scope.
// Multi-channel compose is a Build-First item, not v1.
const MOCK_CHANNEL_ID = "demo-channel";

export default function ComposePage() {
  const [content, setContent] = useState("");
  const [mediaType, setMediaType] = useState<"none" | "image" | "video" | "link">("none");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [warmingUp, setWarmingUp] = useState(false);
  const [warmupCount, setWarmupCount] = useState(0);

  const debounced = useDebouncedValue(content, 500);

  useEffect(() => {
    if (!debounced.trim()) {
      setResult(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch("/api/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId: MOCK_CHANNEL_ID, content: debounced, mediaType }),
    })
      .then(async (res) => {
        if (cancelled) return;
        const data = await res.json();
        if (data.warmingUp) {
          setWarmingUp(true);
          setWarmupCount(data.sampleSize ?? 0);
          setResult(null);
        } else {
          setWarmingUp(false);
          setResult(data);
        }
      })
      .catch(() => {
        if (!cancelled) setResult(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, mediaType]);

  return (
    <div className="max-w-5xl mx-auto px-8 py-10 grid grid-cols-[1fr_320px] gap-8">
      <div>
        <h1 className="text-lg font-medium mb-4">Compose</h1>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What do you want to post?"
          rows={10}
          className="w-full bg-panel border border-line rounded-lg p-4 text-ink placeholder:text-dim focus:outline-none focus:ring-1 focus:ring-signal resize-none"
        />
        <div className="flex items-center gap-3 mt-3">
          <label className="text-xs text-dim">Media</label>
          <select
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as any)}
            className="bg-panel border border-line rounded px-2 py-1 text-sm"
          >
            <option value="none">None</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="link">Link</option>
          </select>
          <div className="flex-1" />
          <button className="px-4 py-2 rounded bg-line text-ink text-sm hover:bg-line/70">
            Save draft
          </button>
          <button className="px-4 py-2 rounded bg-signal text-canvas text-sm font-medium hover:opacity-90">
            Publish
          </button>
        </div>
      </div>

      <div>
        <PredictionPanel
          loading={loading}
          result={result}
          warmingUp={warmingUp}
          warmupCount={warmupCount}
        />
      </div>
    </div>
  );
}

function useDebouncedValue(value: string, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return useMemo(() => debounced, [debounced]);
}
