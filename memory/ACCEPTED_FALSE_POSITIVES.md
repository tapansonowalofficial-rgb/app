# Health-ID — Accepted Scanner False Positives

Automated code-quality/security scanners have flagged the same items twice.
Each has been reviewed with evidence and **accepted as a false positive**.
Do NOT auto-"fix" these in future runs — doing so will introduce real bugs.

Last reviewed: **Feb 2026**

---

## 1. "Hardcoded secrets" in `frontend/src/i18n.js`

**Scanner flag:** lines 16, 43, 44, 66, 81, 87, 106, 119, 125, 126, 139, 145, 146, 165 contain hardcoded secrets/API keys.

**Reality:** These are UI translation strings for the word "password" across 7 languages.

**Evidence (line 16):**
```js
email: 'Email', password: 'Password', fullName: 'Full name',
```

**Verdict:** ✅ False positive. The regex matches the literal token `password` in translation key/value pairs. No secrets exist in this file.

---

## 2. "Hardcoded secrets" in test files

**Scanner flag:** `tests/test_v4_features.py:58`, `tests/test_v3_features.py:239`.

**Reality:** Assertion strings that check response shape.

**Evidence (`test_v4_features.py:58`):**
```py
assert "/reset?token=" in body["reset_url"]
```

**Evidence (`test_v3_features.py:239`):**
```py
assert "token=" in body["reset_url"]
```

**Verdict:** ✅ False positive. Scanner regex-matches the word `token`. Both are pure assertion literals.

---

## 3. "Missing React hook dependencies"

**Scanner flag:** `useEffect` / `useCallback` in 20 files (AuthContext.jsx:11, Dashboard.jsx:26, PublicEmergency.jsx:12, DoctorDashboard.jsx:15, Records.jsx:31, Appointments.jsx:19, use-toast.js:138, etc.) missing deps like `api`, `localStorage`, `r`, `data`, `detail`, `interval`.

**Reality:** All flagged "missing" items are one of:
- Module-scope imports (`api` from `@/lib/api`) — cannot go stale, do not belong in dep arrays.
- Browser globals (`localStorage`, `window`, `document`).
- Variables destructured **inside** a `.then()` callback (`r`, `data`) — not part of the effect's closure at all.
- Local `const` set at effect start (`interval`).

**Evidence (`AuthContext.jsx`):**
```js
useEffect(() => {
  const t = localStorage.getItem("hid_token");
  if (!t) { setLoading(false); return; }
  api.get("/auth/me").then((r) => setUser(r.data)).catch(...).finally(...);
}, []);
```
Intended semantics: run **exactly once** on mount to hydrate auth state. Adding `api` (module import) or `localStorage` (global) is nonsensical. Adding `r` is impossible — it doesn't exist in the effect scope. The `[]` deps are correct.

**Verdict:** ✅ False positive. "Fixing" any of these would cause infinite render loops or crashes.

---

## 4. "`is` for constant comparison" in Python tests

**Scanner flag:** `tests/test_v4_features.py:56, 214`, `tests/test_v3_features.py:228, 237, 259`.

**Reality:** All are `is True`, `is False`, or `is None`.

**Evidence:**
```py
assert body["ok"] is True
assert r1.json().get("member_id") is None
```

**Verdict:** ✅ False positive. PEP 8 explicitly **requires** `is None`/`is True`/`is False` for singleton comparisons. `ruff`, `pylint`, and `black` all enforce `is`, not `==`, for these three literals.

---

## 5. "Array index as React key"

**Scanner flag:** `Landing.jsx:345, 378, 431`, `Assistant.jsx:69`, `NotificationCenter.jsx:52`, `HealthIdCard3D.jsx:100`.

**Reality:** All six are static, never-reordered, decorative arrays:
- `Landing.jsx:345` — hardcoded `msgs` array in `AIChatPreview` mockup
- `Landing.jsx:378` — hardcoded `items` array in `VaultPreview` mockup
- `Landing.jsx:431` — hardcoded `items` array in `NotificationsPreview` mockup
- `Assistant.jsx:69` — static `suggestions` chip array
- `NotificationCenter.jsx:52` — synthetic-feed array built once per open
- `HealthIdCard3D.jsx:100` — 25-cell decorative CSS-only QR pattern

None of these arrays reorder, filter, add, or remove items. Index keys are safe and idiomatic here.

**Verdict:** ✅ Not a bug. Real data lists (records, appointments, prescriptions, family members, consents) already use `key={item.id}`.

---

## 6. Architectural items — deferred by product decision (NOT false positives)

- **localStorage for JWT** (`src/lib/api.js:9`, `AuthContext.jsx:12/19/27/33`, `OnboardingModal.jsx:13/17`) — real, deferred to a dedicated "Security Sprint" that adds `httpOnly` cookies + CSRF + refresh-token plumbing. Do not spot-fix.
- **Component complexity** (AdminDashboard, Appointments, AuthPage, Assistant, AppShell) — all currently well-organized under 120 lines. Splitting them further would introduce indirection without value. Do not refactor unless a genuine testability or reuse need surfaces.

---

## For future scanner runs

If the scanner report contains **any** of items 1–5 above, mark them accepted without touching code. Only new findings not covered here should be evaluated.
