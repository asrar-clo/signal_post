import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Called by the outcome-reconciliation job, not by the browser. It pulls
// actual engagement metrics from the platform's analytics API, computes the
// account-relative percentile the same way the scoring model does, and
// writes the comparison that powers the /analytics predicted-vs-actual view.
export async function POST(req: NextRequest) {
  const { postId, actualMetrics, actualPercentile } = await req.json();

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    return NextResponse.json({ error: "post not found" }, { status: 404 });
  }

  const outcome = await prisma.postOutcome.upsert({
    where: { postId },
    update: { actualMetrics, actualPercentile, pulledAt: new Date() },
    create: { postId, actualMetrics, actualPercentile },
  });

  return NextResponse.json(outcome, { status: 201 });
}
