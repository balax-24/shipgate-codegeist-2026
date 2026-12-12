import { kvs } from '@forge/kvs';

const ISSUE_STATE_KEY = (issueKey) => `issue:${issueKey}:state`;
const ISSUE_AUDIT_KEY = (issueKey) => `issue:${issueKey}:audit`;
const PROJECT_INDEX_KEY = (projectKey) => `project:${projectKey}:index`;
const PAGE_ISSUES_KEY = (pageId) => `page:${pageId}:issues`;

export async function getIssueState(issueKey) {
  return (await kvs.get(ISSUE_STATE_KEY(issueKey))) || null;
}

export async function saveIssueState(issueKey, state) {
  const nextState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  await kvs.set(ISSUE_STATE_KEY(issueKey), nextState);

  if (state.projectKey) {
    await addIssueToProjectIndex(state.projectKey, issueKey);
  }
  return nextState;
}

export async function appendIssueAudit(issueKey, entry) {
  const existing = (await kvs.get(ISSUE_AUDIT_KEY(issueKey))) || [];
  const next = [
    {
      ...entry,
      timestamp: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 20);
  await kvs.set(ISSUE_AUDIT_KEY(issueKey), next);
  return next;
}

export async function getIssueAudit(issueKey) {
  return (await kvs.get(ISSUE_AUDIT_KEY(issueKey))) || [];
}

export async function addIssueToProjectIndex(projectKey, issueKey) {
  const current = (await kvs.get(PROJECT_INDEX_KEY(projectKey))) || [];
  if (!current.includes(issueKey)) {
    const updated = [...current, issueKey];
    await kvs.set(PROJECT_INDEX_KEY(projectKey), updated);
    return updated;
  }
  return current;
}

export async function getProjectIssueKeys(projectKey) {
  return (await kvs.get(PROJECT_INDEX_KEY(projectKey))) || [];
}

export async function linkPageToIssue(pageId, issueKey) {
  if (!pageId || !issueKey) return [];
  const key = PAGE_ISSUES_KEY(String(pageId));
  const current = (await kvs.get(key)) || [];
  if (!current.includes(issueKey)) {
    const updated = [...current, issueKey];
    await kvs.set(key, updated);
    return updated;
  }
  return current;
}

export async function getIssuesForPage(pageId) {
  if (!pageId) return [];
  return (await kvs.get(PAGE_ISSUES_KEY(String(pageId)))) || [];
}

export async function markIssueSpecDrift(issueKey, reason, source = 'trigger') {
  const existing = await getIssueState(issueKey);
  if (!existing) return null;

  // Never downgrade twice for the same timestamped event if already flagged
  const updated = await saveIssueState(issueKey, {
    ...existing,
    specDriftDetected: true,
    specDriftReason: reason,
    gateStatus: existing.unresolvedBlockers?.length > 0 ? 'BLOCKED' : 'NEEDS REVIEW',
  });

  await appendIssueAudit(issueKey, {
    source,
    action: 'spec_drift_detected',
    summary: reason,
  });

  return updated;
}
