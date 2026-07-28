import { prisma } from "@/lib/prisma";

export default async function ChannelsPage() {
  const channels = await prisma.channel.findMany().catch(() => []);

  return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <h1 className="text-lg font-medium mb-2">Channels</h1>
      <p className="text-sm text-dim mb-6">
        Connect one account to start. On connect, SignalPost pulls your last 90 days of
        posts to seed your prediction baseline — nothing is scored until then.
      </p>

      <div className="space-y-2 mb-8">
        {channels.length === 0 && (
          <div className="border border-line rounded-lg p-6 text-dim text-sm">
            No channels connected yet.
          </div>
        )}
        {channels.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between border border-line rounded-lg px-4 py-3 bg-panel"
          >
            <div>
              <div className="text-sm">{c.displayName}</div>
              <div className="text-xs text-dim font-mono">{c.platform}</div>
            </div>
            <div className="text-xs font-mono">
              {c.historySeeded ? (
                <span className="text-good">baseline ready</span>
              ) : (
                <span className="text-signal">seeding history…</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        {/* Real OAuth flows (X, LinkedIn, etc.) hang off these buttons in
            production — see /app/api/channels/route.ts for where the
            callback creates the Channel row and kicks off the backfill job. */}
        <button className="px-4 py-2 rounded border border-line text-sm hover:border-signal">
          Connect X
        </button>
        <button className="px-4 py-2 rounded border border-line text-sm hover:border-signal">
          Connect LinkedIn
        </button>
      </div>
    </div>
  );
}
