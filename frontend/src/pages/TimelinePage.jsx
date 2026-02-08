import { useState } from 'react'
import TimelinePlot from '../components/TimelinePlot'

export default function TimelinePage({
  patientId,
  visits,
  busy,
  onBack,
  Timeline,
}) {
  const [showList, setShowList] = useState(false)

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Timeline</div>
            <div className="mt-1 text-xs text-slate-600">Patient: <span className="font-medium text-slate-800">{patientId}</span></div>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" disabled={busy} onClick={onBack}>Back to analysis</button>
            <button className="btn" disabled={busy} onClick={() => setShowList((v) => !v)}>
              {showList ? 'Hide list' : 'Show list'}
            </button>
          </div>
        </div>
      </div>

      <TimelinePlot visits={visits} />

      {showList ? (
        <Timeline visits={visits} drift={null} contradictions={null} />
      ) : null}
    </div>
  )
}
