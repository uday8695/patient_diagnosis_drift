import { useEffect, useMemo, useState } from 'react'
import { api } from './api/client'
import PatientPanel from './components/PatientPanel'
import VisitForm from './components/VisitForm'
import Alerts from './components/Alerts'
import Timeline from './components/Timeline'
import Report from './components/Report'
import HomePage from './pages/HomePage'
import AnalysisPage from './pages/AnalysisPage'
import TimelinePage from './pages/TimelinePage'

export default function App() {
  const [view, setView] = useState('home')
  const [patientId, setPatientId] = useState('')
  const [visits, setVisits] = useState([])
  const [report, setReport] = useState(null)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const hasPatient = useMemo(() => patientId.trim().length > 0, [patientId])
  const drift = report?.drift || null
  const contradictions = report?.contradictions || null
  const showAlerts = (drift?.events?.length || 0) > 0 || (contradictions?.items?.length || 0) > 0

  async function loadTimeline(id = patientId) {
    if (!id) return
    setBusy(true)
    setError('')
    try {
      const v = await api.listVisits(id)
      setVisits(v)
    } catch (e) {
      setError(e?.message || 'Failed to load patient data')
    } finally {
      setBusy(false)
    }
  }

  async function analyze() {
    if (!patientId) return
    setBusy(true)
    setError('')
    try {
      const r = await api.analyze(patientId)
      setReport(r)
      setView('analysis')
    } catch (e) {
      setError(e?.message || 'Failed to run LLM analysis')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (patientId) {
      setReport(null)
      loadTimeline(patientId)
      setView('home')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5">
            <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-200 via-fuchsia-200 to-amber-200 blur-2xl opacity-70" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gradient-to-tr from-emerald-200 via-sky-200 to-indigo-200 blur-2xl opacity-60" />

            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold tracking-tight">
                    <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-transparent">Patient Diagnosis Drift</span>
                  </div>
                  <div className="mt-1 text-sm text-slate-600">Longitudinal timeline • drift • contradictions • stability report</div>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                  Gemini LLM-only
                </div>
              </div>
            </div>
          </div>
        </div>

        {view === 'home' ? (
          <HomePage
            busy={busy}
            error={error}
            hasPatient={hasPatient}
            visits={visits}
            onAnalyze={analyze}
            patientId={patientId}
            setPatientId={setPatientId}
            onIngested={() => {
              setReport(null)
              loadTimeline(patientId)
            }}
            PatientPanel={PatientPanel}
            VisitForm={VisitForm}
          />
        ) : null}

        {view === 'analysis' ? (
          <AnalysisPage
            patientId={patientId}
            busy={busy}
            error={error}
            report={report}
            drift={drift}
            contradictions={contradictions}
            showAlerts={showAlerts}
            onBack={() => setView('home')}
            onGoTimeline={() => setView('timeline')}
            Alerts={Alerts}
            Report={Report}
          />
        ) : null}

        {view === 'timeline' ? (
          <TimelinePage
            patientId={patientId}
            visits={visits}
            busy={busy}
            onBack={() => setView('analysis')}
            Timeline={Timeline}
          />
        ) : null}

        
      </main>
    </div>
  )
}
