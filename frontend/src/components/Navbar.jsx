export default function Navbar() {
  return (
    <div className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div>
          <div className="text-sm font-semibold text-slate-100">Patient Diagnosis Drift</div>
          <div className="text-xs text-slate-400">Longitudinal trajectory • drift • contradictions</div>
        </div>

        <div className="text-xs text-slate-400">
          <span className="rounded-full border border-slate-800 bg-slate-900/30 px-2 py-1">RAG + Gemini</span>
        </div>
      </div>
    </div>
  )
}
