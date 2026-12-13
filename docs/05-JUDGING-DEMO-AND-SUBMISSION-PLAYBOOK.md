# 05 — Judging, Demo Video & Devpost Submission Playbook

> **Goal:** Make it effortless for Codegeist 2026 judges to understand **ShipGate** in 30 seconds, see all 4 winning capabilities working **live** in under 5 minutes, and test it on their own site in under 3 minutes.

---

## 1. < 5-Minute YouTube Demo Script (Target: 4:10)

> **Rules Check:** < 5 minutes, **Public** on YouTube, live working app in Jira/Confluence/Rovo/MCP, English audio or subtitles, **no** copyrighted music or unauthorized third-party trademarks or product names.

### **0:00 – 0:35 | The Hook & Theme**
- **Visual:** Split-screen or clean slide → transition straight into live Jira Cloud.
- **Narration:** *"AI coding agents write code faster than ever—but engineering teams are shipping with less confidence, because critical context is trapped across Jira tickets, parent Epics, and Confluence ADRs. Meet **ShipGate**: built on Atlassian Forge to help software teams **Build with Context and Ship with Confidence**."*

### **0:35 – 1:30 | Act 1: Build with Context (Teamwork Graph + Jira Issue Panel)**
- **Visual:** Open Jira issue `SHIP-1` ("Implement OAuth 2.1 refresh token rotation"). Open the **ShipGate Context & Confidence** panel. Click **"Refresh Context"**.
- **Narration:** *"Using the **Atlassian Teamwork Graph API**, ShipGate traverses this issue's hierarchy, linked pull requests, and Confluence Architecture Decision Records—giving it a Context Completeness Score of 100 out of 100 and compiling an AI-ready Implementation Brief."*

### **1:30 – 2:25 | Act 2: Live MCP & Diff Guardrails (`rovo:mcp` + `rovo:skill` + `analyze-code-diff`)**
- **Visual:** Switch to Rovo Studio or an MCP-compatible IDE client connected to `https://mcp.atlassian.com/forge/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd`. Run `get-issue-build-context` on `SHIP-1`, then intentionally test `analyze-code-diff` with a diff that adds `localStorage.setItem('refresh_token', rawToken)`—watch ShipGate flag `[SEC-LOCALSTORAGE]` against `ADR-014`!
- **Narration:** *"Through Forge's **`rovo:mcp`** and **`rovo:skill`** modules, the developer's AI coding agent pulls that Teamwork Graph brief directly into their IDE—and `analyze-code-diff` catches an ADR-014 `localStorage` security violation on added lines before a pull request is ever opened."*

### **2:25 – 3:15 | Act 3: Ship with Confidence (Live Jira Comment, Label Sync & Rovo Agent)**
- **Visual:** Fix the code to use `HttpOnly` cookies, run `verify-ship-readiness` preview and confirm posting to Jira, then reload `SHIP-1`: Ship Confidence jumps to **100/100 (`READY TO SHIP`)**, a **ShipGate Release Gate Report** comment is posted, and the **`shipgate-ready`** label is synced! Then open **Rovo Chat** and ask **ShipGate Reviewer** (`rovo:agent`): *"Audit SHIP-1 build context and acceptance criteria"*.
- **Narration:** *"Once tests pass and the reviewer confirms, `verify-ship-readiness` updates the Jira Confidence Gate, posts a structured Gate Report comment, and syncs the `shipgate-ready` label. Plus, automated Forge triggers watch for Jira or Confluence edits to flag **SpecDrift** automatically."*

### **3:15 – 4:00 | Act 4: Sprint Release Confidence Board (`jira:projectPage`) & Startup Vision**
- **Visual:** Open the **ShipGate Release Confidence** project page showing the **5 KPI cards**, **DonutChart** (Release Gate Breakdown), **BarChart** (Context vs. Ship Confidence), and filtered table (`SHIP-1` `READY TO SHIP`, `SHIP-2` `NEEDS REVIEW`, `SHIP-3` `BLOCKED`).
- **Narration:** *"Finally, the **Sprint Release Confidence Board** gives Engineering Managers live charts, drift alerts, and one-click sprint readiness across every ticket. ShipGate runs 100% serverless on Atlassian Forge (`Runs on Atlassian` eligible)—ready for the Atlassian Marketplace today."*

---

## 2. Devpost Submission Copy Template

### **Project Name**
**ShipGate** — *AI Context Compiler & Release Confidence Gate for Atlassian*

### **Elevator Pitch (200 chars)**
ShipGate compiles Teamwork Graph context for AI coding agents via `rovo:mcp` and enforces Rovo-powered release confidence gates directly inside Jira.

### **Categories & Bonus Prizes to Select**
- **Main Track:** Apps for Software Teams
- **Bonus Categories:**
  - Best MCP App
  - Best Rovo Agent
  - Best Teamwork Graph Integration
  - Best Marketplace Published App *(if published in time)*

### **What It Does / How We Built It (Structure)**
1. **Inspiration:** AI coding tools accelerate implementation, but lack Atlassian context and release verification.
2. **What It Does:**
   - **Teamwork Graph Context Compiler:** Aggregates Issue + Epic + Confluence ADRs + Blockers.
   - **ShipGate MCP Server (`rovo:mcp`):** Exposes 5 live tools (`get-issue-build-context`, `list-sprint-ready-issues`, `check-adr-compliance`, `analyze-code-diff`, `verify-ship-readiness`) at `https://mcp.atlassian.com/forge/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd`.
   - **ShipGate Reviewer (`rovo:agent` + `rovo:skill`):** Conversational spec auditor & release readiness assistant.
   - **Jira Issue Panel & Sprint Confidence Board:** Live scores, AC checklists, and audit trail stored in Forge KVS.
3. **Architecture:** 100% Atlassian Forge (`nodejs22.x`, UI Kit, `@forge/api`, `requestTeamworkGraph`, `@forge/kvs`).

---

## 3. Judge Setup & Testing Instructions (3-Minute Quickstart)

Include this exact section on Devpost so judges can verify your app effortlessly:

1. **Install the App:** Click the public **Forge App Installation Link** (`https://developer.atlassian.com/console/install/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd?signature=AYABeGLg8jElhXlHFhtfc8iAEKsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBPjRzTK7uzneurKBRBmHMfAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGwe2Nkz6PpYkwaTrAIBEIA7paKnJKeaDsJ9kFZPXSjs92B66aqzgF0QM%2BnfuNigUCy1xtgJTh8%2Fbq0xb66M0IxemLaP9lf7iVJy%2FzYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN7ko4wqVSmJmtPlSdPgBwAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMbsaCdpbTCByUXeK8AgEQgDvpMjY%2B3dAeI2di1ZZxBIWojwV41Kcs012dmKMGQNSgBve5tJ52mpWxQnIOQ9308Ie9BPAMo47BllIC9wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATerbegHcD8h%2B3EQEDgfBhcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxMG8DWfUr%2FxZCH0ekCARCAO8en7Q2XmCdoU2iV5QzYQA7Mxf7Sk3mY4sLl1AKJnTE%2BkqVTgd39Xu8pDuxjuJEi15Id46B8LdYdD8HOAgAAAAAMAAAQAAAAAAAAAAAAAAAAAGvG4O2Lh5uXf%2FonVB%2BUDcz%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKh5RZ3jLoYMgPBvCJcoQ8DmqaC6wx6pgoQ%2B%2BgNwQxni0BI8BGruUahVlTt06QDcy9xvK%2B6vKnH%2BiMzzu6Zk%2FeWFLE%3D&product=jira&product=confluence`) and install ShipGate onto your Atlassian Cloud test site (Jira + Confluence).
2. **Create Sample Data (1 min):**
   - Create a Jira Software issue with a description and a bulleted **Acceptance Criteria** list.
   - Optionally link a Confluence page (e.g., an ADR or spec) to the Jira issue.
3. **Test the Jira Issue Panel:** Open the issue → click **ShipGate Context & Confidence** → click **Compile Context** to view the Context Score and AI Build Brief.
4. **Test the Rovo Agent:** Open **Rovo Chat** → select **ShipGate Reviewer** → click *"Audit this issue's build context and acceptance criteria"*.
5. **Test the MCP Server (`rovo:mcp`):**
   - In **Atlassian Administration → Apps → Connected Apps → ShipGate**, set **Expose tools to MCP-compatible apps** to **Enabled**.
   - In **Rovo Studio → Tools** or any MCP client connected to `https://mcp.atlassian.com/forge/0e1ba1bb-0e4f-43ff-87e1-969f6238fbbd`, invoke `get-issue-build-context` and `verify-ship-readiness` on your issue key, then refresh the Jira Issue Panel to see the **Ship Confidence Score** update live.
6. **Test the Sprint Board:** In the Jira project sidebar, open **ShipGate Release Confidence** to view the project-wide readiness board.
