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

## Immediate Next Steps (Submission & Demo)

- **GitHub Repository:** `https://github.com/balax-24/shipgate-codegeist-2026`
- **Public Forge Installation Link (Jira + Confluence):**
  `https://developer.atlassian.com/console/install/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd?signature=AYABeGLg8jElhXlHFhtfc8iAEKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBPjRzTK7uzneurKBRBmHMfAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGwe2Nkz6PpYkwaTrAIBEIA7paKnJKeaDsJ9kFZPXSjs92B66aqzgF0QM%2BnfuNigUCy1xtgJTh8%2Fbq0xb66M0IxemLaP9lf7iVJy%2FzYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN7ko4wqVSmJmtPlSdPgBwAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMbsaCdpbTCByUXeK8AgEQgDvpMjY%2B3dAeI2di1ZZxBIWojwV41Kcs012dmKMGQNSgBve5tJ52mpWxQnIOQ9308Ie9BPAMo47BllIC9wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATerbegHcD8h%2B3EQEDgfBhcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxMG8DWfUr%2FxZCH0ekCARCAO8en7Q2XmCdoU2iV5QzYQA7Mxf7Sk3mY4sLl1AKJnTE%2BkqVTgd39Xu8pDuxjuJEi15Id46B8LdYdD8HOAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGvG4O2Lh5uXf%2FonVB%2BUDcz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKh5RZ3jLoYMgPBvCJcoQ8DmqaC6wx6pgoQ%2B%2BgNwQxni0BI8BGruUahVlTt06QDcy9xvK%2B6vKnH%2BiMzzu6Zk%2FeWFLE%3D&product=jira&product=confluence`

1. Record your < 5-minute YouTube demo on `https://one-atlas-emav.atlassian.net` following [05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md](docs/05-JUDGING-DEMO-AND-SUBMISSION-PLAYBOOK.md).
2. Submit on **Codegeist 2026** Devpost before **December 22, 2026, at 12:00 PM PST** (**December 23, 1:30 AM IST**).
