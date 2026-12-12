import { compileIssueContext } from '../services/contextCompiler.js';
import { appendIssueAudit } from '../services/storage.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  if (!issueKey) {
    return {
      error: 'Missing issueKey. Provide a Jira issue key such as SHIP-1.',
    };
  }

  try {
    const state = await compileIssueContext(issueKey);
    await appendIssueAudit(issueKey, {
      source: 'rovo-or-mcp',
      action: 'get_issue_build_context',
      summary: `Compiled build context (${state.contextScore}/100, ${state.acceptanceCriteria.length} ACs, ${state.adrConstraints.length} ADR rules)`,
    });

    return {
      issueKey: state.issueKey,
      summary: state.summary,
      status: state.status,
      contextScore: state.contextScore,
      confidenceScore: state.confidenceScore,
      gateStatus: state.gateStatus,
      warnings: state.warnings,
      acceptanceCriteria: state.acceptanceCriteria,
      adrConstraints: state.adrConstraints,
      unresolvedBlockers: state.unresolvedBlockers,
      linkedDocs: state.linkedDocs,
      teamworkGraphUsed: state.teamworkGraphUsed,
      aiBuildBrief: state.aiBuildBrief,
    };
  } catch (err) {
    return { error: err.message };
  }
}
