# 04 — 10-Day Execution Plan (Dec 12 – Dec 22, 2026)

> **Hard Deadline:** **December 22, 2026, at 12:00 PM PST** (**December 23, 1:30 AM IST**)  
> **Golden Rule:** Freeze new features by **End of Day 7 (Dec 19)**. Days 8–10 are strictly for polish, Marketplace listing, YouTube demo recording, and Devpost submission.

---

## Day-by-Day Sprint Schedule

### **Day 1 (Dec 12) — Setup, Auth & Forge Hello World**
- [ ] Register on the **Codegeist 2026** Devpost page.
- [ ] Create free **Atlassian Cloud Developer Site** (Jira + Confluence + Rovo enabled).
- [ ] Install Forge CLI (`npm install -g @forge/cli`), run `forge login`, and `forge create` (UI Kit Jira Issue Panel template).
- [ ] Seed demo workspace on your dev site: 1 Jira Project (`SHIP`), 1 Epic, 5 realistic Software Team issues, and 2 Confluence ADR/Spec pages linked to the issues.
- **Exit Criteria:** `forge deploy` + `forge install` works on your dev site.

### **Day 2 (Dec 13) — Context Compiler & Teamwork Graph**
- [ ] Implement `src/services/contextCompiler.js` using `api.asUser().requestTeamworkGraph(...)` + Jira/Confluence REST fallback.
- [ ] Test Teamwork Graph queries in `https://<site>.atlassian.net/gateway/api/graphql/twg`.
- [ ] Build the deterministic **Context Completeness Score (0–100)** + Acceptance Criteria parser.
- **Exit Criteria:** Given `SHIP-1`, backend returns a complete structured AI Build Brief JSON.

### **Day 3 (Dec 14) — `rovo:mcp` Server & 5 MCP Tools**
- [ ] Configure `app.rovo` and `rovo:mcp` in `manifest.yml`.
- [ ] Implement the 5 action handlers: `get-issue-build-context`, `list-sprint-ready-issues`, `check-adr-compliance`, `analyze-code-diff`, `verify-ship-readiness`.
- [ ] Connect your Forge MCP server (`https://mcp.atlassian.com/forge/<appId>`) to **Rovo Studio** or an external MCP client and test all 5 tools end-to-end.
- **Exit Criteria:** External/Studio AI agent calls `get-issue-build-context("SHIP-1")` and `verify-ship-readiness(...)` live.

### **Day 4 (Dec 15) — `rovo:agent` ("ShipGate Reviewer")**
- [ ] Write `prompts/shipgate-reviewer.md` with crisp persona, guardrails, and step-by-step audit instructions.
- [ ] Wire `rovo:agent` to the 4 shared actions + `conversationStarters`.
- [ ] Test Rovo Agent inside Jira & Confluence chat on `SHIP-1` through `SHIP-5`.
- **Exit Criteria:** Rovo Agent accurately spots missing ACs and evaluates ADR compliance.

### **Day 5 (Dec 16) — Jira Issue Panel UI (`jira:issuePanel`)**
- [ ] Build clean UI Kit `issue-panel.jsx`:
  - Context Completeness & Ship Confidence progress/lozenge badges (`READY TO SHIP`, `NEEDS REVIEW`, `BLOCKED`).
  - One-click **"Compile Context"** & **"Copy AI Build Brief"** buttons.
  - Acceptance Criteria verification checklist + ADR compliance flags + Audit trail.
- **Exit Criteria:** Calling `verify_ship_readiness` via MCP immediately reflects in the Jira Issue Panel upon refresh.

### **Day 6 (Dec 17) — Sprint Release Confidence Board (`jira:projectPage`)**
- [ ] Build `project-board.jsx` showing all tracked project issues, Context Score, Ship Confidence Score, Gate Status, and summary metrics (% Ready to Ship).
- [ ] Add **"Run Sprint Audit"** button to batch-evaluate issues.
- **Exit Criteria:** Full project-level release confidence view works smoothly.

### **Day 7 (Dec 18) — End-to-End Integration & Marketplace Submission (Stretch)**
- [ ] Add **SpecDrift** indicator (bonus polish if time permits).
- [ ] Prepare Marketplace listing assets (App Icon, 3–4 crisp screenshots, Privacy Policy URL, Support URL) and submit to **Atlassian Marketplace** if targeting the *Best Marketplace Published App* bonus.
- [ ] **FEATURE FREEZE AT END OF DAY 7.**

### **Day 8 (Dec 19) — Bug Bash, Clean Install Test & Judge Flow**
- [ ] Create a **brand-new clean Atlassian test site** (or test project) and install via your **Forge App Installation Link** (`forge install` / distribution link) to verify zero-config onboarding.
- [ ] Verify every permission scope is minimal and documented.
- [ ] Write **Setup & Testing Instructions** so a judge can test in < 3 minutes.

### **Day 9 (Dec 20) — Record & Edit < 5-Minute YouTube Demo**
- [ ] Record 1080p screen capture following `05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md`.
- [ ] Keep runtime **3:45 – 4:30** (strictly under 5:00).
- [ ] Add clean voiceover (English) + captions/subtitles; no copyrighted music.
- [ ] Upload to YouTube as **Public**.

### **Day 10 (Dec 21 – Dec 22 Morning) — Final Devpost Submission**
- [ ] Fill out Devpost project page (track: **Apps for Software Teams**, bonus categories selected).
- [ ] Double-check Forge Installation Link, YouTube link, GitHub/docs if applicable, and Testing Instructions.
- [ ] **Submit at least 12 hours before deadline** (by Dec 21 night / Dec 22 morning IST) to avoid last-minute Devpost upload glitches.
