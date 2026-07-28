import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function Dashboard() {
  const posts = await prisma.post
    .findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { prediction: true, outcome: true, channel: true },
    })
    .catch(() => []);

  return (
    <div className="max-w-5xl mx-auto px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-lg font-medium">Dashboard</h1>
        <Link
          href="/compose"
          className="px-4 py-2 rounded bg-signal text-canvas text-sm font-medium hover:opacity-90"
        >
          New post
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="border border-line rounded-lg p-8 text-center text-dim">
          Nothing scheduled yet. Connect a channel, then draft your first post — the
          prediction engine starts warming up as soon as it has post history to learn from.
        </div>
      ) : (
        <div className="space-y-2">
          {posts.map((post) => (
            <div
              key={post.id}
              className="flex items-center justify-between border border-line rounded-lg px-4 py-3 bg-panel"
            >
              <div className="min-w-0">
                <div className="text-sm truncate max-w-md">{post.content}</div>
                <div className="text-xs text-dim font-mono mt-1">
                  {post.channel.platform} · {post.status}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                {post.prediction && (
                  <span className="text-signal">
                    predicted top {100 - post.prediction.predictedPercentile}%
                  </span>
                )}
                {post.outcome && (
                  <span className="text-good">
                    actual top {100 - post.outcome.actualPercentile}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
