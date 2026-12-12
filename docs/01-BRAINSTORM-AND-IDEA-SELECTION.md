# 01 — Brainstorm & Idea Selection (Codegeist 2026)

> **Theme:** *"Build with Context. Ship with Confidence."*  
> **Timeline:** December 12 – December 22, 2026 (10-Day Sprint)  
> **Primary Track:** Apps for Software Teams ($15,000 / $8,000 / $5,000)  
> **Target Bonus Prizes ($1,500 each):** Best MCP App, Best Rovo Agent, Best Teamwork Graph Integration, Best Marketplace Published App

---

## 1. The Winning Formula for Codegeist 2026

To maximize our probability of winning **both** the Main Track and multiple Bonus Prizes from a single codebase in 10 days, the app must satisfy five non-negotiable criteria:

1. **Literal Theme Alignment:** Judges score directly on *"Build with Context. Ship with Confidence."* The product must visibly gather rich cross-product **Context** and produce measurable **Confidence** before shipping.
2. **Native Multi-Prize Architecture:** Rather than bolting on MCP or Rovo as an afterthought, the core user loop must *require* **Teamwork Graph** (context), **Rovo Agent** (reasoning & review), and **`rovo:mcp`** (exposing tools to IDE/AI coding agents).
3. **10-Day Shippability:** Zero external heavy infrastructure (runs 100% on Atlassian Forge serverless + Forge Storage + Atlassian AI/LLM or lightweight external LLM fallback if needed, no brittle OAuth mazes).
4. **60-Second "Aha!" Demo Moment:** A judge watching a <5-minute YouTube video must immediately see something they haven't seen 50 times before (e.g., *live* Jira Teamwork Graph context flowing into an IDE AI agent via MCP, then updating a Jira Confidence Gate in real time).
5. **Real Post-Hackathon Startup Potential:** Solves a hair-on-fire enterprise problem with clear Atlassian Marketplace monetization.

---

## 2. Candidate Ideas Evaluated

### Candidate A: **ShipGate** — *AI Context Compiler & Release Confidence Gate (Jira + Rovo + MCP + Teamwork Graph)*
- **What it does:** Bridges the gap between Atlassian (Jira/Confluence) and AI coding assistants (Cursor, Claude, Antigravity, Rovo Dev).
  1. **Build with Context:** Traverses the Teamwork Graph (Jira issue ↔ Epic ↔ Confluence ADRs/PRDs ↔ linked bugs/blockers) to compile an **AI-Ready Implementation Brief** inside Jira and expose it via **`rovo:mcp`** directly to the developer's IDE.
  2. **Ship with Confidence:** A **Rovo Agent (`ShipGate Reviewer`)** and automated **Confidence Gate** score spec readiness *before* coding and verify acceptance criteria + ADR compliance *before* release, rolling up into a **Sprint Release Confidence Board**.
- **Prize Stack:** Software Teams + Best MCP App + Best Rovo Agent + Best Teamwork Graph + Best Marketplace App.

### Candidate B: **IncidentTwin** — *Post-Mortem & Runbook Copilot for JSM*
- **What it does:** Connects Jira Service Management incidents to Confluence runbooks and past incidents via Teamwork Graph, auto-drafting post-mortems via Rovo.
- **Why it loses to A:** Crowded category (many hackathon teams build JSM incident bots); weaker `rovo:mcp` story compared to a developer IDE workflow; less visual "Ship with Confidence" release gate.

### Candidate C: **SpecDrift** — *Confluence PRD ↔ Jira Ticket Sync Guard*
- **What it does:** Watches Confluence pages for edits and flags stale Jira tickets whose acceptance criteria no longer match the PRD.
- **Why it loses to A:** Great feature, but feels like a *feature* rather than a full startup platform. Actually, **SpecDrift** is better absorbed as a sub-capability inside **ShipGate**!

### Candidate D: **OnboardGraph** — *New Engineer Context Mapper*
- **What it does:** Uses Teamwork Graph to generate onboarding paths for new hires across Jira/Confluence.
- **Why it loses to A:** Weak urgency / low willingness-to-pay as a standalone startup; harder to show dramatic "Ship with Confidence" impact in a 5-minute demo.

---

## 3. Weighted Decision Matrix

| Criterion | Weight | **ShipGate (A)** | IncidentTwin (B) | SpecDrift (C) | OnboardGraph (D) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Theme Fit ("Build with Context. Ship with Confidence.")** | 25% | **10/10** | 7/10 | 8/10 | 6/10 |
| **Software Teams Track Competitiveness** | 20% | **9/10** | 6/10 | 7/10 | 5/10 |
| **Natural `rovo:mcp` + `rovo:agent` + Teamwork Graph Fit** | 25% | **10/10** | 7/10 | 6/10 | 7/10 |
| **10-Day Build Feasibility on Forge** | 15% | **9/10** | 8/10 | 9/10 | 8/10 |
| **Demo "Wow" Factor & Startup Viability** | 15% | **10/10** | 7/10 | 7/10 | 6/10 |
| **Weighted Total** | **100%** | **9.65 / 10** | **6.95 / 10** | **7.30 / 10** | **6.35 / 10** |

---

## 4. Final Selection: **ShipGate**

**One-Line Pitch:**
> **ShipGate** turns scattered Jira tickets, Confluence ADRs, and Teamwork Graph history into **AI-ready build context** for coding agents via MCP—and enforces **verified release confidence gates** before your team ships.

### How ShipGate Stacks Up to 4+ Prizes From One Codebase
1. **Main Track — Apps for Software Teams ($15,000):** Directly solves the #1 bottleneck for modern engineering teams using AI coding tools: *AI writes fast, but without Jira/Confluence architectural context and acceptance verification, teams ship regressions.*
2. **Bonus — Best MCP App ($1,500):** Uses Forge's `rovo:mcp` module to expose `get_issue_build_context`, `check_adr_compliance`, and `verify_ship_readiness` to Cursor, Claude, and Rovo Studio.
3. **Bonus — Best Rovo Agent ($1,500):** Ships `ShipGate Reviewer` (`rovo:agent` + `action` + `rovo:skill`) to audit ticket readiness, spot spec gaps, and generate verification checklists.
4. **Bonus — Best Teamwork Graph Integration ($1,500):** Queries `api.asUser().requestTeamworkGraph(...)` to traverse Issue → Epic → Confluence Specs/ADRs → Linked Bugs/Blockers in one unified graph call.
5. **Bonus — Best Marketplace Published App ($1,500):** Submitting a clean, production-ready Marketplace listing by Day 7 gives us a shot at this bonus as well.
