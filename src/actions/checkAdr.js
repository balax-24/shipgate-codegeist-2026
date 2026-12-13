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
    // Pure read-only GET action
    const result = await runAdrComplianceCheck(issueKey, implementationSummary, {
      persist: false,
    });
    return {
      issueKey: result.issueKey,
      compliant: result.adrCompliance.compliant,
      checkedCount: result.adrCompliance.checkedCount,
      possibleConflicts: result.adrCompliance.possibleConflicts,
      note: result.adrCompliance.note,
      constraintsChecked: result.constraintsChecked,
    };
  } catch (err) {
    return { error: err.message };
  }
}
