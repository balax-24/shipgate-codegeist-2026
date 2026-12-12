import { runAdrComplianceCheck } from '../services/gateEngine.js';

export async function run(payload) {
  const issueKey = (payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  const implementationSummary = (payload?.implementationSummary || '').trim();

  if (!issueKey || !implementationSummary) {
    return {
      error: 'Both issueKey and implementationSummary are required.',
    };
  }

  try {
    const result = await runAdrComplianceCheck(issueKey, implementationSummary);
    return {
      issueKey: result.issueKey,
      compliant: result.adrCompliance.compliant,
      checkedCount: result.adrCompliance.checkedCount,
      flaggedRules: result.adrCompliance.flaggedRules,
      note: result.adrCompliance.note,
      constraintsChecked: result.constraintsChecked,
    };
  } catch (err) {
    return { error: err.message };
  }
}
