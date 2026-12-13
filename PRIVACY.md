# ShipGate Privacy & Security Policy

**Effective Date:** December 12, 2026  
**App:** ShipGate (Atlassian Forge)  
**Developer Contact:** balaharish0202@gmail.com

---

## 1. Runs on Atlassian Architecture
ShipGate is built **100% natively on Atlassian Forge** (`nodejs22.x`). All compute, API calls, and persistence run exclusively inside Atlassian's serverless infrastructure:
- **Zero External Servers / Zero Egress:** ShipGate defines no external backend servers and declares zero external egress URLs. Your Jira issues, Confluence pages, and diffs never leave Atlassian Cloud.
- **User-Scoped Permissions (`asUser()`):** Every Jira REST, Confluence REST, and Teamwork Graph API call executes strictly under the invoking user's Atlassian account and respects all workspace permissions and ACLs.

## 2. Data Stored in Forge KVS
ShipGate persists per-tenant operational state inside **Forge Key-Value Storage (`@forge/kvs`)**, isolated per Atlassian Cloud site:
- **Issue Gate State (`issue:<issueKey>:state`):** Context Completeness and Ship Confidence scores, Gate Status, extracted Acceptance Criteria checklist and reviewer confirmations, ADR compliance findings, diff analysis summaries, SpecDrift flags/reasons, verification evidence summaries, timestamps, and the compiled AI Build Brief (which contains excerpts of the Jira issue summary, description, Acceptance Criteria, and linked Confluence ADR/spec titles and versions).
- **Issue Audit Trail (`issue:<issueKey>:audit`):** Up to the last 20 verification, context-sync, diff-analysis, and SpecDrift events per issue.
- **Index Keys (`projidx:<projectKey>:<issueKey>`, `pageidx:<pageId>:<issueKey>`):** Per-issue and per-Confluence-page index keys used to render the Sprint Release Confidence Board and detect SpecDrift when linked Confluence pages change.
- **What Is NOT Stored:** ShipGate does not collect or store passwords, API tokens, or personal payment details.

## 3. Data Retention & Deletion
All stored data resides within your site's Forge storage tenant. Uninstalling ShipGate from your Atlassian site removes access immediately, and site administrators can clear or uninstall app data at any time through Atlassian Administration.
