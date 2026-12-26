# AGENTS.md — Nomadix Multi-Agent Workspace Guide

This repository uses both **Google Antigravity (`agy` / Gemini)** and **OpenAI Codex / GPT** (`AGENTS.md` standard).

## 1. Mandatory XP, TDD & Memory Bank Protocol
Always treat [`GEMINI.md`](GEMINI.md) as the authoritative engineering protocol before making any edit:
1. **Context Loading:** Read `memory-bank/systemPatterns.md` and the latest entries in `memory-bank/activeContext.md` before starting any task.
2. **Plan Before Code:** Output a concise plan (files to create/modify + failing tests to write first) and **stop and wait for `Approved`** from the Navigator before writing implementation code.
3. **Strict TDD (`Red-Green-Refactor`):** Write failing tests first (RED), confirm failure, write minimal code to pass (GREEN), then refactor cleanly.
4. **Memory Bank Sync:** After every completed task or RED→GREEN transition, update `memory-bank/activeContext.md` and `memory-bank/progress.md`.

## 2. Monorepo Structure & Verification Commands
* `server/` — Node.js / Express modular monolith (PostgreSQL + MongoDB + Redis + Multi-Agent Planner)
  * Targeted or CI tests: `cd server && npx jest --testPathIgnorePatterns="(live\.test\.js|database\.real\.connection\.test\.js)" --no-coverage`
* `web/` — React + TypeScript + Vite web application
  * Typecheck, tests & build: `cd web && npx tsc --noEmit && npx vitest run && npm run build`
* `client/` — Expo React Native mobile client
  * Unit/component tests: `cd client && npx jest --no-coverage`

## 3. Operational Guardrails
* **Port `5001` Rule:** Never leave a background `node src/server.js` or test server listening on port `5001` when handing back control; always stop temporary test servers before finishing your turn.
* **Dual Git Remotes:** Push to both `origin` (`main`) and the primary Render deployment remote `greenwich` (`main`). Commit cleanly on `main` and cherry-pick cleanly onto `greenwich/main` via a temporary `git worktree` — **never** run `git push --force`.
* **AGY Gemini + Codex GPT Parallel Workflow:** Never edit the **same file** concurrently across two agents in one working tree. Assign clear roles (for example, Driver on feature implementation vs Reviewer/Auditor on `git diff`) or run parallel work in an isolated `git worktree` and sync outcomes through `memory-bank/`.
