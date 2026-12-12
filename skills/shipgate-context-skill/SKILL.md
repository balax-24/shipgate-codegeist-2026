---
name: shipgate-context-skill
description: Compile Teamwork Graph build context, analyze git diffs against Confluence ADRs, detect SpecDrift, and enforce Jira release confidence gates.
---

# ShipGate Context & Release Confidence Skill

Use this skill whenever an engineer, tech lead, or AI coding agent is preparing to implement, review, or release a Jira issue.

## Workflow
1. **Pre-Build Context Audit:** Call `get-issue-build-context` with the target `issueKey` to fetch Acceptance Criteria, parent Epic, Teamwork Graph links, linked Confluence ADRs, and unresolved blockers. Flag any context gaps or `specDriftDetected` warnings.
2. **Code & ADR Compliance Review:** When given code changes or a git diff, call `analyze-code-diff` (or `check-adr-compliance`) to verify the implementation respects all extracted Confluence ADR guardrails and avoids security anti-patterns.
3. **Release Gate Verification:** Once tests pass, call `verify-ship-readiness` with `issueKey`, `evidenceSummary`, and `testsPassed` to compute the Ship Confidence Score (`0–100`), persist the Gate Status (`READY TO SHIP`, `NEEDS REVIEW`, or `BLOCKED`), and publish a Gate Report comment and label to Jira.
4. **Sprint Triage:** Use `list-sprint-ready-issues` to surface blocked, stale, or low-confidence tickets across a project.
