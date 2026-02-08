export default function AnalysisPage({
  patientId,
  busy,
  error,
  report,
  drift,
  contradictions,
  showAlerts,
  onBack,
  onGoTimeline,
  Alerts,
  Report,
}) {
  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Analysis results</div>
            <div className="mt-1 text-xs text-slate-600">Patient: <span className="font-medium text-slate-800">{patientId}</span></div>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" disabled={busy} onClick={onBack}>Back</button>
            <button className="btn" disabled={busy} onClick={onGoTimeline}>View timeline</button>
          </div>
        </div>

        {error ? <div className="mt-3 text-sm text-rose-700">{error}</div> : null}
        {!error && busy ? <div className="mt-3 text-sm text-slate-600">Analyzing…</div> : null}
        {!error && !busy && !report ? <div className="mt-3 text-sm text-slate-600">No analysis yet. Go back and click Analyze.</div> : null}
      </div>

      {showAlerts ? <Alerts drift={drift} contradictions={contradictions} /> : null}
      <Report report={report} />
    </div>
  )
}
