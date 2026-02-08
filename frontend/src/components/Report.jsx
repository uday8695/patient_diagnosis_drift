export default function Report({ report }) {
  if (!report) {
    return (
      <div className="card p-4">
        <div className="text-sm font-semibold">Prognosis Stability Report</div>
        <div className="mt-2 text-sm text-slate-600">Run analysis to generate a report.</div>
      </div>
    )
  }

  const score = Math.round((report.stability_score || 0) * 100)
  const scoreColor = score >= 75 ? 'text-emerald-700' : score >= 50 ? 'text-amber-700' : 'text-rose-700'

  return (
    <div className="card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Prognosis Stability Report</div>
          <div className="text-xs text-slate-500">Generated at: {report.generated_at ? new Date(report.generated_at).toLocaleString() : ''}</div>
        </div>
        <div className={`text-2xl font-semibold ${scoreColor}`}>{score}</div>
      </div>

      <div className="mt-3 text-sm text-slate-800 whitespace-pre-wrap">{report.summary}</div>

      {(report.rag_similar_visits?.length || 0) > 0 ? (
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-700">Context (similar visits)</div>
          <div className="mt-2 space-y-2">
            {report.rag_similar_visits.slice(0, 5).map((v) => (
              <div key={v.visit_id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-sm text-slate-800">{v.date}</div>
                  <div className="text-xs text-slate-500">sim: {typeof v.similarity === 'number' ? v.similarity.toFixed(3) : String(v.similarity)}</div>
                </div>
                <div className="mt-1 text-xs text-slate-500">{v.visit_id}</div>
                {(v.diagnoses?.length || 0) > 0 ? (
                  <div className="mt-2 text-sm text-slate-800">Diagnoses: {v.diagnoses.join(', ')}</div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {(report.key_risks?.length || 0) > 0 ? (
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-700">Key risks</div>
          <ul className="mt-1 text-sm text-slate-800 list-disc pl-5">
            {report.key_risks.map((r, idx) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {(report.next_actions?.length || 0) > 0 ? (
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-700">Next actions</div>
          <ul className="mt-1 text-sm text-slate-800 list-disc pl-5">
            {report.next_actions.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
