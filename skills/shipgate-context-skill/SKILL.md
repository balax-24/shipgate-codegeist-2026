---
name: shipgate-context-skill
description: Compile Teamwork Graph build context, analyze git diffs against Confluence ADRs, detect SpecDrift, and enforce Jira release confidence gates.
---

# ShipGate Context & Release Confidence Skill

Use this skill whenever an engineer, tech lead, or AI coding agent is preparing to implement, review, or release a Jira issue.

## Workflow
1. **Pre-Build Context Audit (Read-Only):** Call `get-issue-build-context` with the target `issueKey` to fetch Acceptance Criteria, parent Epic, Teamwork Graph hierarchy/PRs, linked Confluence ADRs, and unresolved blockers. Flag any context gaps or `specDriftDetected` warnings.
2. **Code & ADR Compliance Review (Read-Only):** When given code changes or a git diff, call `analyze-code-diff` (or `check-adr-compliance`) to verify the implementation respects all extracted Confluence ADR guardrails and avoids security anti-patterns on added lines. Report any possible conflicts clearly for human review.
3. **Preview & Confirm Release Gate Verification:** Call `verify-ship-readiness` with `postToJira: false` first to preview the Ship Confidence Score (`0–100`), Gate Status (`READY TO SHIP`, `NEEDS REVIEW`, or `BLOCKED`), and per-criterion AC breakdown. Quote the evidence for each AC and ask the user for confirmation before calling `verify-ship-readiness` with `postToJira: true` to post a Jira Gate Report comment and `shipgate-*` label.
4. **Sprint Triage (Read-Only):** Use `list-sprint-ready-issues` to surface blocked, stale, or low-confidence tickets across a project.
