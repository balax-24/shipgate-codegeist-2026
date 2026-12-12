# 02 — Startup PRD & Vision: **ShipGate**

> **Product Name:** ShipGate  
> **Tagline:** *Build with Context. Ship with Confidence.*  
> **Category:** Developer Workflow, AI Agent Governance & Release Readiness (Atlassian Forge + Rovo + MCP)

---

## 1. Problem Statement

Engineering teams in 2026 are writing code 3× faster with AI coding agents (Cursor, Claude, Antigravity, Copilot, Rovo Dev), **but shipping with less confidence than ever**:

1. **Context Fragmentation ("Garbage Context In"):** A Jira ticket rarely contains the full truth. Critical constraints live in linked Confluence Architecture Decision Records (ADRs), parent Epics, sibling tickets, and past regression bugs. Developers copy-paste half a Jira description into their AI IDE, and the agent generates code that violates architectural standards or misses edge cases.
2. **The Confidence Black Hole ("Blind Shipping"):** Once a developer finishes implementing a ticket, Engineering Managers, Tech Leads, and QA have no fast, structured way to verify: *Were all Acceptance Criteria actually met? Were linked ADRs respected? Are there unaddressed blockers?*

---

## 2. Ideal Customer Profile (ICP)

- **Primary Buyer (Startup GTM):** VP of Engineering / Head of Platform / Staff Engineer at 25–500 person software companies running **Jira Cloud + Confluence Cloud** alongside AI coding assistants.
- **Daily Users:**
  - **Software Engineers:** Pull rich Atlassian context directly into their IDE via MCP and run pre-PR self-verification.
  - **Tech Leads / PMs / QA:** Review the Jira **ShipGate Panel** & **Sprint Release Confidence Board** to greenlight releases.

---

## 3. Core Product Loop (The 3 Pillars)

```text
[1. BUILD WITH CONTEXT] ──(MCP / Jira Panel)──▶ [2. CODE & SELF-VERIFY] ──(Rovo Agent)──▶ [3. SHIP WITH CONFIDENCE]
  Teamwork Graph compiles                         IDE Agent calls                           Confidence Score (0–100)
  Issue + Epic + Confluence                       verify_ship_readiness                     + Sprint Release Gate
  ADRs + Linked Bugs                              against ACs & ADRs                        updated live in Jira
```

---

## 4. MVP Scope (10-Day Hackathon Build)

We strictly separate **P0 (Must-Ship for Codegeist)** from **P1/P2 (Post-Hackathon Startup Roadmap)** so we never miss the December 22 deadline.

### P0 — Must-Have for Codegeist 2026 Win
1. **Jira Issue Panel (`jira:issuePanel` — "ShipGate Context & Confidence"):**
   - **Context Completeness Score (0–100%):** Evaluates whether the ticket has clear Acceptance Criteria, linked Confluence spec/ADR, and no unresolved blockers.
   - **Compiled AI Build Brief:** One-click copyable/structured brief pulled via **Teamwork Graph** + Jira/Confluence APIs (Issue details, Epic goal, linked Confluence ADR excerpts, related/blocking issues).
   - **Ship Confidence Score (0–100%) + Gate Status (`READY TO SHIP` / `NEEDS REVIEW` / `BLOCKED`):** Displays verified Acceptance Criteria checklist, ADR compliance flags, and last verification timestamp.
2. **MCP Server (`rovo:mcp` — "ShipGate MCP"):**
   - Exposes 4 high-signal MCP tools to Rovo Studio & external MCP clients (Cursor, Claude Desktop, etc.):
     - `get_issue_build_context(issueKey)` — Returns compiled Teamwork Graph context + guardrails.
     - `list_sprint_ready_issues(projectKey)` — Lists issues ready for AI-assisted implementation with scores.
     - `check_adr_compliance(issueKey, implementationSummary)` — Checks proposed changes against linked Confluence ADRs/specs.
     - `verify_ship_readiness(issueKey, evidenceSummary, testsPassed)` — Evaluates ACs, updates the Jira issue's Ship Confidence Score in Forge Storage, and logs a verification audit trail.
3. **Rovo Agent (`rovo:agent` — "ShipGate Reviewer"):**
   - Conversational agent inside Jira & Confluence that can:
     - Audit a ticket before sprint start (*"Is PROJ-42 ready for an AI agent to build?"*).
     - Generate missing Acceptance Criteria or edge-case test plans from linked Confluence specs.
     - Summarize sprint release readiness (*"Which tickets in Sprint 12 are below 80% confidence?"*).
4. **Sprint Release Confidence Board (`jira:projectPage`):**
   - Project-level dashboard listing active sprint issues, their Context Score, Ship Confidence Score, Gate Status badge, and one-click refresh/triage.

### P1 — Nice-to-Have (Only if ahead of schedule on Day 7+)
- **SpecDrift Alert:** Detect when a linked Confluence page was updated *after* the Jira ticket's last context compilation and flag `STALE CONTEXT`.
- **Jira Issue Glance / Badge** showing Gate Status directly on the board card/header.

### P2 — Post-Hackathon Startup Roadmap (Months 1–6)
- **Bitbucket / GitHub PR Webhook Integration:** Auto-trigger `verify_ship_readiness` on every PR diff.
- **Slack / MS Teams Release Digest:** Daily 9 AM release confidence summary for EMs.
- **Custom Org Policy Rules:** Let Staff Engineers define org-wide ADR guardrails (e.g., "All auth changes require threat-model Confluence link").

---

## 5. Startup Business Model & Atlassian Marketplace GTM

| Tier | Target | Price (Marketplace) | Included |
| :--- | :--- | :--- | :--- |
| **Free / Starter** | Teams up to 10 users | **$0 / month** | Context Compiler + 50 MCP/Rovo verifications/mo |
| **Pro** | Growing Eng Teams | **$8 / user / month** | Unlimited MCP tool calls, Sprint Confidence Board, SpecDrift alerts |
| **Enterprise** | 100+ seat orgs | **$15 / user / month** | Custom Org ADR Guardrails, Audit Export, Priority Support |

- **Distribution Advantage:** Atlassian Marketplace has built-in billing, procurement trust, and zero-friction installation into existing Jira/Confluence Cloud sites.
- **Why Now (2026 Timing):** Every engineering org is adopting MCP + AI coding agents, creating an immediate market need for **Atlassian-native context governance**.
