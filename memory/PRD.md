# Health-ID — PRD

## Problem Statement
Build Health-ID, India's privacy-first AI-assisted Digital Health Identity platform. v2 (Jun 2026) ships a premium command-center dashboard experience matching the visual quality of a national-launch healthcare startup.

## Tech Stack
- Frontend: React 19 + CRACO + Tailwind + Sonner + lucide-react. Sora / Manrope / JetBrains Mono fonts.
- Backend: FastAPI + Motor (async MongoDB)
- Auth: JWT email/password (bcrypt)
- AI: OpenAI GPT-5.2 via `emergentintegrations` (Universal Emergent LLM Key)
- File storage: Base64 in MongoDB (10MB cap)

## Implemented

### v1 (initial MVP)
JWT auth, Health Profile editor, Medical Records Vault (upload/list/view/delete), AI Health Assistant (GPT-5.2 multi-turn, multilingual), Appointments CRUD, Emergency Profile, Multilingual UI, Dashboard stats. 22/22 backend tests.

### v1.5 (premium dark UI)
10-section futuristic dark landing page, glassmorphism, animated orbs, 3D Health-ID card with tilt, Sonner toasts, NotificationCenter, dark-themed interior pages.

### v2 (command-center dashboard) — current
- New `/api/timeline` endpoint merging records / appointments / AI sessions
- New `/app/timeline` page (full Health Timeline)
- Dashboard redesign:
  - Hero strip with greeting, security pills, primary CTAs
  - **Animated VitalsRing** (3 concentric gradient SVG rings showing profile completeness, record activity, AI engagement)
  - Advanced quick-action cards
  - **AI Health Brain** widget with pulsing orb
  - **Health Timeline** preview with vertical connector
  - **Emergency Widget** (red-glow, blood group, allergy chips, ICE one-tap call)
  - **Medication Widget** (cyan-glow, meds list with reminder times)
  - **Next Visit** card
- **OnboardingModal** (3-step welcome on first login, localStorage `hid_onboarded_v1`)
- **Skeleton** loading states for Records & Appointments lists
- **EmptyState** illustrated components replacing "no items" text
- Accessibility: visible emerald focus rings on all interactive elements, ARIA labels, `prefers-reduced-motion` honored
- Sidebar adds Timeline nav item

### Code quality pass
- `ai_chat()` refactored into 4 helpers + type hints
- `useCallback` for Records/Appointments `load` (fixed real stale-closure bug)
- Stable IDs as React keys where data has them
- All Python + JS lint clean

## Design system
- Dark navy/black gradient (#05070f)
- Emerald + cyan + electric-blue accents
- Glass panels (backdrop-blur 18-22px)
- Premium type: Sora (display) + Manrope (body) + JetBrains Mono
- Floating animations, pulse-dot indicators, micro-tilt 3D card
- All shadows use emerald-tinted glow for cohesion

## User Personas
- Indian individuals/families managing personal health records (Hindi/English/regional)
- Caregivers handling elderly dependents
- First responders / ER reading the Emergency QR profile

## Prioritized Backlog
- P1: Family multi-profile (one account → up to 4 dependents)
- P1: Public scannable QR Emergency card (read-only no-login URL)
- P1: Full string tables for Bengali/Tamil/Telugu/Marathi/Assamese
- P1: Email verification + password reset
- P2: Doctor portal, e-prescriptions (v2 roadmap)
- P2: ABDM / ABHA, wearable sync, AI preventive insights (v3)
- P2: Move file storage to GridFS/Cloudinary for >10MB files
- P2: Streaming AI responses (SSE)
- P2: React + TypeScript + Vite migration

## Deployment (Vercel + www.health-id.in)
1. `yarn build` in `/app/frontend`
2. Vercel: framework = Create React App (CRACO handled)
3. Vercel env: `REACT_APP_BACKEND_URL=https://<your-api-host>` (FastAPI hosts separately)
4. Backend env: `MONGO_URL`, `DB_NAME`, `JWT_SECRET`, `EMERGENT_LLM_KEY`, `CORS_ORIGINS=https://www.health-id.in,https://health-id.in`
5. Vercel → Settings → Domains → add `www.health-id.in` and `health-id.in`
6. GoDaddy DNS: `A @ 76.76.21.21` · `CNAME www cname.vercel-dns.com`

## Test Credentials
demo@health-id.in / Test@1234 — see `/app/memory/test_credentials.md`
