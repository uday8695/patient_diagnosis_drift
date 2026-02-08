import { useMemo, useState } from 'react'
import { api } from '../api/client'

function nowIsoDateOnly() {
  const d = new Date()
  return d.toISOString().slice(0, 10)
}

export default function VisitForm({ patientId, onIngested, busy }) {
  const [date, setDate] = useState(nowIsoDateOnly())
  const [diagnosisChoice, setDiagnosisChoice] = useState('Prediabetes')
  const [diagnosisCustom, setDiagnosisCustom] = useState('')
  const [treatmentChoice, setTreatmentChoice] = useState('Lifestyle counseling')
  const [treatmentCustom, setTreatmentCustom] = useState('')
  const [a1cChoice, setA1cChoice] = useState('6.1')
  const [a1cCustom, setA1cCustom] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const canSubmit = useMemo(() => !!patientId && !busy, [patientId, busy])

  const diagnosisOptions = [
    'Prediabetes',
    'Normal',
    'Type 2 diabetes mellitus',
    'Diabetic nephropathy',
    'Advanced diabetic nephropathy',
    'Hypertension',
    'Chronic kidney disease',
    'Custom…',
  ]

  const treatmentOptions = [
    'Lifestyle counseling',
    'Metformin',
    'Insulin',
    'GLP-1 agonist (e.g., semaglutide)',
    'ACE inhibitor / ARB',
    'Statin',
    'No meds',
    'Custom…',
  ]

  const a1cOptions = ['5.4', '6.1', '6.5', '7.2', '8.2', '9.5', 'Custom…']

  async function submit() {
    setError('')
    setSuccess('')
    try {
      const diagnosis = (diagnosisChoice === 'Custom…' ? diagnosisCustom : diagnosisChoice).trim()
      const treatment = (treatmentChoice === 'Custom…' ? treatmentCustom : treatmentChoice).trim()
      const a1cRaw = (a1cChoice === 'Custom…' ? a1cCustom : a1cChoice).trim()
      const a1cNum = a1cRaw ? Number(a1cRaw) : null
      const labs = a1cNum != null && Number.isFinite(a1cNum) ? { a1c: a1cNum } : {}

      const payload = {
        patient_id: patientId,
        visit_date: new Date(`${date}T00:00:00.000Z`).toISOString(),
        diagnoses: diagnosis.trim() ? [{ name: diagnosis.trim() }] : [],
        treatments: treatment.trim() ? [{ name: treatment.trim() }] : [],
        labs,
        clinical_note: note.trim() || null,
      }
      await api.ingestVisit(payload)

      setSuccess('New visit added successfully.')
      setNote('')
      onIngested?.()

      // Auto-hide confirmation.
      setTimeout(() => setSuccess(''), 2500)
    } catch (e) {
      setError(e?.message || 'Failed to ingest visit')
    }
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <div className="label mb-1">Visit date</div>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <div className="label mb-1">A1c</div>
          <select className="input" value={a1cChoice} onChange={(e) => setA1cChoice(e.target.value)}>
            {a1cOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {a1cChoice === 'Custom…' ? (
            <input className="input mt-2" value={a1cCustom} onChange={(e) => setA1cCustom(e.target.value)} placeholder="e.g., 6.8" />
          ) : null}
        </div>
        <div>
          <div className="label mb-1">Diagnosis</div>
          <select className="input" value={diagnosisChoice} onChange={(e) => setDiagnosisChoice(e.target.value)}>
            {diagnosisOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {diagnosisChoice === 'Custom…' ? (
            <input className="input mt-2" value={diagnosisCustom} onChange={(e) => setDiagnosisCustom(e.target.value)} placeholder="Enter diagnosis" />
          ) : null}
        </div>
        <div>
          <div className="label mb-1">Treatment</div>
          <select className="input" value={treatmentChoice} onChange={(e) => setTreatmentChoice(e.target.value)}>
            {treatmentOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {treatmentChoice === 'Custom…' ? (
            <input className="input mt-2" value={treatmentCustom} onChange={(e) => setTreatmentCustom(e.target.value)} placeholder="Enter treatment" />
          ) : null}
        </div>
        <div className="md:col-span-2">
          <div className="label mb-1">Clinical note</div>
          <textarea className="input min-h-[84px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button className="btn" disabled={!canSubmit} onClick={submit}>Add visit</button>
        <div className="text-xs text-slate-500">Posts to <span className="text-slate-700">/api/visits</span></div>
      </div>
      {success ? (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {success}
        </div>
      ) : null}
      {error ? <div className="mt-3 text-sm text-rose-700">{error}</div> : null}
    </div>
  )
}
