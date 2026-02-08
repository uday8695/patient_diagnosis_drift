export default function Alerts({ drift, contradictions }) {
  const driftCount = drift?.events?.length || 0
  const contradictionCount = contradictions?.items?.length || 0

  return (
    <div className="card p-4">
      <div className="text-sm font-semibold">Alerts</div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
          <div className="text-xs uppercase tracking-wide text-amber-800">Diagnosis drift</div>
          <div className="mt-1 text-2xl font-semibold text-amber-900">{driftCount}</div>
          <div className="mt-1 text-xs text-amber-800/80">Potential drift events across visits.</div>
        </div>
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3">
          <div className="text-xs uppercase tracking-wide text-rose-800">Contradictions</div>
          <div className="mt-1 text-2xl font-semibold text-rose-900">{contradictionCount}</div>
          <div className="mt-1 text-xs text-rose-800/80">Treatment/outcome mismatches and reversals.</div>
        </div>
      </div>
    </div>
  )
}
