import { useMemo, useState } from 'react'

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString()
  } catch {
    return iso
  }
}

function getA1c(visit) {
  const labs = visit?.labs || {}
  const v = labs.a1c ?? labs.hba1c ?? labs.hbA1c
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

export default function TimelinePlot({ visits }) {
  const points = useMemo(() => {
    const rows = (visits || [])
      .map((v) => ({
        id: v.id,
        date: v.visit_date,
        dateMs: Number(new Date(v.visit_date)),
        a1c: getA1c(v),
        visit: v,
      }))
      .filter((r) => Number.isFinite(r.dateMs) && r.a1c != null)
      .sort((a, b) => a.dateMs - b.dateMs)

    return rows
  }, [visits])

  const [hoverId, setHoverId] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  const selected = useMemo(() => {
    const id = selectedId || hoverId
    return points.find((p) => p.id === id) || null
  }, [points, selectedId, hoverId])

  const chart = useMemo(() => {
    const w = 900
    const h = 260
    const pad = 36

    if (points.length < 2) {
      return { w, h, pad, pathD: '', circles: [], xMin: 0, xMax: 1, yMin: 0, yMax: 1 }
    }

    const xMin = Math.min(...points.map((p) => p.dateMs))
    const xMax = Math.max(...points.map((p) => p.dateMs))
    const yMinRaw = Math.min(...points.map((p) => p.a1c))
    const yMaxRaw = Math.max(...points.map((p) => p.a1c))

    // Make y scale a bit nicer.
    const yMin = Math.max(0, Math.floor((yMinRaw - 0.5) * 2) / 2)
    const yMax = Math.ceil((yMaxRaw + 0.5) * 2) / 2

    const xScale = (ms) => {
      const t = xMax === xMin ? 0.5 : (ms - xMin) / (xMax - xMin)
      return pad + t * (w - pad * 2)
    }

    const yScale = (val) => {
      const t = yMax === yMin ? 0.5 : (val - yMin) / (yMax - yMin)
      return h - pad - t * (h - pad * 2)
    }

    const pathD = points
      .map((p, i) => {
        const x = xScale(p.dateMs)
        const y = yScale(p.a1c)
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
      })
      .join(' ')

    const circles = points.map((p) => ({
      ...p,
      cx: xScale(p.dateMs),
      cy: yScale(p.a1c),
    }))

    return { w, h, pad, pathD, circles, xMin, xMax, yMin, yMax }
  }, [points])

  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">Timeline (A1c)</div>
          <div className="mt-1 text-xs text-slate-600">Hover or click a point to inspect a visit.</div>
        </div>
        <div className="text-xs text-slate-600">{points.length} points</div>
      </div>

      {points.length === 0 ? (
        <div className="mt-3 text-sm text-slate-600">No A1c data found in visits (labs.a1c / labs.hba1c).</div>
      ) : (
        <div className="mt-3">
          <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="w-full h-[240px]">
            {/* axes */}
            <line x1={chart.pad} y1={chart.h - chart.pad} x2={chart.w - chart.pad} y2={chart.h - chart.pad} stroke="#cbd5e1" strokeWidth="2" />
            <line x1={chart.pad} y1={chart.pad} x2={chart.pad} y2={chart.h - chart.pad} stroke="#cbd5e1" strokeWidth="2" />

            {/* line */}
            <path d={chart.pathD} fill="none" stroke="#4f46e5" strokeWidth="3" />

            {/* points */}
            {chart.circles.map((p) => {
              const active = p.id === hoverId || p.id === selectedId
              return (
                <circle
                  key={p.id}
                  cx={p.cx}
                  cy={p.cy}
                  r={active ? 7 : 5}
                  fill={active ? '#111827' : '#4f46e5'}
                  stroke={active ? '#4f46e5' : '#ffffff'}
                  strokeWidth={2}
                  onMouseEnter={() => setHoverId(p.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onClick={() => setSelectedId((cur) => (cur === p.id ? null : p.id))}
                  style={{ cursor: 'pointer' }}
                />
              )
            })}
          </svg>

          {selected ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">{fmtDate(selected.date)}</div>
                <div className="text-sm text-slate-700">A1c: <span className="font-semibold">{selected.a1c}</span></div>
              </div>
              <div className="mt-1 text-xs text-slate-500">{selected.id}</div>

              {(selected.visit?.diagnoses || []).length ? (
                <div className="mt-2 text-sm text-slate-800">
                  Diagnoses: {(selected.visit.diagnoses || []).map((d) => d.name || d.label || d.code || '').filter(Boolean).slice(0, 6).join(', ')}
                </div>
              ) : null}

              {(selected.visit?.treatments || []).length ? (
                <div className="mt-1 text-sm text-slate-800">
                  Treatments: {(selected.visit.treatments || []).map((t) => t.name || t.medication || t.procedure || '').filter(Boolean).slice(0, 6).join(', ')}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-3 text-xs text-slate-600">Tip: click a point to pin details.</div>
          )}
        </div>
      )}
    </div>
  )
}
