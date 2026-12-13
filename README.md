# ShipGate — AI Context Compiler & Release Confidence Gate for Atlassian

> **"Build with Context. Ship with Confidence."**  
> Built 100% natively on **Atlassian Forge** (`nodejs22.x` · **Runs on Atlassian** eligible · Zero external servers / zero egress) for **Atlassian Codegeist 2026**.

[![Atlassian Forge](https://img.shields.io/badge/Platform-Atlassian%20Forge%20(Node%2022)-0052CC?style=flat-square&logo=atlassian)](https://developer.atlassian.com/platform/forge/)
[![Runs on Atlassian](https://img.shields.io/badge/Architecture-Runs%20on%20Atlassian-36B37E?style=flat-square)](PRIVACY.md)
[![MCP Enabled](https://img.shields.io/badge/MCP-rovo%3Amcp%20%2B%20rovo%3Askill-6554C0?style=flat-square)](manifest.yml)
[![Tests](https://img.shields.io/badge/Unit%20Tests-11%2F11%20Passing-2EA44F?style=flat-square)](tests/scoring.test.js)
[![Codegeist 2026](https://img.shields.io/badge/Codegeist-2026-FF5630?style=flat-square)](https://codegeist2026.devpost.com)

---

### One-Click Forge Installation (Production v2.0.0)

Install **ShipGate** directly onto any Atlassian Cloud site (Jira + Confluence):

👉 **[Install ShipGate on Atlassian Cloud](https://developer.atlassian.com/console/install/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd?signature=AYABeGLg8jElhXlHFhtfc8iAEKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBPjRzTK7uzneurKBRBmHMfAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGwe2Nkz6PpYkwaTrAIBEIA7paKnJKeaDsJ9kFZPXSjs92B66aqzgF0QM%2BnfuNigUCy1xtgJTh8%2Fbq0xb66M0IxemLaP9lf7iVJy%2FzYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN7ko4wqVSmJmtPlSdPgBwAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMbsaCdpbTCByUXeK8AgEQgDvpMjY%2B3dAeI2di1ZZxBIWojwV41Kcs012dmKMGQNSgBve5tJ52mpWxQnIOQ9308Ie9BPAMo47BllIC9wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATerbegHcD8h%2B3EQEDgfBhcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxMG8DWfUr%2FxZCH0ekCARCAO8en7Q2XmCdoU2iV5QzYQA7Mxf7Sk3mY4sLl1AKJnTE%2BkqVTgd39Xu8pDuxjuJEi15Id46B8LdYdD8HOAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGvG4O2Lh5uXf%2FonVB%2BUDcz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKh5RZ3jLoYMgPBvCJcoQ8DmqaC6wx6pgoQ%2B%2BgNwQxni0BI8BGruUahVlTt06QDcy9xvK%2B6vKnH%2BiMzzu6Zk%2FeWFLE%3D&product=jira&product=confluence)**

---

## Why ShipGate?

AI coding assistants write code faster than ever—but **engineering teams are shipping with less confidence** because of two broken handoffs:

1. **The Context Gap ("Garbage Context In"):** Critical rules live scattered across Jira tickets, parent Epics, blocking issues, and linked Confluence Architecture Decision Records (ADRs). Developers paste half a ticket into an IDE, and AI generates code that violates architectural guardrails or misses Acceptance Criteria.
2. **The Confidence Black Hole ("Blind Shipping"):** After implementation, Tech Leads and PMs lack a structured, auditable gate confirming every Acceptance Criterion was met, linked ADRs were respected, and specifications didn't drift mid-sprint.

**ShipGate closes the entire loop inside Atlassian:**
1. **Build with Context:** Traverses the **Teamwork Graph** + Jira/Confluence APIs to compile an **AI-Ready Implementation Brief** and expose it directly to coding agents via **`rovo:mcp`** and **`rovo:skill`**.
2. **Ship with Confidence:** Analyzes git diffs for ADR & security hygiene (`SEC-LOCALSTORAGE`, hardcoded secrets, disabled TLS, `eval`), verifies Acceptance Criteria, automatically posts a **Gate Report comment & `shipgate-*` label** onto Jira, watches for **SpecDrift** via Forge triggers, and rolls everything up into a visual **Sprint Release Confidence Board**.

---

## Architecture

```mermaid
flowchart LR
    subgraph Atlassian["Atlassian Cloud (Runs on Atlassian)"]
        UI1["Jira Issue Panel\n(jira:issuePanel)"]
        UI2["Sprint Confidence Board\n(jira:projectPage)"]
        Rovo["ShipGate Reviewer\n(rovo:agent + rovo:skill)"]
        Trig["SpecDrift Listener\n(avi:jira & confluence triggers)"]
        Backend["Forge Serverless Backend (Node 22)\nContext Compiler · Scorer · Diff Analyzer"]
        TWG["Teamwork Graph API\n& Jira/Confluence REST"]
        KVS["Forge KVS Storage\n(State, Audit Trail, Page Index)"]
    end

    IDE["External / Studio AI Agents\n(Cursor, Claude, Rovo Studio)"]

    UI1 --> Backend
    UI2 --> Backend
    Rovo --> Backend
    Trig --> KVS
    Backend <--> TWG
    Backend <--> KVS
    IDE <-->|"rovo:mcp (5 Tools)"| Backend
```

---

## Live Screenshots

### Sprint Release Confidence Board & Rovo Chat (`ShipGate Reviewer`)
![ShipGate Sprint Release Confidence Board and Rovo Chat](docs/screenshots/release-board-and-rovo.png)

### Rovo Studio (`rovo:skill` — `shipgate-context-skill`)
![ShipGate Rovo Skill in Rovo Studio](docs/screenshots/rovo-studio-skill.png)

---

## Core Features & Forge Modules

| Capability | Forge Module / API | What It Does |
| :--- | :--- | :--- |
| **MCP Tool Server** | `rovo:mcp` | Exposes 5 structured tools to Rovo Studio and external MCP clients (`https://mcp.atlassian.com/forge/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd`) |
| **Rovo Agent** | `rovo:agent` (`ShipGate Reviewer`) | Audits issue readiness, checks ADR compliance, verifies release confidence, and triages sprints in Rovo Chat |
| **Reusable Rovo Skill** | `rovo:skill` (`shipgate-context-skill`) | Attached to `ShipGate Reviewer` (`skills: [shipgate-context-skill]`) and packaged in [`SKILL.md`](skills/shipgate-context-skill/SKILL.md) |
| **Teamwork Graph Context** | `asUser().requestTeamworkGraph` | Queries `jiraWorkItemHierarchy`, `jiraWorkItemLinkedExternalPullRequests` (`ExternalPullRequest`), and `confluencePageOwners` with user-scoped ACLs and explicit error logging |
| **Automated SpecDrift** | `trigger` (`avi:jira:updated:issue`, `avi:confluence:updated:page`) | Flags `SPEC DRIFT` and applies a `-20` confidence penalty whenever specs/ADRs change after verification (ignoring noisy status/label updates) |
| **Jira Gate Sync** | `write:jira-work` (`jiraPublisher.js`) | Automatically posts an ADF **ShipGate Release Gate Report** comment and syncs `shipgate-ready` / `shipgate-review` / `shipgate-blocked` labels |
| **Jira Issue Panel** | `jira:issuePanel` (UI Kit 2) | Dual KPI `ProgressBar`s, `TagGroup`, Teamwork Graph lineage view, Copy-Ready IDE MCP Prompt, Git Diff analyzer, and Audit log |
| **Sprint Confidence Board** | `jira:projectPage` (UI Kit 2) | 5 executive KPI cards, `DonutChart` (Gate Breakdown), `BarChart` (Context vs. Confidence), search/gate filters, and batch project scan |

### Exposed Rovo & MCP Tools (5 Actions)

| Tool Key | Verb | Purpose |
| :--- | :---: | :--- |
| `get-issue-build-context` | `GET` | Compiles Jira issue, Acceptance Criteria, parent Epic, Teamwork Graph links, Confluence ADRs, and blockers into an AI Build Brief |
| `list-sprint-ready-issues` | `GET` | Lists up to 25 project issues with their Context Scores, Ship Confidence Scores, Gate Statuses, and SpecDrift flags |
| `check-adr-compliance` | `GET` | Evaluates an implementation summary against extracted normative rules (`must not`, `never`, `must use`) from linked Confluence ADRs |
| `analyze-code-diff` | `GET` | Parses added lines (`+...`) of a unified `git diff` for changed files, test signals, AC coverage, ADR conflicts, and security checks (`SEC-LOCALSTORAGE`, secrets, TLS, `eval`) |
| `verify-ship-readiness` | `UPDATE` | Scores AC evidence + human confirmations + tests + ADR status, saves Gate Status in Forge KVS, and optionally posts a Jira comment & label once confirmed (`postToJira: true`) |

---

## Explainable Scoring Model

ShipGate uses transparent, deterministic scoring defined in [`src/services/scoring.js`](src/services/scoring.js):

- **Context Completeness Score (`0–100`):**
  - `+30` Rich issue description (`> 50` chars)
  - `+30` Explicit Acceptance Criteria bullets, checkboxes, or Given/When/Then rules
  - `+25` Linked Confluence ADR / Spec / PRD discovered via Teamwork Graph or Jira links
  - `+15` Zero unresolved blocking issues (`is blocked by` not Done)
- **Ship Confidence Score (`0–100`):**
  - `30%` Context Completeness (`0.30 × ContextScore`)
  - `35%` Acceptance Criteria coverage (`AC_CoverageRatio × 35`)
  - `20%` Automated unit/integration tests passed (`+20`)
  - `15%` Zero ADR compliance violations (`+15`)
  - `-20` SpecDrift penalty if specs/ADRs changed after verification
- **Gate Thresholds:**
  - `READY TO SHIP`: Confidence `>= 85`, tests passed, zero blockers, zero ADR violations, no SpecDrift
  - `BLOCKED`: Unresolved blockers exist, ADR violation flagged, or confidence `< 60`
  - `NEEDS REVIEW`: Everything else (including active SpecDrift)

---

## Codegeist 2026 Track & Bonus Alignment

| Submission Category | How ShipGate Qualifies |
| :--- | :--- |
| **Apps for Software Teams** *(Main Track)* | Bridges Jira/Confluence context directly to AI coding workflows and gives Tech Leads a live Sprint Release Confidence Board |
| **Best MCP App** *(Bonus)* | Declares `rovo:mcp` (`shipgate-mcp-server`) exposing 5 developer & release-gate tools to Rovo Studio and external MCP clients |
| **Best Agents — Rovo** *(Bonus)* | Ships both `rovo:agent` (`ShipGate Reviewer`) and reusable `rovo:skill` (`shipgate-context-skill`) backed by 5 shared actions |
| **Best Teamwork Graph Integration** *(Bonus)* | Queries `requestTeamworkGraph` (`jiraWorkItem`, `jiraWorkItemLinkedExternalPullRequests`, `search`) with granular `read:graph:*` scopes |

---

## 3-Minute Judge Quickstart & Testing Guide

1. **Install ShipGate:** Open the **[Public Forge Installation Link](https://developer.atlassian.com/console/install/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd?signature=AYABeGLg8jElhXlHFhtfc8iAEKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBPjRzTK7uzneurKBRBmHMfAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGwe2Nkz6PpYkwaTrAIBEIA7paKnJKeaDsJ9kFZPXSjs92B66aqzgF0QM%2BnfuNigUCy1xtgJTh8%2Fbq0xb66M0IxemLaP9lf7iVJy%2FzYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN7ko4wqVSmJmtPlSdPgBwAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMbsaCdpbTCByUXeK8AgEQgDvpMjY%2B3dAeI2di1ZZxBIWojwV41Kcs012dmKMGQNSgBve5tJ52mpWxQnIOQ9308Ie9BPAMo47BllIC9wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATerbegHcD8h%2B3EQEDgfBhcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxMG8DWfUr%2FxZCH0ekCARCAO8en7Q2XmCdoU2iV5QzYQA7Mxf7Sk3mY4sLl1AKJnTE%2BkqVTgd39Xu8pDuxjuJEi15Id46B8LdYdD8HOAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGvG4O2Lh5uXf%2FonVB%2BUDcz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKh5RZ3jLoYMgPBvCJcoQ8DmqaC6wx6pgoQ%2B%2BgNwQxni0BI8BGruUahVlTt06QDcy9xvK%2B6vKnH%2BiMzzu6Zk%2FeWFLE%3D&product=jira&product=confluence)** and install onto both **Jira** and **Confluence** on a Rovo-enabled Atlassian Cloud test site.
2. **Enable MCP Tool Exposure (Admin):** In **Atlassian Administration → Apps → Connected Apps → ShipGate**, set **Expose tools to MCP-compatible apps** to **Enabled**.
3. **Try Instantly with 1 Click (No Manual Setup Required):**
   - Open **ShipGate Release Confidence** in the Jira project sidebar and click **Try a Sample Preview** (instant interactive sprint demo) or **Create Sample Jira Issue** (seeds a real Acceptance-Criteria ticket in your project).
   - Or manually publish a Confluence ADR (e.g., `ADR-014`: `Services must not store raw refresh tokens in localStorage.`) and link it to a Jira issue.
4. **Test the Jira Issue Panel:** Open **Apps → ShipGate Context & Confidence** → inspect Context Score, Teamwork Graph lineage, extracted ADR rules, and the **IDE MCP & Brief** tab.
5. **Test Added-Line Diff Security & Verification:** In **Verify / Diff Gate**, test pasting a diff that adds `localStorage.setItem('refresh_token', rawToken)` to see `[SEC-LOCALSTORAGE]` flagged (while removing `-localStorage.setItem(...)` passes cleanly!). Confirm satisfied ACs, preview the gate score, then check **Post Gate Report comment & sync shipgate-* label** to publish to Jira (`READY TO SHIP 100/100`).
6. **Test SpecDrift:** Edit the Jira issue description or linked Confluence page → reload the issue to see **`SPEC DRIFT`** trigger automatically.
7. **Test Rovo Agent & MCP:** Open **Rovo Chat** → choose **ShipGate Reviewer** → run *"Audit `<ISSUE-KEY>` build context and acceptance criteria"*, or connect an MCP client to `https://mcp.atlassian.com/forge/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd`.

---

## Local Development & Testing

```bash
# Install runtime dependencies
npm install

# Run unit tests (11/11 passing)
npm test

# Lint Forge manifest & source
forge lint

# Deploy & install to your own Atlassian Cloud site
forge register
forge deploy
forge install
```

---

## Repository Structure & Startup Docs

```text
├── manifest.yml                         # Forge app manifest (UI, Rovo Agent, Skill, MCP, Triggers, Scopes)
├── PRIVACY.md                           # Runs-on-Atlassian privacy & data handling policy
├── skills/shipgate-context-skill/       # Reusable Rovo Skill (SKILL.md)
├── src/
│   ├── actions/                         # Shared Rovo & MCP action handlers (5 tools)
│   ├── frontend/                        # UI Kit 2 React apps (issue-panel.jsx, project-board.jsx)
│   ├── resolvers/                       # Forge UI resolver (ui.js)
│   ├── services/                        # contextCompiler, scoring, adfParser, gateEngine, jiraPublisher, storage
│   └── triggers/                        # SpecDrift Forge event trigger (specDrift.js)
├── tests/                               # Node native unit tests (11 passing)
└── docs/
    ├── 01-BRAINSTORM-AND-IDEA-SELECTION.md
    ├── 02-PRD-AND-STARTUP-VISION.md
    ├── 03-ARCHITECTURE-AND-FORGE-SPEC.md
    ├── 04-10-DAY-EXECUTION-PLAN.md
    └── 05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md
```
