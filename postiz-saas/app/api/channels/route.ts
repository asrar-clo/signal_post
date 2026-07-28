import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const channels = await prisma.channel.findMany();
  return NextResponse.json(channels);
}

// Called by the OAuth callback once a platform grants access. In production
// this also enqueues the 90-day backfill job (BullMQ) that seeds the
// AccountBaseline before any prediction is shown.
export async function POST(req: NextRequest) {
  const { workspaceId, platform, displayName, externalId, accessToken } = await req.json();

  const channel = await prisma.channel.create({
    data: { workspaceId, platform, displayName, externalId, accessToken },
  });

  return NextResponse.json(channel, { status: 201 });
}
