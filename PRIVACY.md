# ShipGate Privacy & Security Policy

**Effective Date:** December 12, 2026  
**App:** ShipGate (Atlassian Forge)  
**Developer Contact:** balaharish0202@gmail.com

---

## 1. Runs on Atlassian Architecture
ShipGate is built **100% natively on Atlassian Forge** (`nodejs22.x`). All compute, API calls, and persistence run exclusively inside Atlassian's serverless infrastructure:
- **Zero External Servers / Zero Egress:** ShipGate defines no external backend servers and declares zero external egress URLs. Your Jira issues, Confluence pages, and diffs never leave Atlassian Cloud.
- **User-Scoped Permissions (`asUser()`):** Every Jira REST, Confluence REST, and Teamwork Graph API call executes strictly under the invoking user's Atlassian account and respects all workspace permissions and ACLs.

## 2. Data Stored
ShipGate stores only operational metadata per site inside **Forge Key-Value Storage (`@forge/kvs`)**, tenant-isolated by Atlassian:
- Issue readiness scores (`contextScore`, `confidenceScore`, `gateStatus`), extracted Acceptance Criteria checklist status, ADR compliance flags, and the last 20 audit events per tracked issue.
- Page-to-issue mapping keys (`page:<pageId>:issues`) to detect SpecDrift when a linked Confluence specification is updated.
- No passwords, API tokens, or personal payment details are collected or stored.

## 3. Data Retention & Deletion
All stored data resides within your site's Forge storage tenant. Uninstalling ShipGate from your Atlassian site removes access immediately, and site administrators can clear or uninstall app data at any time through Atlassian Administration.
