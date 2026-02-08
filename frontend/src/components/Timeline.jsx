function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString()
  } catch {
    return iso
  }
}

function chipClass(kind) {
  if (kind === 'drift') return 'bg-amber-50 text-amber-900 border-amber-300'
  if (kind === 'contradiction') return 'bg-rose-50 text-rose-900 border-rose-300'
  return 'bg-slate-50 text-slate-900 border-slate-200'
}

export default function Timeline({ visits, drift, contradictions }) {
  const driftByToVisit = new Map()
  for (const e of drift?.events || []) driftByToVisit.set(e.to_visit_id, e)

  const contradictionsByVisit = new Map()
  for (const c of contradictions?.items || []) {
    for (const vid of c.visit_ids || []) {
      const arr = contradictionsByVisit.get(vid) || []
      arr.push(c)
      contradictionsByVisit.set(vid, arr)
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-baseline justify-between">
        <div className="text-sm font-semibold">Patient Timeline</div>
        <div className="text-xs text-slate-600">{visits?.length || 0} visits</div>
      </div>

      <div className="mt-4 space-y-3">
        {(visits || []).map((v) => {
          const driftEvent = driftByToVisit.get(v.id)
          const contradictionsHere = contradictionsByVisit.get(v.id) || []
          return (
            <div key={v.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-slate-900">{fmtDate(v.visit_date)}</div>
                  <div className="text-xs text-slate-500">{v.id}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {driftEvent ? (
                    <span className={`rounded-full border px-2 py-1 text-xs ${chipClass('drift')}`}>
                      Drift{driftEvent.severity ? ` · ${driftEvent.severity}` : ''}
                    </span>
                  ) : null}
                  {contradictionsHere.length ? (
                    <span className={`rounded-full border px-2 py-1 text-xs ${chipClass('contradiction')}`}>
                      {contradictionsHere.length} alert(s)
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Diagnoses</div>
                  <div className="mt-1 text-sm text-slate-900">
                    {(v.diagnoses || []).map((d, idx) => (
                      <div key={idx} className="text-sm text-slate-900">• {d.name || d.label || d.code || JSON.stringify(d)}</div>
                    ))}
                    {!v.diagnoses || v.diagnoses.length === 0 ? <div className="text-sm text-slate-500">None</div> : null}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-700">Treatments</div>
                  <div className="mt-1 text-sm text-slate-900">
                    {(v.treatments || []).map((t, idx) => (
                      <div key={idx} className="text-sm text-slate-900">• {t.name || t.medication || t.procedure || JSON.stringify(t)}</div>
                    ))}
                    {!v.treatments || v.treatments.length === 0 ? <div className="text-sm text-slate-500">None</div> : null}
                  </div>
                </div>
              </div>

              {v.labs && Object.keys(v.labs).length ? (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-slate-700">Labs</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {Object.entries(v.labs).slice(0, 12).map(([k, val]) => (
                      <span key={k} className="mr-2 inline-block rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                        {k}: {String(val)}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {v.clinical_note ? (
                <div className="mt-3">
                  <div className="text-xs font-semibold text-slate-700">Note</div>
                  <div className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">{v.clinical_note}</div>
                </div>
              ) : null}

              {driftEvent ? (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                  <div className="font-medium">Drift explanation</div>
                  <div className="mt-1 text-amber-950/90">{driftEvent.summary}</div>
                </div>
              ) : null}

              {contradictionsHere.length ? (
                <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-950">
                  <div className="font-medium">Alerts</div>
                  <div className="mt-2 space-y-2">
                    {contradictionsHere.map((c, idx) => (
                      <div key={idx} className="text-rose-950/90">
                        <div className="text-xs uppercase tracking-wide text-rose-800">{c.kind} · {c.severity}</div>
                        <div className="text-sm">{c.summary}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
