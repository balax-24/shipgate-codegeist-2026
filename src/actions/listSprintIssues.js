import { listProjectIssuesWithScores } from '../services/gateEngine.js';

export async function run(payload) {
  const projectKey = (
    payload?.projectKey ||
    payload?.context?.jira?.projectKey ||
    ''
  )
    .trim()
    .toUpperCase();

  if (!projectKey) {
    return {
      error: 'Missing projectKey. Provide a Jira project key such as SHIP.',
    };
  }

  try {
    const issues = await listProjectIssuesWithScores(projectKey, 25);
    const readyCount = issues.filter((i) => i.gateStatus === 'READY TO SHIP').length;
    const blockedCount = issues.filter((i) => i.gateStatus === 'BLOCKED').length;

    return {
      projectKey,
      totalIssues: issues.length,
      readyToShipCount: readyCount,
      blockedCount,
      issues,
    };
  } catch (err) {
    return { error: err.message };
  }
}
