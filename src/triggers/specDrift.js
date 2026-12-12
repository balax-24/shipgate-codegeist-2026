import { getIssueState, getIssuesForPage, markIssueSpecDrift } from '../services/storage.js';

const SPEC_FIELDS = new Set(['description', 'summary', 'issuelinks', 'RemoteIssueLink', 'Link']);

/**
 * Forge event trigger handling `avi:jira:updated:issue` and `avi:confluence:updated:page`
 * to automatically flag SpecDrift whenever requirements or linked ADRs change after verification.
 */
export async function run(event) {
  const eventType = event?.eventType || '';

  if (eventType === 'avi:jira:updated:issue') {
    const issueKey = event?.issue?.key;
    if (!issueKey) return;

    // Only flag SpecDrift on requirement/link edits — ignore status, assignee, or ShipGate label syncs
    const changedFields = (event?.changelog?.items || []).map((i) => i.field);
    const specFieldsChanged = changedFields.filter((f) => SPEC_FIELDS.has(f));
    if (specFieldsChanged.length === 0) {
      return;
    }

    const existing = await getIssueState(issueKey);
    if (existing?.lastVerifiedAt) {
      await markIssueSpecDrift(
        issueKey,
        `Jira specification fields (${specFieldsChanged.join(', ')}) updated after last ShipGate verification.`,
        'jira-trigger'
      );
    }
    return;
  }

  if (eventType === 'avi:confluence:updated:page') {
    const pageId = event?.content?.id;
    const pageTitle = event?.content?.title || 'Linked Confluence page';
    if (!pageId) return;

    const linkedIssueKeys = await getIssuesForPage(pageId);
    for (const issueKey of linkedIssueKeys) {
      const existing = await getIssueState(issueKey);
      if (existing?.lastVerifiedAt) {
        await markIssueSpecDrift(
          issueKey,
          `Confluence ADR/spec "${pageTitle}" updated after last verification.`,
          'confluence-trigger'
        );
      }
    }
  }
}
