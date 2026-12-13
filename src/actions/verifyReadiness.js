import { runVerifyShipReadiness } from '../services/gateEngine.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  const evidenceSummary = (payload?.evidenceSummary || '').trim();
  const testsPassed = payload?.testsPassed === true || payload?.testsPassed === 'true';
  // Require explicit user confirmation before posting Jira comments or modifying labels
  const postToJira = payload?.postToJira === true || payload?.postToJira === 'true';
  const confirmedAcIds = payload?.confirmedAcIds || [];

  if (!issueKey || !evidenceSummary) {
    return {
      error: 'Both issueKey and evidenceSummary are required.',
    };
  }

  try {
    const state = await runVerifyShipReadiness({
      issueKey,
      evidenceSummary,
      testsPassed,
      confirmedAcIds,
      postComment: postToJira,
      source: 'rovo-or-mcp',
    });

    return {
      issueKey: state.issueKey,
      contextScore: state.contextScore,
      confidenceScore: state.confidenceScore,
      gateStatus: state.gateStatus,
      confidenceBreakdown: state.confidenceBreakdown,
      acResults: state.acResults,
      adrCompliance: state.adrCompliance,
      jiraSync: state.jiraSync,
      lastVerifiedAt: state.lastVerifiedAt,
      confirmationHint: postToJira
        ? 'Posted Gate Report comment and synced label in Jira.'
        : 'Preview saved in ShipGate. Ask user to confirm before calling again with postToJira: true.',
    };
  } catch (err) {
    return { error: err.message };
  }
}
