# NOMADIX — Privacy-First Collaborative Travel Planning, Booking & Post-Booking Platform

**Release `TD-186` · University of Greenwich — BSc (Hons) Computing Final Year Project**

Nomadix is a full-stack, cross-platform travel ecosystem (**Mobile App · Web App · Omnichannel Back-Office**) uniting Privacy-First collaborative itinerary planning, a **Multi-Pass Perfectionist AI Travel Concierge**, Explore **`Plans | Locate`** landmark discovery, real-time **Duffel NDC** flight & **Nuitée** hotel commerce, **VNPay 2.1.0 + Tokenized Card** payments, automated **Post-Booking** refunds/date-changes, and omnichannel Customer Operations.

| Surface | Technology & Host | Live Endpoint / Access |
| :--- | :--- | :--- |
| **Web Application** | React 19 · Vite 6 · Tailwind CSS (Render Static) | `https://nomadix-web.onrender.com` |
| **Backend REST & WebSocket API** | Node.js · Express 4 · Socket.IO (Render Docker) | `https://nomadix-api-yz9y.onrender.com` |
| **Admin Back-Office Console** | Omnichannel Ops · Financial Ledger · Trust & Safety | `https://nomadix-api-yz9y.onrender.com/admin` |
| **Duffel Signed Webhook Receiver** | HMAC-SHA256 Verified (`order.airline_initiated_change`) | `https://nomadix-api-yz9y.onrender.com/api/v1/webhooks/duffel` |
| **Mobile Application** | Expo SDK 58 · React Native 0.88.2 · Zustand | iOS / Android via Expo Go (`./client`) |

> **Engineering & Academic Dossier:** See the full 4-Phase Software Product Engineering documentation in [`docs/product-engineering/README.md`](./docs/product-engineering/README.md).

---

## Release Evolution (`TD-165` → `TD-186`)

| Release | Key Engineering Deliverables |
| :--- | :--- |
| **`TD-165` – `TD-166`** | Duffel Post-Booking Flow A/B/C, transparent 4-line fare breakdown, `/admin` Ops & Financial Ledger, Greenwich README & showcase captures |
| **`TD-167` – `TD-168`** | Mobile password visibility toggles (`Auth` & `Account Settings`), vertical stacked `My Tickets` UI, unified real-time `Check-ins` aggregation across GPS + completed stops + memories |
| **`TD-169`** | Explore **`Plans \| Locate`** discovery tabs, Location Detail Card (`Community Photo` priority → `Locate` fallback), PostgreSQL `user_favorite_places` synced across Explore, Profile & Plan Wizard |
| **`TD-170` – `TD-171`** | **Perfectionist AI Planner** (`maxOutputTokens: 16k–24k`, `thinkingBudget: 6k–8k`, `45km` geo-fencing, 15-rule hard-constraint Critic up to 4 auto-repair passes, Concierge `Survival Kit` + rainy-day indoor backups, async polling jobs) + **100% Green GitHub Actions CI (`Server` + `Mobile` + `Web`)** |
| **`TD-184`** | **Google Places Config + SVG Map De-Overlap + Complete `VI ↔ EN` Bilingual UI** — Declared `GOOGLE_PLACES_API_KEY` on `nomadix-api` in `render.yaml` with Curated Hanoi `429` fallback, upgraded Web `MapboxRouteMap` SVG fallback (`400x240`) with collision-free pin & label placement + leader lines, and synchronized 1:1 `VI ↔ EN` translations (374 keys) across Web & Mobile primary, Explore (`Plans \| Locate`), and secondary flows |
| **`TD-185`** | **Dining Stop Checkboxes, Per-Stop Reference Costs, `OWNER`/`USER` RBAC, Real-Time Cross-Account Stop Sync & Locate Preview Photos** — Added Mobile tick checkboxes on all dining/meal stops (`Breakfast`/`Lunch`/`Dinner`), populated and displayed active-currency reference `estimatedCost` (`Free` when zero) across every sightseeing, dining, and stay stop card on Web & Mobile, replaced `EDITOR`/`VIEWER` with simplified **`OWNER` vs `USER`** RBAC (`OWNER`-only stop completion ticks & itinerary edits; `USER` can upload check-in photos, log/settle squad expenses & toggle packing items explicitly assigned to their account), fixed `PATCH /itineraries/:id` + added `PATCH /itineraries/:id/stops/:stopId/toggle` with serialized locking & verified `trip:updated` room membership, and guaranteed curated + `onError`-resilient Locate place preview photos across Backend, Web & Mobile |
| **`TD-186`** | **Full `EN`/`VI` Bilingual Parity & Zero English UI/AI Leakage** — Synchronized **881 EN/VI translation keys** across Web & Mobile (`home.explorer` + all auth/booking/planner/profile/map/calendar flows), added timezone-safe local `YYYY-MM-DD` date handling, localized all **7 Support KB categories & 21 detailed guides** across Backend, Web & Mobile offline caches, translated backend auth errors, refund/post-booking push alerts & Expo Push payloads, and forwarded `language` end-to-end through Firebase Verification Emails (`X-Firebase-Locale`), SMS OTP, AI Support Chat, Multi-Agent AI Planner (`Discovery`/`Scout`/`RouteOptimizer`/`Weather`/`PlannerJob`), and `OPTIMIZE_DAY` edits |

---

## Screenshots Showcase

Real rendered views captured from the booted **iOS Simulator (`iPhone 18 Pro Max`)**, **Nomadix Web Client (`/web`)**, and **Admin Back-Office Console (`/admin`)** (`docs/screenshots/*.png`):

### Mobile Application (`./client` — Expo SDK 58 / React Native 0.88.2)

| Onboarding Showcase | Traveler Profile & Real Check-ins | Mobile Plan Detail (`iOS Simulator`) |
| :---: | :---: | :---: |
| ![Nomadix Mobile Onboarding](docs/screenshots/mobile-onboarding.png) | ![Nomadix Mobile Profile](docs/screenshots/mobile-profile.png) | ![Nomadix Mobile Plan Detail](docs/screenshots/mobile-plan-detail.png) |

### Customer Web Experience (`/web`)

| Welcome & Authentication | Explore · Plans Feed (`Plans \| Locate`) |
| :---: | :---: |
| ![Nomadix Web Login](docs/screenshots/web-login.png) | ![Nomadix Web Explore Plans](docs/screenshots/web-explore.png) |
| **Explore · Locate Landmarks & Favorites** | **Perfectionist AI Plan & Concierge Survival Kit** |
| ![Nomadix Web Locate](docs/screenshots/web-locate.png) | ![Nomadix Web Plan Detail](docs/screenshots/web-plan-detail.png) |
| **Collision-Free SVG Route Map (`VI`)** | **Vietnamese (`VI`) Flights & Auth (`VI ↔ EN`)** |
| ![Nomadix Web SVG Map](docs/screenshots/web-plan-svg-map.png) | ![Nomadix Web Flights VI](docs/screenshots/web-flights.png) |
| **Sign-In (`EN`)** | **Sign-In (`VI`)** |
| ![Nomadix Web Login EN](docs/screenshots/web-login.png) | ![Nomadix Web Login VI](docs/screenshots/web-login-vi.png) |
| **Global Flights Discovery (Duffel NDC)** | **Global Hotels Discovery (Nuitée & Curated)** |
| ![Nomadix Web Flights](docs/screenshots/web-flights.png) | ![Nomadix Web Hotels](docs/screenshots/web-hotels.png) |
| **Duffel Post-Booking Date Change & Cost Breakdown** | |
| ![Nomadix Post-Booking Change](docs/screenshots/web-postbooking-change.png) | |

### Nomadix Back-Office & Customer Operations (`/admin`)

| Omnichannel Support Inbox | Refunds & Financial Ledger | Trust, Safety & Account Sanctions |
| :---: | :---: | :---: |
| ![Admin Support Inbox](docs/screenshots/admin-support-inbox.png) | ![Admin Refunds Ledger](docs/screenshots/admin-refunds-ledger.png) | ![Admin Safety & Sanctions](docs/screenshots/admin-safety-sanctions.png) |

---

## Core Architecture & Engineering Highlights

### 1. Multi-Pass Perfectionist AI Planner & `Plans | Locate` Explore
- **5-Agent Perfectionist Engine & Concierge Enrichment:** Expands research up to `36` diverse geo-fenced stops (`<= 45km` from geocoded city center), applies high-token Gemini 2.5 reasoning (`16k–24k` output tokens + `thinkingBudget`), audits schedules against a **15-Rule Critic** (dietary rules, `openingHours` windows, 100% `mustInclude` preservation, backtracking prevention) across up to **4 auto-repair passes**, estimates per-leg local ride fares, and appends a destination **`Survival Kit`** (`Transit`, `Cash & SIM`, scam alerts, rainy-day indoor fallbacks & smart packing list).
- **Non-Blocking Async Planner Queue:** `POST /api/v1/places/multi-agent-plan/jobs` returns `202` immediately while Web & Mobile poll `GET .../jobs/:jobId` with live stage telemetry—eliminating reverse-proxy timeouts during deep planning passes.
- **Explore `Plans | Locate` & Favorite Places (`user_favorite_places`):** Separates community travel blueprints (`Plans`) from global landmark discovery (`Locate`); clicking any blueprint photo or landmark opens `LocationDetailModal` (`Community Photo` priority → Wikipedia/`Locate` fallback), syncing saved plans & favorite stops directly into Profile and Step 1/Step 4 of the Trip Wizard.
- **Zero-Default-Leakage Privacy (`PUBLIC_BLUEPRINT_WITH_PHOTOS`):** Private trips, personal notes, and expense ledgers never leak when publishing reusable community blueprints; collaborators operate under simplified strict RBAC (**`OWNER`** vs **`USER`**) with live stop/packing updates synced via **Socket.IO**, feeding interactive Mapbox GL route maps.

### 2. Global Flight & Hotel Commerce (Duffel NDC + Nuitée)
- **Live NDC Flight Search & Order Issuance:** Searches real carrier offers (`SGN -> HAN`, international corridors, 186+ curated airports + live Duffel Places API), issues real Duffel Air Orders (`off_...` → `ord_...` PNR), and records full `providerPrice`, `fxRateApplied`, `conditionsSnapshot`, `sliceIds`, and `passengerIds`.
- **Hotel Discovery & Stays Voucher Lifecycle:** Supports destination & vibe filtering, gallery preview, guest reviews, voucher generation, and Back-Office refund escalation (`HOTEL_REFUND_REQUEST`).
- **VNPay 2.1.0 & PCI-DSS Card Vault:** Full VNPay HMAC-SHA512 checkout + refund dispatch (`vnp_Command=refund`) alongside encrypted/tokenized card storage in PostgreSQL (`user_payment_cards` & `payment_receipts`).

### 3. Production Duffel Post-Booking Engine (Flow A / B / C)
- **Strict State Machine (`BOOKED` → `CANCEL_QUOTED` / `CHANGE_REQUESTED` / `AIRLINE_CHANGE_PENDING` → `PROCESSING_CONFIRM` → `CHANGED` / `CANCELLED_REFUND_PENDING` → `REFUNDED` / `VOUCHER_ISSUED` / `MANUAL_REVIEW`).**
- **Flow A — Two-Step Cancel & Refund (`Quote → Confirm`):** Computes live Duffel cancellation quotes (`refund_amount`, `refund_to`, countdown `expires_at`), tracks Nomadix Merchant Balance settlement vs. VNPay/Card refund disbursement, and prevents duplicate clicks via idempotency keys.
- **Flow B — Three-Step Payment-First Flight Date Change (`Request → Select Offer → Pay & Confirm`):** Displays a transparent 4-line cost breakdown (**Fare Difference** + **Airline Penalty** + **Nomadix Service Fee** + **New Ticket Total**), collects incremental payment before calling Duffel `order_changes/confirm`, voids payment if an offer expires mid-checkout, and warns travelers to re-verify ancillaries.
- **Flow C — Signed Airline-Initiated Change Webhooks:** Verifies `X-Duffel-Signature` (`HMAC-SHA256`), deduplicates `webhook_event_id`, locks voluntary paid cancellation, and surfaces priority options (**Accept Schedule**, **Request Alternative**, or **Involuntary Refund**).

### 4. Omnichannel Support, Financial Ledger & Trust/Safety Back-Office (`/admin`)
- **AI Support & Omnichannel Escalation:** Traveler help center routes FAQs, Support Tickets, Split-PNR (`1 passenger / 1 leg`) requests, and fallback `MANUAL_REVIEW` booking failures directly into the real-time Agent Support Inbox (`Socket.IO`).
- **Internal Financial Ledger (`booking_financial_ledger` & `booking_post_events`):** Separates Duffel provider cost, customer VND charge, FX rate applied, service markup fee, and gateway fee so finance operators approve & dispatch VNPay/Card/Voucher refunds without ledger drift.
- **Trust & Safety Moderation:** Social Feed & Explore Blueprint reports (`POST`, `BLUEPRINT`) flow into an actionable moderation queue supporting `DISMISS`, `REMOVE_CONTENT`, `RESTRICT_SOCIAL`, `ACCOUNT_BAN`, and `RESTORE_ACCESS`.

---

## Polyglot Persistence Architecture

```
+-----------------------------+     +-----------------------------+     +-----------------------------+
| Mobile Client (Expo 58 RN)  |     |   Web App (React 19 Vite)   |     |   Back-Office (/admin)      |
+--------------+--------------+     +--------------+--------------+     +--------------+--------------+
               |                                   |                                   |
               +-----------------------------------+-----------------------------------+
                                                   |
                                    HTTPS REST & Socket.IO (TLS)
                                                   v
                        +-----------------------------------------------------+
                        |  Nomadix API Server (Node.js / Express / Port 5001) |
                        |  Flights · Hotels · Post-Booking · Payments · Ops   |
                        +---+---------------------+---------------------+-----+
                            |                     |                     |
         +------------------+--+       +----------+----------+       +--+------------------+
         |  PostgreSQL 16 (3NF)|       |  MongoDB Atlas      |       |  Redis 7 & R2       |
         |  Users, Bookings,   |       |  Itineraries, Chat, |       |  Rate Limits, Cache |
         |  Financial Ledger,  |       |  Social Feed,       |       |  & Cloudflare R2    |
         |  Post-Booking Audit |       |  Support & Reports  |       |  Media Storage      |
         +---------------------+       +---------------------+       +---------------------+
```

---

## Engineering & Academic Documentation (`docs/product-engineering/`)

Full Product & Systems Engineering documentation organized following IEEE/BCS undergraduate computing standards:

| Phase | Document | Coverage |
| :---: | :--- | :--- |
| **Index** | [`docs/product-engineering/README.md`](./docs/product-engineering/README.md) | Master documentation map & traceability |
| **01 · Ideation** | [`01-project-charter.md`](./docs/product-engineering/01-ideation-and-discovery/01-project-charter.md) | Project scope, objectives, stakeholders, risk log |
| **01 · Ideation** | [`02-business-case-and-feasibility.md`](./docs/product-engineering/01-ideation-and-discovery/02-business-case-and-feasibility.md) | Market gap, technical/financial feasibility |
| **01 · Ideation** | [`03-user-research-and-journey-map.md`](./docs/product-engineering/01-ideation-and-discovery/03-user-research-and-journey-map.md) | Group traveler personas, empathy & journey maps |
| **01 · Ideation** | [`04-poc-report.md`](./docs/product-engineering/01-ideation-and-discovery/04-poc-report.md) | Polyglot DB, Socket.IO & AI Planner validation |
| **02 · Product** | [`01-prd.md`](./docs/product-engineering/02-product-definition/01-prd.md) | Privacy-First core rules, commerce & AI requirements |
| **02 · Product** | [`02-brd-and-srs.md`](./docs/product-engineering/02-product-definition/02-brd-and-srs.md) | IEEE-830 functional/NFR specification |
| **02 · Product** | [`03-user-stories-and-acceptance-criteria.md`](./docs/product-engineering/02-product-definition/03-user-stories-and-acceptance-criteria.md) | Given-When-Then stories across all modules |
| **03 · UX / UI** | [`01-information-architecture-and-user-flows.md`](./docs/product-engineering/03-ux-ui-design/01-information-architecture-and-user-flows.md) | Navigation hierarchy & booking/planning flows |
| **03 · UX / UI** | [`02-wireframes-and-prototype-spec.md`](./docs/product-engineering/03-ux-ui-design/02-wireframes-and-prototype-spec.md) | High-contrast wireframe & layout specifications |
| **03 · UX / UI** | [`03-design-system-and-ui-style-guide.md`](./docs/product-engineering/03-ux-ui-design/03-design-system-and-ui-style-guide.md) | Light/Dark Obsidian palette & component tokens |
| **04 · System** | [`01-sad-hld-c4-model.md`](./docs/product-engineering/04-system-and-technical-design/01-sad-hld-c4-model.md) | C4 Context, Container & Component diagrams |
| **04 · System** | [`02-sad-hld-4-plus-1-views.md`](./docs/product-engineering/04-system-and-technical-design/02-sad-hld-4-plus-1-views.md) | Kruchten 4+1 Architectural Views |

---

## Tech Stack

- **Backend API & Ops Console:** Node.js 22 LTS, Express 4.19+, Socket.IO, PostgreSQL 16 (`knex`), MongoDB (`mongoose`), Redis, Helmet, Express-Rate-Limit, Zod/Joi validation, Duffel API v2, Nuitée Hotels, VNPay 2.1.0 (`HMAC-SHA512`), Cloudflare R2 (`S3`).
- **Web Application (`/web`):** React 19, Vite 6, TypeScript, Zustand, React Router, Mapbox GL / interactive vector maps, Tailwind CSS, Vitest + React Testing Library.
- **Mobile Application (`/client`):** Expo SDK 58, React Native 0.88.2, React 19.3, Zustand, AsyncStorage, Jest + React Native Testing Library.

---

## Local Development & Verification

### 1. Environment Configuration
Create `.env` files inside `server/`, `web/`, and `client/` from their respective examples (never commit `.env` secrets to Git). Key server variables include `DATABASE_URL`, `MONGODB_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `GEMINI_API_KEY`, `DUFFEL_API_TOKEN`, `DUFFEL_WEBHOOK_SECRET`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `ADMIN_CONSOLE_PASSCODE`, and `MAPBOX_ACCESS_TOKEN`.

### 2. Run Backend, Web & Mobile Locally
```bash
# Terminal 1 — Backend API & Admin Back-Office (http://localhost:5001/admin)
cd server && npm install && npm run migrate:latest && npm run dev

# Terminal 2 — Web Client (http://localhost:5173)
cd web && npm install && npm run dev

# Terminal 3 — Mobile App (Expo Dev Server)
cd client && npm install && npx expo start
```

### 3. Automated CI & Test Suites (GitHub Actions: `backend-test` · `client-test` · `web-test`)
```bash
# Backend Jest CI Suite (deterministic external mocks, Security, AI Planner, Post-Booking, VNPay, Ledger & Doc Integrity)
cd server && npx jest --runInBand --no-coverage --forceExit --testPathIgnorePatterns="(live\.test\.js|database\.real\.connection\.test\.js)"

# Web Vitest Suite, TypeScript Check & Production Build
cd web && npx tsc --noEmit && npx vitest run && npm run build

# Mobile Full React Native Jest Suite
cd client && npx jest --maxWorkers=2 --no-coverage --forceExit
```

| Test Layer | Runner | Verified `TD-186` Baseline |
| :--- | :--- | :--- |
| **Backend (`server/`)** | Jest (`npx jest --runInBand --no-coverage --forceExit`) | **133/133 CI Suites (449/449 Tests PASS)** *(137 total incl. live DB/Duffel suites)* — Security, 15-Rule Bilingual AI Planner, `OWNER`/`USER` RBAC + Real-Time Sync, 7-Category 21-Guide Bilingual KB/AI Support, Firebase/SMS Locale, Locate Preview Enrichment, Post-Booking Flow A/B/C, VNPay Refund, Ledger & Doc Integrity |
| **Web (`web/`)** | Vitest + `tsc` + Vite Build | **32/32 Test Files (122/122 Tests PASS)** · 0 TS Errors · `vite build` Clean |
| **Mobile (`client/`)** | Jest (React Native preset) | **237/237 Suites (860/860 Tests PASS)** — 100% Green Full Suite (Strict Zero-English VI UI Audit, 881-Key EN/VI Parity, Timezone-Safe Calendar, Dining Stop Ticks, Reference Costs, `OWNER`/`USER` RBAC, `Plans \| Locate`, AI Planner, Post-Booking, Profile & Check-ins) |

---

## Author

- **Student:** Nguyen Van Duc — University of Greenwich (BSc Hons Computing Final Year Project)
- **License:** Academic & Portfolio Demonstration License
