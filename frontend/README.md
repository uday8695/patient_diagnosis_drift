# Patient Diagnosis Drift Frontend

## Setup

```bash
npm install
npm run dev
```

## Configure API base

Copy `.env.example` to `.env` and set:

- `VITE_API_BASE=http://localhost:8000`

The backend is expected to expose:
- `GET /health`
- `POST /api/patients/`
- `POST /api/visits/`
- `GET /api/visits/by-patient/{patient_id}`
- `GET /api/analysis/patients/{patient_id}/diagnosis-drift`
- `GET /api/analysis/patients/{patient_id}/contradictions`
- `GET /api/analysis/patients/{patient_id}/prognosis-report`
