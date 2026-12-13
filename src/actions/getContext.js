import { compileIssueContext } from '../services/contextCompiler.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  if (!issueKey) {
    return {
      error: 'Missing issueKey. Provide a Jira issue key such as SHIP-1.',
    };
  }

  try {
    // Pure read-only GET action: compiles live context without mutating Forge KVS
    const state = await compileIssueContext(issueKey, { persist: false });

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
      teamworkGraphQueries: state.teamworkGraphQueries,
      teamworkGraphErrors: state.teamworkGraphErrors,
      aiBuildBrief: state.aiBuildBrief,
    };
  } catch (err) {
    return { error: err.message };
  }
}
