# Health-ID — PRD

## Problem Statement (verbatim summary)
Build Health-ID, India's privacy-first AI-assisted Digital Health Identity platform. Provides a unified health profile, medical records vault, AI health assistant (report/prescription explanation), appointments tracker, emergency profile, and multilingual UI for 7 Indian languages. Domain: www.health-id.in.

## Tech Stack (chosen defaults)
- Frontend: React 19 + CRACO + Tailwind + Shadcn/UI primitives, lucide-react icons, Outfit / Figtree typography
- Backend: FastAPI (Python) + Motor (async MongoDB)
- Auth: JWT (email/password, bcrypt)
- AI: OpenAI GPT-5.2 via `emergentintegrations` (Universal Emergent LLM Key)
- File storage: Base64 inside MongoDB (10MB cap per file) for v1

## User Personas
- Patient / individual (Hindi/English/regional language speaker) managing personal & family health records
- Caregivers / family members handling elderly parents
- First responders / ER staff who read the emergency profile

## Core Requirements (static)
- JWT auth (signup/login/me)
- Editable Health Profile (personal, medical, emergency)
- Medical Records Vault (upload PDF/image, list, filter by category, search, view, delete)
- AI Health Assistant (multi-turn, multilingual, with optional pasted report context)
- Appointments (CRUD, status: scheduled/completed/cancelled)
- Emergency Profile (printable, scannable card view)
- Multilingual UI (English + Hindi strings; AI assistant replies in 7 Indian languages)
- Dashboard with profile-completeness and counts

## Implemented (Jun 2026)
- Backend: auth, profile, records (upload/list/view/delete), appointments CRUD, AI chat with GPT-5.2 + chat history persistence, dashboard stats. All 22 pytest tests passing (100%).
- Frontend: Landing (hero + bento features), Login/Signup, AppShell with sidebar + language switcher, Dashboard, Profile editor, Records vault with filters/search/upload, AI Assistant chat, Appointments CRUD, printable Emergency card. data-testid coverage on all interactive elements.
- Fixes from testing: records upload ObjectId leak fixed; logout redirect now lands on `/` instead of `/login`.

## Prioritized Backlog
- P0: none open
- P1: Hindi+English shipped — add Bengali/Tamil/Telugu/Marathi/Assamese full string tables (currently UI falls back to English; AI replies in chosen language already)
- P1: Email verification + password reset
- P2: Doctor portal, e-prescriptions, health timeline (v2)
- P2: ABDM / ABHA integration, wearable device sync, AI preventive insights (v3)
- P2: Move file storage from base64-in-Mongo to GridFS or Cloudinary for larger files
- P2: Streaming AI responses (SSE) for snappier UX

## Test Credentials
See `/app/memory/test_credentials.md` — demo@health-id.in / Test@1234
