import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractFeatures } from "@/lib/prediction-client";

export async function GET() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    include: { prediction: true, outcome: true, channel: true },
  });
  return NextResponse.json(posts);
}

// MVP is manual publish only — no scheduling automation/webhook layer yet
// (that's a Build-First item once the core loop is validated).
export async function POST(req: NextRequest) {
  const { channelId, content, mediaType, scheduledFor, publishNow } = await req.json();

  const post = await prisma.post.create({
    data: {
      channelId,
      content,
      status: publishNow ? "PUBLISHED" : scheduledFor ? "SCHEDULED" : "DRAFT",
      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      publishedAt: publishNow ? new Date() : null,
    },
  });

  const features = extractFeatures(content, mediaType ?? "none");
  await prisma.predictionFeature.create({
    data: {
      postId: post.id,
      length: features.length,
      mediaType: features.mediaType,
      hashtagCount: features.hashtagCount,
      mentionCount: features.mentionCount,
      postHour: features.postHour,
      dayOfWeek: features.dayOfWeek,
    },
  });

  return NextResponse.json(post, { status: 201 });
}
