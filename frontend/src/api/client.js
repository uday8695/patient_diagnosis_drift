const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

function toUrl(path) {
  if (!path.startsWith('/')) path = `/${path}`
  return `${API_BASE}${path}`
}

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(toUrl(path), {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    let detail = ''
    try {
      const data = await res.json()
      detail = data?.detail ? String(data.detail) : JSON.stringify(data)
    } catch {
      detail = await res.text()
    }
    const msg = detail ? `${res.status} ${res.statusText}: ${detail}` : `${res.status} ${res.statusText}`
    throw new Error(msg)
  }

  if (res.status === 204) return null
  return res.json()
}

export const api = {
  createPatient: (id) => request('/api/patients/', { method: 'POST', body: id ? { id } : {} }),
  getPatient: (patientId) => request(`/api/patients/${encodeURIComponent(patientId)}`),

  ingestVisit: (payload) => request('/api/visits/', { method: 'POST', body: payload }),
  listVisits: (patientId) => request(`/api/visits/by-patient/${encodeURIComponent(patientId)}`),

  prognosisReport: (patientId, { refresh = false } = {}) =>
    request(`/api/analysis/patients/${encodeURIComponent(patientId)}/prognosis-report?refresh=${refresh ? 'true' : 'false'}`),

  // UI uses a single LLM-only analysis call.
  analyze: (patientId) => api.prognosisReport(patientId, { refresh: true }),
}
