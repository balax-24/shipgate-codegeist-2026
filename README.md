# ShipGate — Codegeist 2026 Winning Startup & Forge App Blueprint

> **"Build with Context. Ship with Confidence."**  
> **Hackathon:** Atlassian Codegeist 2026 (Deadline: **Dec 22, 2026, 12:00 PM PST** / **Dec 23, 1:30 AM IST**)  
> **Main Track:** Apps for Software Teams ($15,000 / $8,000 / $5,000)  
> **Targeted Bonus Prizes ($1,500 each):** Best MCP App · Best Rovo Agent · Best Teamwork Graph Integration · Best Marketplace Published App

---

## What Is ShipGate?

**ShipGate** bridges Atlassian (Jira + Confluence + Teamwork Graph) and AI coding assistants (Cursor, Claude, Antigravity, Rovo Studio):

1. **Build with Context:** Traverses the **Atlassian Teamwork Graph** (Jira Issue ↔ Parent Epic ↔ Confluence ADRs/PRDs ↔ Blockers) to compile an **AI-Ready Implementation Brief** inside Jira and expose it directly to coding agents via Forge's **`rovo:mcp`** server.
2. **Ship with Confidence:** Uses a **`rovo:agent` (`ShipGate Reviewer`)** and deterministic scoring engine to verify Acceptance Criteria, check ADR compliance, and update a live **Ship Confidence Gate** (`READY TO SHIP` / `NEEDS REVIEW` / `BLOCKED`) rolled up to a **Sprint Release Confidence Board**.

---

## Startup & Winning Documentation Suite

| # | Document | Purpose |
| :--- | :--- | :--- |
| 01 | [01-BRAINSTORM-AND-IDEA-SELECTION.md](docs/01-BRAINSTORM-AND-IDEA-SELECTION.md) | 4 candidate ideas scored against Codegeist 2026 criteria + why **ShipGate** stacks 4+ prize tracks |
| 02 | [02-PRD-AND-STARTUP-VISION.md](docs/02-PRD-AND-STARTUP-VISION.md) | Startup PRD, ICP, P0 MVP vs P1/P2 roadmap, and Atlassian Marketplace pricing/GTM |
| 03 | [03-ARCHITECTURE-AND-FORGE-SPEC.md](docs/03-ARCHITECTURE-AND-FORGE-SPEC.md) | Complete Forge `manifest.yml` (`rovo:mcp`, `rovo:agent`, `action`, `jira:issuePanel`, `jira:projectPage`), Teamwork Graph integration, scoring math, and KVS schema |
| 04 | [04-10-DAY-EXECUTION-PLAN.md](docs/04-10-DAY-EXECUTION-PLAN.md) | Day-by-day Dec 12 → Dec 22 sprint schedule with Day 7 feature freeze |
| 05 | [05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md](docs/05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md) | < 5-min YouTube demo script, Devpost submission copy, and 3-minute Judge Testing Guide |

---

## Immediate Next Steps (Production & Submission)

1. Promote to production when ready for public sharing (`forge deploy -e production` + `forge install --upgrade -e production`), then enable **App Sharing** in the Developer Console to generate your public **Forge App Installation Link** for Devpost.
2. Seed a clean `SHIP` + `ADR-014` demo flow on your Rovo-enabled demo site (`one-atlas-emav.atlassian.net`) for your < 5-minute YouTube recording, following [05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md](docs/05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md).
3. Submit to **Codegeist 2026** on Devpost before **December 22, 2026, at 12:00 PM PST** (**December 23, 1:30 AM IST**).
