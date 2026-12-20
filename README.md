# NOMADIX — Privacy-First Collaborative Travel Planning, Booking & Post-Booking Platform

**Release `TD-165` · University of Greenwich — BSc (Hons) Computing Final Year Project**

Nomadix is a full-stack, cross-platform travel ecosystem (**Mobile App · Web App · Omnichannel Back-Office**) uniting Privacy-First collaborative itinerary planning, multi-agent AI trip generation, real-time Duffel NDC flight & Nuitée hotel commerce, VNPay 2.1.0 + Tokenized Card payments, automated Post-Booking refunds/date-changes, and omnichannel Customer Operations.

| Surface | Technology & Host | Live Endpoint / Access |
| :--- | :--- | :--- |
| **Web Application** | React 19 · Vite 6 · Tailwind CSS (Render Static) | `https://nomadix-web.onrender.com` |
| **Backend REST & WebSocket API** | Node.js · Express 4 · Socket.IO (Render Docker) | `https://nomadix-api-yz9y.onrender.com` |
| **Admin Back-Office Console** | Omnichannel Ops · Financial Ledger · Trust & Safety | `https://nomadix-api-yz9y.onrender.com/admin` |
| **Duffel Signed Webhook Receiver** | HMAC-SHA256 Verified (`order.airline_initiated_change`) | `https://nomadix-api-yz9y.onrender.com/api/v1/webhooks/duffel` |
| **Mobile Application** | Expo SDK 58 · React Native 0.88 · Zustand | iOS / Android via Expo Go (`./client`) |

> **Engineering & Academic Dossier:** See the full 4-Phase Software Product Engineering documentation in [`docs/product-engineering/README.md`](./docs/product-engineering/README.md).

---

## Screenshots Showcase

Real rendered views captured from the Nomadix Web client and Admin Back-Office console (`docs/screenshots/*.png`):

### Customer Web Experience (`/web`)

| Welcome & Authentication | Privacy-First Explore Feed |
| :---: | :---: |
| ![Nomadix Web Login](docs/screenshots/web-login.png) | ![Nomadix Web Explore](docs/screenshots/web-explore.png) |
| **Global Flights Discovery (Duffel NDC)** | **Global Hotels Discovery (Nuitée & Curated)** |
| ![Nomadix Web Flights](docs/screenshots/web-flights.png) | ![Nomadix Web Hotels](docs/screenshots/web-hotels.png) |
| **Collaborative Route Planner & Map** | **Duffel Post-Booking Date Change & Cost Breakdown** |
| ![Nomadix Web Plan Detail](docs/screenshots/web-plan-detail.png) | ![Nomadix Post-Booking Change](docs/screenshots/web-postbooking-change.png) |

### Nomadix Back-Office & Customer Operations (`/admin`)

| Omnichannel Support Inbox | Refunds & Financial Ledger | Trust, Safety & Account Sanctions |
| :---: | :---: | :---: |
| ![Admin Support Inbox](docs/screenshots/admin-support-inbox.png) | ![Admin Refunds Ledger](docs/screenshots/admin-refunds-ledger.png) | ![Admin Safety & Sanctions](docs/screenshots/admin-safety-sanctions.png) |

---

## Core Architecture & Engineering Highlights

### 1. Privacy-First Collaborative Planning & 5-Agent Open-World AI Planner
- **Worldwide Destination Coverage:** Open-World Trip Wizard generates structured day-by-day itineraries for any city globally (not restricted to a fixed city list), combining curated attractions, OpenTripMap/Nominatim geocoding, and deterministic route ordering.
- **5-Agent Pipeline:** Dedicated coordinator, geo-mapper, scheduler, budget/hotel recommender, and validator agents produce time-slotted itineraries rendered on interactive Mapbox / vector route maps with distance & drive/walk estimates.
- **Zero-Default-Leakage Privacy (`PUBLIC_BLUEPRINT_WITH_PHOTOS`):** Private trips, personal notes, and expense ledgers never leak when publishing reusable community blueprints; collaborators operate under strict RBAC (`OWNER`, `EDITOR`, `VIEWER`) synced live via **Socket.IO**.

### 2. Global Flight & Hotel Commerce (Duffel NDC + Nuitée)
- **Live NDC Flight Search & Order Issuance:** Searches real carrier offers (`SGN -> HAN`, international corridors, 186+ curated airports + live Duffel Places API), issues real Duffel Air Orders (`off_...` → `ord_...` PNR), and records full `providerPrice`, `fxRateApplied`, `conditionsSnapshot`, `sliceIds`, and `passengerIds`.
- **Hotel Discovery & Stays Voucher Lifecycle:** Supports destination & vibe filtering, gallery preview, guest reviews, voucher generation, and Back-Office refund escalation (`HOTEL_REFUND_REQUEST`).
- **VNPay 2.1.0 & PCI-DSS Card Vault:** Full VNPay HMAC-SHA512 checkout + refund dispatch (`vnp_Command=refund`) alongside encrypted/tokenized card storage in PostgreSQL (`user_payment_cards` & `payment_receipts`).

### 3. Production Duffel Post-Booking Engine (Flow A / B / C)
- **Strict State Machine (`BOOKED` → `CANCEL_QUOTED` / `CHANGE_REQUESTED` / `AIRLINE_CHANGE_PENDING` → `PROCESSING_CONFIRM` → `CHANGED` / `CANCELLED_REFUND_PENDING` → `REFUNDED` / `VOUCHER_ISSUED` / `MANUAL_REVIEW`).**
- **Flow A — Two-Step Cancel & Refund (`Quote → Confirm`):** Computes live Duffel cancellation quotes (`refund_amount`, `refund_to`, countdown `expires_at`), tracks Nomadix Merchant Balance settlement vs. VNPay/Card refund disbursement, and detects duplicate clicks via idempotency keys.
- **Flow B — Three-Step Payment-First Flight Date Change (`Request → Select Offer → Pay & Confirm`):** Requests live slice change offers from Duffel and displays a transparent 4-line cost breakdown (**Fare Difference** + **Airline Penalty** + **Nomadix Service Fee** + **New Ticket Total**), collects incremental payment before calling Duffel `order_changes/confirm`, voids payment if an offer expires mid-checkout, and warns travelers to re-verify ancillaries (baggage, seats, meals).
- **Flow C — Signed Airline-Initiated Change Webhooks:** Verifies `X-Duffel-Signature` (`HMAC-SHA256`), deduplicates `webhook_event_id`, automatically locks voluntary paid cancellation, and surfaces priority options (**Accept Schedule**, **Request Alternative**, or **Involuntary Refund**).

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

- **Backend API & Ops Console:** Node.js, Express 4.19+, Socket.IO, PostgreSQL 16 (`knex`), MongoDB (`mongoose`), Redis, Helmet, Express-Rate-Limit, Zod/Joi validation, Duffel API v2, Nuitée Hotels, VNPay 2.1.0 (`HMAC-SHA512`), Cloudflare R2 (`S3`).
- **Web Application (`/web`):** React 19, Vite 6, TypeScript, Zustand, React Router, Mapbox GL / interactive vector maps, Tailwind CSS, Vitest + React Testing Library.
- **Mobile Application (`/client`):** Expo SDK 58, React Native 0.88.2, React 19.3, Zustand, AsyncStorage, Jest + React Native Testing Library.

---

## Local Development & Verification

### 1. Environment Configuration
Create `.env` files inside `server/`, `web/`, and `client/` from their respective examples (never commit `.env` secrets to Git). Key server variables include `DATABASE_URL`, `MONGODB_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `DUFFEL_API_TOKEN`, `DUFFEL_WEBHOOK_SECRET`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `ADMIN_CONSOLE_PASSCODE`, and `MAPBOX_ACCESS_TOKEN`.

### 2. Run Backend, Web & Mobile Locally
```bash
# Terminal 1 — Backend API & Admin Back-Office (http://localhost:5001/admin)
cd server && npm install && npm run migrate:latest && npm run dev

# Terminal 2 — Web Client (http://localhost:5173)
cd web && npm install && npm run dev

# Terminal 3 — Mobile App (Expo Dev Server)
cd client && npm install && npx expo start
```

### 3. Automated Test Suites
```bash
# Backend Jest Suite (API, Post-Booking State Machine, VNPay, Security, Doc Integrity)
cd server && npx jest --forceExit

# Web Vitest Suite & Production Build
cd web && npx vitest run && npx tsc --noEmit && npm run build

# Mobile Targeted Post-Booking & Support Jest Suites
cd client && npx jest tests/components/TicketSupportPostBooking.test.js tests/components/TicketSupportAndRefund.test.js
```

| Test Layer | Runner | Verified Baseline |
| :--- | :--- | :--- |
| **Backend (`server/`)** | Jest (`npx jest --forceExit`) | **123/123 Suites (412/412 Tests PASS)** — Security, Duffel Post-Booking Flow A/B/C, VNPay Refund, Ledger & Doc Integrity |
| **Web (`web/`)** | Vitest + `tsc` + Vite Build | **23/23 Test Files (85/85 Tests PASS)** · 0 TS Errors · `vite build` Clean |
| **Mobile (`client/`)** | Jest (React Native preset) | **2/2 Targeted Post-Booking & Support Suites (8/8 Tests PASS)** (`TicketSupportPostBooking`, `TicketSupportAndRefund`) |

---

## Author

- **Student:** Nguyen Van Duc — University of Greenwich (BSc Hons Computing Final Year Project)
- **License:** Academic & Portfolio Demonstration License
