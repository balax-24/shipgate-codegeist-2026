# 03 — Technical Architecture & Atlassian Forge Spec

> **Platform:** 100% Serverless Atlassian Forge (`nodejs22.x` + UI Kit / Custom UI)  
> **Key Forge Capabilities:** `rovo:mcp`, `rovo:agent`, `action`, `jira:issuePanel`, `jira:projectPage`, `@forge/api` (`requestTeamworkGraph`), `@forge/kvs` / `@forge/storage`

---

## 1. System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                         ATLASSIAN CLOUD SITE                            │
│                                                                         │
│  ┌──────────────────────┐  ┌─────────────────────┐  ┌────────────────┐ │
│  │   Jira Issue Panel   │  │  Sprint Confidence  │  │   Rovo Agent   │ │
│  │  (jira:issuePanel)   │  │ Board (projectPage) │  │  (rovo:agent)  │ │
│  └──────────┬───────────┘  └──────────┬──────────┘  └───────┬────────┘ │
│             │                         │                     │          │
│             └────────────┬────────────┴──────────┬──────────┘          │
│                          ▼                       ▼                     │
│             ┌──────────────────────────────────────────┐               │
│             │      Forge Serverless Backend (Node 22)  │               │
│             │  • Context Compiler (Teamwork Graph)     │               │
│             │  • Readiness & Confidence Scorer         │               │
│             │  • Action Handlers (GET / POST)          │               │
│             └───────┬──────────────────────┬───────────┘               │
│                     │                      │                           │
│                     ▼                      ▼                           │
│        ┌─────────────────────┐  ┌──────────────────────┐               │
│        │   Teamwork Graph    │  │   Forge KVS Storage  │               │
│        │  & Jira/Confluence  │  │  (Scores, Briefs,    │               │
│        │     REST APIs       │  │   Audit History)     │               │
│        └─────────────────────┘  └──────────────────────┘               │
└────────────────────────────────────▲────────────────────────────────────┘
                                     │
                        rovo:mcp (Model Context Protocol)
                                     │
                 ┌───────────────────┴───────────────────┐
                 │  External / Rovo Studio AI Agents     │
                 │  (Cursor, Claude, Antigravity, Rovo)  │
                 └───────────────────────────────────────┘
```

---

## 2. `manifest.yml` Blueprint

> **Important Forge Rules Verified:**
> - An app can define **at most one `rovo:mcp` module** per `manifest.yml`.
> - Apps using `rovo:mcp` **must** define `app.rovo` metadata (`description`, `keywords`).
> - Actions referenced by `rovo:mcp` and `rovo:agent` live under `modules.action` with clear `description`, `actionVerb`, and `inputs` for LLM tool routing.
> - Teamwork Graph queries execute via `api.asUser().requestTeamworkGraph(...)` so user permissions/ACLs are strictly respected.

```yaml
app:
  id: ari:cloud:ecosystem::app/<YOUR_FORGE_APP_ID>
  runtime:
    name: nodejs22.x
  rovo:
    description: "ShipGate compiles Teamwork Graph context for AI coding agents via MCP and enforces release confidence gates in Jira."
    keywords:
      - mcp
      - rovo
      - release-confidence
      - context
      - software-teams

modules:
  # 1. Jira UI Modules
  jira:issuePanel:
    - key: shipgate-issue-panel
      resource: issue-panel-ui
      resolver:
        function: ui-resolver
      render: native
      title: ShipGate Context & Confidence
      icon: https://developer.atlassian.com/platform/forge/images/icons/issue-panel-icon.svg

  jira:projectPage:
    - key: shipgate-project-board
      resource: project-board-ui
      resolver:
        function: ui-resolver
      render: native
      title: ShipGate Release Confidence
      layout: blank

  # 2. Rovo Agent (Conversational Spec Auditor & Release Reviewer)
  rovo:agent:
    - key: shipgate-reviewer-agent
      name: ShipGate Reviewer
      description: >
        Audits Jira issues against linked Confluence ADRs and Teamwork Graph context,
        identifies missing acceptance criteria, and verifies release readiness.
      prompt: prompts/shipgate-reviewer.md
      conversationStarters:
        - "Audit this issue's build context and acceptance criteria"
        - "Which issues in this project are ready to ship?"
        - "Check if this implementation complies with linked ADRs"
      actions:
        - get-issue-build-context
        - list-sprint-ready-issues
        - check-adr-compliance
        - verify-ship-readiness

  # 3. MCP Server (Exposes Forge Actions to Cursor / Claude / Rovo Studio)
  rovo:mcp:
    - key: shipgate-mcp-server
      name: ShipGate MCP Server
      tools:
        - get-issue-build-context
        - list-sprint-ready-issues
        - check-adr-compliance
        - verify-ship-readiness

  # 4. Shared Actions (Used by BOTH Rovo Agent and MCP Server)
  action:
    - key: get-issue-build-context
      name: Get Issue Build Context
      function: fn-get-context
      actionVerb: GET
      description: >
        Compile an AI-ready implementation brief for a Jira issue using Teamwork Graph,
        including acceptance criteria, parent Epic, linked Confluence ADRs/specs, and blockers.
      inputs:
        issueKey:
          title: Issue Key
          type: string
          required: true
          description: The Jira issue key (e.g., PROJ-42).

    - key: list-sprint-ready-issues
      name: List Sprint Ready Issues
      function: fn-list-sprint-issues
      actionVerb: GET
      description: >
        List issues in a Jira project along with their ShipGate Context Completeness
        and Ship Confidence scores.
      inputs:
        projectKey:
          title: Project Key
          type: string
          required: true
          description: The Jira project key (e.g., PROJ).

    - key: check-adr-compliance
      name: Check ADR Compliance
      function: fn-check-adr
      actionVerb: GET
      description: >
        Compare a proposed or completed implementation summary against linked
        Confluence Architecture Decision Records (ADRs) and specs for a Jira issue.
      inputs:
        issueKey:
          title: Issue Key
          type: string
          required: true
          description: The Jira issue key.
        implementationSummary:
          title: Implementation Summary
          type: string
          required: true
          description: Summary of code changes, architecture choices, or diff.

    - key: verify-ship-readiness
      name: Verify Ship Readiness
      function: fn-verify-readiness
      actionVerb: POST
      description: >
        Evaluate acceptance criteria and test evidence for a Jira issue, compute
        a Ship Confidence score (0-100), and persist the gate status in Jira.
      inputs:
        issueKey:
          title: Issue Key
          type: string
          required: true
          description: The Jira issue key.
        evidenceSummary:
          title: Evidence Summary
          type: string
          required: true
          description: Summary of implemented behavior and verified acceptance criteria.
        testsPassed:
          title: Tests Passed
          type: boolean
          required: true
          description: Whether automated unit/integration tests passed.

  # 5. Serverless Functions
  function:
    - key: ui-resolver
      handler: resolvers/ui.handler
    - key: fn-get-context
      handler: actions/getContext.run
    - key: fn-list-sprint-issues
      handler: actions/listSprintIssues.run
    - key: fn-check-adr
      handler: actions/checkAdr.run
    - key: fn-verify-readiness
      handler: actions/verifyReadiness.run

resources:
  - key: issue-panel-ui
    path: src/frontend/issue-panel.jsx
  - key: project-board-ui
    path: src/frontend/project-board.jsx

permissions:
  scopes:
    - read:jira-work
    - write:jira-work
    - read:confluence-content.all
    - read:confluence-space.summary
    - storage:app
    # Add Teamwork Graph scopes required for your curated queries
```

---

## 3. Teamwork Graph Integration Strategy

To qualify strongly for **Best Teamwork Graph Integration**, we use `api.asUser().requestTeamworkGraph(...)` as the primary context discovery layer, with graceful fallback to Jira/Confluence REST APIs if a test site has minimal graph edges:

1. **Graph Traversal Query:** Given a Jira `issueKey` (resolved to its Atlassian Resource Identifier / ARI), query Teamwork Graph for:
   - Parent Epic / Goal nodes
   - Linked Confluence Pages (PRDs, ADRs, RFCs)
   - Linked Jira Issues (`blocks`, `is blocked by`, `relates to`, `regression of`)
2. **Context Normalization:** Convert graph nodes + REST payloads into a deterministic, token-efficient **AI Build Brief JSON** (and Markdown view for UI/copying):
   - `summary`, `priority`, `acceptanceCriteria[]`
   - `epicContext`
   - `adrConstraints[]` (extracted rules/decisions from linked Confluence pages)
   - `blockers[]` & `warnings[]`
   - `contextScore` (0–100)

---

## 4. Scoring Engine (Deterministic + Explainable)

Judges love **transparent, explainable** scoring rather than opaque AI numbers.

### A. Context Completeness Score (0–100)
- `+30` Description exists and is > 50 chars
- `+30` Explicit Acceptance Criteria detected (bullet/checkbox list or "Acceptance Criteria" section)
- `+25` Linked Confluence ADR / Spec / PRD found via Teamwork Graph
- `+15` No unresolved blocking issues (`is blocked by` with status != Done)

### B. Ship Confidence Score (0–100)
- `0.30 × Context Completeness Score`
- `+35` Acceptance Criteria coverage (ratio of ACs evidenced in `verify_ship_readiness`)
- `+20` Automated tests passed (`testsPassed === true`)
- `+15` Zero ADR compliance violations (`check_adr_compliance` clean)

**Gate Status Thresholds:**
- `>= 85`: **READY TO SHIP** (Green)
- `60–84`: **NEEDS REVIEW** (Amber)
- `< 60` or unresolved blocker: **BLOCKED** (Red)

---

## 5. Forge Storage Schema (`@forge/kvs`)

Key-Value keys (simple, fast, zero-migration):
- `issue:<issueKey>:state` → `{ contextScore, confidenceScore, gateStatus, acChecklist: [...], adrFlags: [...], lastVerifiedAt, lastVerifiedBy, briefUpdatedAt }`
- `issue:<issueKey>:audit` → Array of last 10 verification events `{ timestamp, actor, source ("mcp" | "rovo" | "ui"), scoreDelta, summary }`
- `project:<projectKey>:index` → Set/Array of tracked `issueKey`s for fast rendering of the `jira:projectPage` Sprint Confidence Board.
