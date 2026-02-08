import { useMemo, useState } from 'react'
import { api } from '../api/client'

export default function PatientPanel({ onPatientSelected, busy }) {
  const [patientId, setPatientId] = useState('pat_demo')
  const [error, setError] = useState('')

  const canSubmit = useMemo(() => patientId.trim().length > 0 && !busy, [patientId, busy])

  async function ensurePatient() {
    setError('')
    const id = patientId.trim()
    if (!id) return

    try {
      await api.getPatient(id)
      onPatientSelected(id)
      return
    } catch (e) {
      // If not found, create.
    }

    try {
      await api.createPatient(id)
      onPatientSelected(id)
    } catch (e) {
      setError(e?.message || 'Failed to create patient')
    }
  }

  async function createNew() {
    setError('')
    try {
      const p = await api.createPatient()
      setPatientId(p.id)
      onPatientSelected(p.id)
    } catch (e) {
      setError(e?.message || 'Failed to create patient')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <div className="label mb-1">Patient ID</div>
          <input className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)} placeholder="pat_..." />
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" disabled={!canSubmit} onClick={ensurePatient}>
            Load
          </button>
          <button className="btn" disabled={busy} onClick={createNew}>
            Create new
          </button>
        </div>
      </div>
      {error ? <div className="mt-3 text-sm text-rose-700">{error}</div> : null}
    </div>
  )
}
