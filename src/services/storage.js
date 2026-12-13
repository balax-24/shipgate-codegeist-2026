import { kvs, WhereConditions } from '@forge/kvs';

const ISSUE_STATE_KEY = (issueKey) => `issue:${issueKey}:state`;
const ISSUE_AUDIT_KEY = (issueKey) => `issue:${issueKey}:audit`;
const PROJECT_IDX_PREFIX = (projectKey) => `projidx:${projectKey}:`;
const PROJECT_IDX_KEY = (projectKey, issueKey) => `projidx:${projectKey}:${issueKey}`;
const PAGE_IDX_PREFIX = (pageId) => `pageidx:${pageId}:`;
const PAGE_IDX_KEY = (pageId, issueKey) => `pageidx:${pageId}:${issueKey}`;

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

/**
 * Race-free per-issue index write (replaces shared array read-modify-write).
 */
export async function addIssueToProjectIndex(projectKey, issueKey) {
  if (!projectKey || !issueKey) return;
  await kvs.set(PROJECT_IDX_KEY(projectKey, issueKey), { issueKey });
}

export async function getProjectIssueKeys(projectKey) {
  if (!projectKey) return [];
  const res = await kvs
    .query()
    .where('key', WhereConditions.beginsWith(PROJECT_IDX_PREFIX(projectKey)))
    .limit(50)
    .getMany();
  return (res?.results || []).map((r) => r?.value?.issueKey).filter(Boolean);
}

/**
 * Race-free per-page-issue mapping write.
 */
export async function linkPageToIssue(pageId, issueKey) {
  if (!pageId || !issueKey) return;
  await kvs.set(PAGE_IDX_KEY(String(pageId), issueKey), { issueKey });
}

export async function getIssuesForPage(pageId) {
  if (!pageId) return [];
  const res = await kvs
    .query()
    .where('key', WhereConditions.beginsWith(PAGE_IDX_PREFIX(String(pageId))))
    .limit(50)
    .getMany();
  return (res?.results || []).map((r) => r?.value?.issueKey).filter(Boolean);
}

export async function markIssueSpecDrift(issueKey, reason, source = 'trigger') {
  const existing = await getIssueState(issueKey);
  if (!existing) return null;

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
