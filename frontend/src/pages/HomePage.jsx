export default function HomePage({
  busy,
  error,
  hasPatient,
  visits,
  onAnalyze,
  onPatientSelected,
  patientId,
  setPatientId,
  onIngested,
  PatientPanel,
  VisitForm,
}) {
  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="text-sm font-semibold">Patient</div>
        <div className="mt-3">
          <PatientPanel busy={busy} onPatientSelected={(id) => {
            setPatientId(id)
            onPatientSelected?.(id)
          }} />
        </div>
      </div>

      <div className="card p-4">
        <div className="text-sm font-semibold">Add visit</div>
        <div className="mt-3">
          <VisitForm busy={busy} patientId={patientId} onIngested={onIngested} />
        </div>
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Analyze</div>
            <div className="mt-1 text-xs text-slate-600">Runs LLM analysis and shows results on a separate page.</div>
          </div>
          <button className="btn" disabled={!hasPatient || busy || (visits?.length || 0) === 0} onClick={onAnalyze}>
            Analyze (LLM)
          </button>
        </div>

        {error ? <div className="mt-3 text-sm text-rose-700">{error}</div> : null}
        {!error && !hasPatient ? <div className="mt-3 text-sm text-slate-600">Select or create a patient to begin.</div> : null}
        {!error && hasPatient && (visits?.length || 0) === 0 ? (
          <div className="mt-3 text-sm text-slate-600">Add at least one visit to analyze.</div>
        ) : null}
      </div>
    </div>
  )
}
