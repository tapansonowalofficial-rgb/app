# Health-ID — PRD

## Problem Statement
India's privacy-first AI-assisted Digital Health Identity platform. v4 (Jun 2026) introduces a full doctor portal with consent-based access + e-prescriptions, per-family-member context switching across the entire app, and `DEV_MODE`-gated password reset URLs.

## Tech Stack
- Frontend: React 19 + CRACO + Tailwind + Sonner + lucide-react. Sora / Manrope / JetBrains Mono.
- Backend: FastAPI + Motor (async MongoDB)
- Auth: JWT email/password (bcrypt) + token-based reset (TTL index)
- AI: OpenAI GPT-5.2 via `emergentintegrations`
- File storage: Base64 in MongoDB
- QR: `api.qrserver.com`

## Roadmap

### v1 / v1.5 / v2 / v3 — done (see git history)
MVP + premium dark UI + command-center dashboard + 7-language UI + family + public QR emergency + password reset (dev mode).

### v4 (current) — done
1. **`DEV_MODE` gate** — `/api/auth/request-reset` returns `reset_url` only when `DEV_MODE=true`; production stays silent. Response shape now identical for known/unknown emails (`{ok, expires_at, [reset_url]}`) for true anti-enumeration.
2. **Per-family-member scoping** — records & appointments accept `member_id` (form-field on POST, `?member_id=self|<id>` on GET). `MemberProvider` context + `MemberSwitcher` dropdown in AppShell header. Switching context live-filters Medical Vault, Appointments, and tags new uploads/appointments to that member.
3. **Doctor portal + e-prescriptions** — full role separation:
   - Signup with `role='doctor'` (or via `/doctor-signup`); creates `doctors` row, skips patient profile.
   - Login auto-redirects doctors to `/doctor`.
   - Consents lifecycle: `POST /api/consent/request` (by patient_email or share_id, idempotent, anti-self), `GET /api/consent/incoming` (patient inbox), `POST /api/consent/{id}/respond` (approve/reject), `POST /api/consent/{id}/revoke` (either party).
   - `GET /api/doctor/patients`, `GET /api/doctor/patient/{id}` (consent-gated; revalidates role at access time), `POST /api/doctor/prescriptions` (creates a `prescription` record in patient vault with `issued_by_doctor_id`).
   - New pages: `DoctorShell`, `DoctorDashboard`, `DoctorPatient` (with e-Rx dialog), `Consents` inbox for patients (sidebar "Doctor access").

## Test results — iteration_5
- Backend: **61/61** pytest pass (50 prior regression + 11 new v4). Full consent lifecycle, role gating, anti-enumeration, member scoping all verified.
- Frontend: every v4 flow green on live preview (doctor portal, e-Rx, consent inbox, member switcher, doctor signup).
- Post-test polish applied: response-shape parity for unknown emails, role re-validation in `doctor_view_patient`, lint clean.

## Personas
- Patient / individual (managing self + family)
- Doctor / clinician (read patient chart after consent; issue e-Rx)
- Caregiver (manages dependents under one Health-ID)
- First responder / ER (scans public Emergency QR)

## Prioritized Backlog
- P1: Wire SendGrid or Resend for real reset emails (the `DEV_MODE` gate is already there; just replace `logger.info` with provider send).
- P1: Doctor license verification & admin gate before granting `role=doctor` in production.
- P2: e-prescriptions land in member-scoped vault (currently always under "Myself").
- P2: Real-time consent updates (focus-listener or SSE) so multi-tab patient inbox stays fresh.
- P2: Doctor sees structured clinical history (vitals over time, AI summary) instead of raw records list.
- P2: ABDM / ABHA integration, wearable sync, telemedicine (v3 roadmap).
- P2: Move file storage to GridFS/Cloudinary. Streaming AI (SSE). TS+Vite migration.

## Deployment to www.health-id.in
1. `yarn build` in `/app/frontend`
2. Vercel: framework CRA (CRACO auto). Env `REACT_APP_BACKEND_URL=https://<api host>`
3. Backend (Render/Fly/Railway). Env vars:
   - `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `EMERGENT_LLM_KEY`
   - `FRONTEND_URL=https://www.health-id.in`
   - `CORS_ORIGINS=https://www.health-id.in,https://health-id.in`
   - `DEV_MODE=false` (production — hides reset_url from response)
4. Vercel → Settings → Domains → add `www.health-id.in` and `health-id.in`
5. GoDaddy DNS: `A @ 76.76.21.21` · `CNAME www cname.vercel-dns.com`

## Test Credentials
- Patient: demo@health-id.in / Test@1234 (Asha Demo; family member Raj Demo/Spouse pre-seeded)
- Doctor: doc@health-id.in / Doc@1234 (Dr. Mehta; already has approved consent on demo)
