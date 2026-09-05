# Nurse Handover Platform — Hackthon Build Guide

## Quick Commands

```bash
# Lint / TypeCheck (run from project root)
cd backend && npm run lint && npm run typecheck
cd ../frontend && npm run lint && npm run typecheck

# Dev servers
cd backend && npm run dev      # port 8080
cd ../frontend && npm run dev  # port 5173 (proxies /api to backend)

# Production build (frontend)
cd frontend && npm run build
```

## Overview

A multi-tenant nurse shift-handover platform that lets nurses at hospitals,
ICUs, emergency departments, and long-term care facilities record patient
status for the next shift. Data is stored as **FHIR R4 Composition resources**
in **Google Cloud Healthcare API**, with multi-tenant isolation via **Firebase
Authentication** custom claims, **Gemini 1.5 Pro** for voice-to-text parsing,
and **Cloud DLP** for PHI de-identification.

## Architecture

```
┌──────────────┐        ┌──────────────────────────────────┐
│   Frontend   │  HTTPS  │   Backend (Cloud Run / Container)  │
│  (React/Vite) │◄──────►│  Express + TypeScript             │
└──────────────┘        │  ◦ Firebase Auth   Tenant isolation│
                        │  ◦ FHIR API client   Composition   │
                        │  ◦ Gemini 1.5 Pro    Voice parsing │
                        │  ◦ Cloud DLP         PHI masking   │
                        └────────┬─────────────┬────────────┘
                                 │             │
              ┌──────────────────┘             └──────────────────┐
              ▼                                                    ▼
    ┌─────────────────────┐                              ┌──────────────────────┐
    │ Google Cloud        │                              │ Firebase             │
    │ Healthcare API      │                              │ Authentication       │
    │ FHIR R4 Store       │                              │ (custom claims)      │
    │ ◦ Composition       │                              │ ◦ tenant_id          │
    │ ◦ Observation       │                              │ ◦ role               │
    │ ◦ Patient (ref)     │                              │ ◦ permissions        │
    └─────────────────────┘                              └──────────────────────┘
              ▲                                                    ▲
              │                                                    │
    ┌─────────────────────┐                              ┌──────────────────────┐
    │ Cloud DLP           │                              │ Firebase Hosting     │
    │ ◦ PHI deidentify    │                              │ (React SPA)          │
    │ ◦ inspect           │                              └──────────────────────┘
    └─────────────────────┘
```

## Key Commands

```bash
# Backend
cd backend
cp .env.example .env          # configure GCP credentials
npm install
npm run dev                   # local dev (SQLite fallback)
npm run build                 # TypeScript compile
npm start                     # production

# Frontend
cd ../frontend
npm install
npm run dev                   # Vite dev server on :5173
npm run build                 # production build

# Full stack via docker
docker-compose up --build

# Generate template images
pip3 install pillow
python3 scripts/generate_report_images.py
```

## Lint / TypeCheck

```bash
# Backend
cd backend && npm run lint && npm run typecheck

# Frontend
cd frontend && npm run lint && npm run typecheck
```

## Environment Variables

| Variable               | Description                          |
|------------------------|--------------------------------------|
| `GCP_PROJECT_ID`       | Google Cloud project ID              |
| `GCP_LOCATION`         | BigQuery/Cloud Healthcare location   |
| `GCP_DATASET_ID`       | FHIR dataset name                    |
| `GCP_FHIR_STORE_ID`    | FHIR store name                      |
| `GCP_STORAGE_BUCKET`   | Cloud Storage bucket for assets      |
| `GEMINI_API_KEY`       | Gemini 1.5 Pro API key               |
| `CORS_ORIGIN`          | Frontend origin for CORS             |
| `VITE_API_URL`         | Frontend API base URL                |
| `VITE_FIREBASE_*`      | Firebase client config               |

## FHIR Data Model

Each handover submission is stored as a FHIR R4 **Composition** resource:

| Element            | Value                                  |
|--------------------|----------------------------------------|
| `resourceType`     | `Composition`                          |
| `status`           | `preliminary` / `final` / `amended`    |
| `type`             | LOINC code for shift report            |
| `category`         | `shift-report`                         |
| `subject`          | Reference to `Patient`                 |
| `author`           | Reference to `Practitioner` (nurse)    |
| `section`          | One per template section               |
| `contained`        | Raw form JSON + Observation resources  |

Vital signs are also extracted as **Observation** resources within `contained`
for native FHIR consumers.

## Templates

| Template ID | Facility Type      | Focus                              |
|-------------|--------------------|------------------------------------|
| `med-surg`  | `hospital`         | Stable/moderate, comorbidities     |
| `icu`       | `hospital_icu`     | Critically ill, life support       |
| `ed`        | `hospital_ed`      | Rapid assessment, disposition      |
| `ltc-snf`   | `nursing_home`     | Chronic care, ADLs, QoL            |
