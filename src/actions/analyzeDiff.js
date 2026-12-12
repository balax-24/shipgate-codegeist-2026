import { runDiffAnalysis } from '../services/gateEngine.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  const diffText = (payload?.diffText || '').trim();

  if (!issueKey || !diffText) {
    return {
      error: 'Both issueKey and diffText are required.',
    };
  }

  try {
    const result = await runDiffAnalysis(issueKey, diffText, 'rovo-or-mcp');
    return {
      issueKey: result.issueKey,
      changedFiles: result.diffAnalysis.changedFiles,
      hasTestSignals: result.diffAnalysis.hasTestSignals,
      securityFindings: result.diffAnalysis.securityFindings,
      adrCompliance: result.diffAnalysis.adrEvaluation,
      matchedACs: result.diffAnalysis.acEvaluation.matchedACs,
      missingACs: result.diffAnalysis.acEvaluation.missingACs,
      readyForVerification: result.diffAnalysis.readyForVerification,
    };
  } catch (err) {
    return { error: err.message };
  }
}
