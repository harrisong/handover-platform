# Nurse Handover Platform

Multi-tenant nurse shift-handover platform built for the **AI Builder Cup 2026 | Google Cloud JAPAC Hackathon**.

## What It Does

A platform where nurses can record patient status for handover to the next shift, supporting:

- **Hospitals** (Medical-Surgical, ICU, Emergency Department)
- **Nursing homes** (Long-Term Care / Skilled Nursing Facilities)
- **Any clinical facility** with custom, versioned handover form templates

Patient data is stored as **FHIR R4 Composition resources** in **Google Cloud Healthcare API**. Voice-to-text parsing uses **Gemini 1.5 Pro**, and PHI is masked with **Cloud DLP**.

## Quick Start

```bash
# Clone and install
cd backend && npm install
cd ../frontend && npm install

# Environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env  # if exists

# Run locally (SQLite local cache + in-memory fallback when no GCP creds)
# Terminal 1:
cd backend && npm run dev          # → http://localhost:8080

# Terminal 2:
cd frontend && npm run dev         # → http://localhost:5173
```

### With Google Cloud (Production)

```bash
# Set up GCP
export GCP_PROJECT_ID=your-project-id
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json

# Create FHIR store
gcloud healthcare datasets create nurse-handover --location=us-central1
gcloud healthcare fhir-stores create handover --dataset=nurse-handover --location=us-central1 --version=R4

# Backend runs on Cloud Run
gcloud run services describe ...
```

## Architecture

```
┌──────────────┐   HTTPS  ┌─────────────────────────────┐
│   Frontend   │◄────────►│   Backend (Cloud Run)        │
│  (React+Vite) │          │  Express + TypeScript        │
└──────────────┘          │  • Firebase Auth (tenants)    │
                          │  • FHIR REST API client       │
                          │  • Gemini 1.5 Pro (voice→text)│
                          │  • Cloud DLP (PHI masking)     │
                          └──────────┬───────────────────┘
                                     │
                     ┌───────────────┼──────────────────┐
                     ▼               ▼                   ▼
          ┌─────────────────┐ ┌──────────────┐ ┌───────────────┐
          │ Cloud Healthcare│ │ Cloud DLP    │ │ Firebase      │
          │ API FHIR R4     │ │ (de-identify)│ │ Auth           │
          │ • Composition   │ └──────────────┘ │ • Custom claims │
          │ • Observation   │                   │ • Multi-tenant  │
          │ • Patient       │                   └───────────────┘
          └─────────────────┘
```

### Data Model (FHIR R4)

| Resource | Purpose |
|---|---|
| `Composition` | A complete handover report, with sections matching the template |
| `Observation` | Structured vital signs extracted from the form |
| `Patient` | Patient reference (resolved by MRN) |
| `Practitioner` | Nurse author reference |

### Template System

Templates are stored as JSON schemas. Built-in templates cover 4 clinical settings:

| Template | Facility Type | Key Elements |
|---|---|---|
| **Med-Surg** | `hospital` | Admitting dx, head-to-toe, pending diagnostics, meds, discharge plan |
| **ICU** | `hospital_icu` | Vent settings, vasoactive drips, invasive lines, hourly UOP, neuro checks |
| **ED** | `hospital_ed` | Chief complaint, rapid survey, critical labs/imaging, interventions, disposition |
| **LTC/SNF** | `nursing_home` | ADLs, skin/wound integrity, behavior, nutrition, therapy, family comms |

Templates support:
- **Versioning**: updates create new versions, preserving old ones
- **Per-facility customization**: admins can create custom templates via `/admin/templates`
- **Dynamic rendering**: the frontend renders any schema dynamically

## API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/templates` | List all templates |
| `GET` | `/api/templates/:id` | Get a template schema |
| `GET` | `/api/templates/:id/versions` | List template versions |
| `GET` | `/api/templates/by-facility-type/:type` | Get template for a facility type |
| `POST` | `/api/handovers` | Save a handover (→ FHIR Composition) |
| `GET` | `/api/handovers/:id` | Get a handover from FHIR |
| `GET` | `/api/handovers?patientId=...` | Search handovers |
| `POST` | `/api/handovers/transcribe` | Voice→text via Gemini 1.5 Pro |
| `DELETE` | `/api/handovers/:id` | Delete a handover |

## License

MIT
