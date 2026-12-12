import { runVerifyShipReadiness } from '../services/gateEngine.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  const evidenceSummary = (payload?.evidenceSummary || '').trim();
  const testsPassed = payload?.testsPassed === true || payload?.testsPassed === 'true';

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
      lastVerifiedAt: state.lastVerifiedAt,
    };
  } catch (err) {
    return { error: err.message };
  }
}
