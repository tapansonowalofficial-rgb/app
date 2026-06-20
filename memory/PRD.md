# Health-ID — PRD

## Problem Statement
India's privacy-first AI-assisted Digital Health Identity platform. v3 (Jun 2026) adds family multi-profile, public QR emergency sharing, password reset and full 7-language UI.

## Tech Stack
- Frontend: React 19 + CRACO + Tailwind + Sonner + lucide-react. Sora / Manrope / JetBrains Mono.
- Backend: FastAPI + Motor (async MongoDB)
- Auth: JWT email/password (bcrypt) + token-based password reset
- AI: OpenAI GPT-5.2 via `emergentintegrations` (Universal Emergent LLM Key)
- File storage: Base64 in MongoDB (10MB cap)
- QR: external `api.qrserver.com` (no-deps)

## Roadmap

### v1 (MVP) — done
JWT auth, Health Profile, Records Vault, AI Assistant, Appointments, Emergency Profile, EN+HI UI, Dashboard.

### v1.5 (premium dark UI) — done
Glassmorphism landing (10 sections), 3D Health-ID card, sonner toasts, NotificationCenter, dark theme.

### v2 (command-center dashboard) — done
Animated VitalsRing, AI Health Brain, Health Timeline, Emergency Widget, Medication Widget, Onboarding modal, Skeletons, EmptyStates, a11y focus rings, `/api/timeline` endpoint.

### v3 (current) — done
1. **Multilingual UI** — full string tables for EN, HI, BN, AS, TA, TE, MR. UI switches dashboard label correctly in every language.
2. **Family multi-profile** — `family_members` CRUD scoped to `owner_id`. New `/app/family` page with avatar cards, chips, ICE call links.
3. **Public QR Emergency Card** — token-based share id, `POST/GET/DELETE /api/emergency/share`, `GET /api/public/emergency/{share_id}` (no auth, returns only emergency-relevant fields, never password_hash/email). Share dialog with rotate / revoke / copy / QR image, public `/e/:shareId` page.
4. **Password reset** — `POST /api/auth/request-reset` (anti-enumeration: always 200; reset_url returned in dev mode JSON), `POST /api/auth/reset-password` (bcrypt rehash, token marked used, TTL index on `password_resets`). Frontend `/forgot` and `/reset?token=…` pages. Forgot link on AuthPage.

### Code-quality hygiene (this iteration)
- `logger` initialized at module top
- MongoDB TTL index on `password_resets.expires_at` so expired tokens auto-vanish
- `UPLOAD_CATS` hoisted to module scope (no per-render filter)
- Stable string keys on Skeleton loops

## Test results — iteration_4
- Backend: **50/50** pytest passing (25 new v3 tests + 25 prior). Owner scoping, anti-enumeration, public-endpoint PII filtering, token reuse rejection, password-rotate flow all verified.
- Frontend: every v3 flow passes end-to-end on the live preview URL. Language switcher verified in Tamil / Bengali / Telugu / Marathi. Logout regression: green.

## Prioritized Backlog
- P1: Wire SendGrid or Resend for actual reset email (10-line addition; current dev mode returns URL in body — must gate before prod with `DEV_MODE=true`)
- P1: Per-family-member records vault & AI scope
- P2: Doctor portal, e-prescriptions
- P2: ABDM / ABHA integration, wearable sync, AI preventive insights
- P2: Move file storage from base64-in-Mongo to GridFS / Cloudinary
- P2: Streaming AI responses (SSE)
- P2: React + TypeScript + Vite migration

## Deployment to www.health-id.in
1. `yarn build` in `/app/frontend`
2. Vercel: framework Create React App (CRACO auto), env `REACT_APP_BACKEND_URL=https://<api host>`
3. Backend (Render / Fly / Railway): env `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `EMERGENT_LLM_KEY`, `FRONTEND_URL=https://www.health-id.in`, `CORS_ORIGINS=https://www.health-id.in,https://health-id.in`
4. Vercel → Settings → Domains → add `www.health-id.in` and `health-id.in`
5. GoDaddy DNS: `A @ 76.76.21.21` · `CNAME www cname.vercel-dns.com`

## Test Credentials
demo@health-id.in / Test@1234 — see `/app/memory/test_credentials.md`.
