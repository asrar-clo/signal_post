import { prisma } from "@/lib/prisma";

export default async function AnalyticsPage() {
  const reconciled = await prisma.post
    .findMany({
      where: { outcome: { isNot: null }, prediction: { isNot: null } },
      include: { prediction: true, outcome: true },
      orderBy: { publishedAt: "desc" },
      take: 20,
    })
    .catch(() => []);

  const withinFive = reconciled.filter(
    (p) => Math.abs((p.prediction!.predictedPercentile ?? 0) - (p.outcome!.actualPercentile ?? 0)) <= 5
  ).length;
  const accuracyPct = reconciled.length ? Math.round((withinFive / reconciled.length) * 100) : null;

  return (
    <div className="max-w-4xl mx-auto px-8 py-10">
      <h1 className="text-lg font-medium mb-2">Prediction accuracy</h1>
      <p className="text-sm text-dim mb-6">
        Predicted vs. actual for every reconciled post. This is the number that matters more
        than any single score — it's how the engine earns trust.
      </p>

      <div className="border border-line rounded-lg p-6 bg-panel mb-8">
        <div className="text-xs text-dim mb-1">accuracy (within 5 percentile points)</div>
        <div className="text-3xl font-mono text-signal">
          {accuracyPct === null ? "—" : `${accuracyPct}%`}
        </div>
        <div className="text-xs text-dim mt-1">
          {reconciled.length} reconciled post{reconciled.length === 1 ? "" : "s"}
        </div>
      </div>

      {reconciled.length === 0 ? (
        <div className="border border-line rounded-lg p-6 text-dim text-sm">
          Nothing reconciled yet. This view fills in as published posts finish collecting
          real engagement data.
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-dim text-xs border-b border-line">
              <th className="py-2 font-normal">Post</th>
              <th className="py-2 font-normal">Predicted</th>
              <th className="py-2 font-normal">Actual</th>
              <th className="py-2 font-normal">Delta</th>
            </tr>
          </thead>
          <tbody>
            {reconciled.map((p) => {
              const delta = (p.prediction!.predictedPercentile ?? 0) - (p.outcome!.actualPercentile ?? 0);
              return (
                <tr key={p.id} className="border-b border-line/50">
                  <td className="py-2 truncate max-w-xs">{p.content}</td>
                  <td className="py-2 font-mono">top {100 - p.prediction!.predictedPercentile}%</td>
                  <td className="py-2 font-mono">top {100 - p.outcome!.actualPercentile}%</td>
                  <td className={`py-2 font-mono ${Math.abs(delta) <= 5 ? "text-good" : "text-bad"}`}>
                    {delta > 0 ? "+" : ""}
                    {delta}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
