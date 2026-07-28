import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractFeatures, scoreDraft } from "@/lib/prediction-client";

const WARMUP_TARGET = 30;

export async function POST(req: NextRequest) {
  const { channelId, content, mediaType } = await req.json();

  if (!content || !content.trim()) {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }

  const baseline = await prisma.accountBaseline
    .findUnique({ where: { channelId } })
    .catch(() => null);

  const postCount = baseline?.postCount ?? 0;

  if (postCount < WARMUP_TARGET) {
    return NextResponse.json({ warmingUp: true, sampleSize: postCount });
  }

  const features = extractFeatures(content, mediaType);

  try {
    const result = await scoreDraft(channelId, features);
    return NextResponse.json(result);
  } catch (err) {
    // prediction-service unreachable — never fabricate a score, surface the
    // failure so the UI can fall back to its empty state instead of a fake number.
    return NextResponse.json(
      { error: "prediction service unavailable" },
      { status: 502 }
    );
  }
}
