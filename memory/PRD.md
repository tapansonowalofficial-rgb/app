# Health-ID — PRD

## Problem Statement
Build Health-ID, India's privacy-first AI-assisted Digital Health Identity platform. v1.5 (Jun 2026) brings a premium futuristic dark theme — Apple Health × Stripe × medical command center aesthetic. Domain: www.health-id.in.

## Tech Stack
- Frontend: React 19 + CRACO + Tailwind + Sonner (toasts), lucide-react icons, Sora / Manrope / JetBrains Mono fonts. (Note: user originally requested React+TS+Vite; we kept the working CRA+JSX stack to preserve the tested backend integration. All components are modular and easily migratable.)
- Backend: FastAPI (Python) + Motor (async MongoDB)
- Auth: JWT (email/password, bcrypt)
- AI: OpenAI GPT-5.2 via `emergentintegrations` (Universal Emergent LLM Key)
- File storage: Base64 inside MongoDB (10MB cap)

## Design system (v1.5)
- Dark navy/black gradient background (#05070f) with emerald + cyan + electric-blue accents
- Glassmorphism panels (backdrop-blur 18px, white/[0.04] surfaces)
- 3D Health-ID card with mouse-tilt + animated shine
- Animated background orbs + grid mask
- Premium typography: Sora (display) + Manrope (body) + JetBrains Mono
- Toast notifications (sonner) + right-drawer Notification Center

## Implemented
**v1 (initial MVP)** — JWT auth, Health Profile editor, Medical Records Vault (upload/list/view/delete), AI Health Assistant (GPT-5.2 multi-turn, multilingual), Appointments CRUD, Emergency profile, Multilingual UI (EN/HI strings; AI replies in 7 languages), Dashboard stats. 22/22 backend pytest passing.

**v1.5 (premium UI overhaul)** — 10-section dark futuristic landing (hero w/ 3D card, feature grid, AI section, vault preview, security, multilingual selector, dashboard preview, notifications, footer). Dark AppShell with notification bell + sonner toasts. Dark glass interior pages (Dashboard, Profile, Records, Assistant, Appointments, Emergency). 3D tilt card. Animated orbs & grid. Logout flow fixed (lands on `/`).

## User Personas
- Indian individuals/families managing personal health records (Hindi/English/regional)
- Caregivers handling elderly dependents
- First responders / ER reading the Emergency QR profile

## Prioritized Backlog
- P0: none open
- P1: Full string tables for Bengali/Tamil/Telugu/Marathi/Assamese (currently UI falls back to English; AI itself replies in those languages already)
- P1: Email verification + password reset
- P1: Public scannable QR Emergency card (read-only, no-login URL)
- P2: Doctor portal, e-prescriptions, health timeline (v2)
- P2: ABDM / ABHA integration, wearable sync, AI preventive insights, telemedicine (v3)
- P2: Move file storage to GridFS/Cloudinary for files >10MB
- P2: Streaming AI responses (SSE) for snappier UX
- P2: Migrate to React + TypeScript + Vite (per original user preference)

## Deployment (Vercel)
1. `yarn build` in /app/frontend
2. Connect repo to Vercel; framework = Create React App (handled by CRACO)
3. Set Vercel env: `REACT_APP_BACKEND_URL=https://api.health-id.in` (or your FastAPI host)
4. Backend env: `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `EMERGENT_LLM_KEY`, `CORS_ORIGINS=https://www.health-id.in,https://health-id.in`
5. Vercel → Settings → Domains → add `www.health-id.in` and `health-id.in`
6. GoDaddy DNS: A `@` → `76.76.21.21`; CNAME `www` → `cname.vercel-dns.com`

## Test Credentials
See `/app/memory/test_credentials.md` — demo@health-id.in / Test@1234
