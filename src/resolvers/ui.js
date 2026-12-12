import { makeResolver } from '@forge/resolver';
import { compileIssueContext } from '../services/contextCompiler.js';
import { getIssueState, getIssueAudit, appendIssueAudit } from '../services/storage.js';
import {
  runVerifyShipReadiness,
  runDiffAnalysis,
  listProjectIssuesWithScores,
} from '../services/gateEngine.js';

export const handler = makeResolver({
  getIssueDashboard: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    let state = await getIssueState(issueKey);
    if (!state) {
      state = await compileIssueContext(issueKey);
    }
    const audit = await getIssueAudit(issueKey);
    return { state, audit };
  },

  compileContext: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    const state = await compileIssueContext(issueKey);
    const audit = await appendIssueAudit(issueKey, {
      source: 'jira-ui',
      action: 'compile_context',
      summary: `Refreshed context (${state.contextScore}/100, ${state.acceptanceCriteria.length} ACs)`,
    });
    return { state, audit };
  },

  analyzeDiff: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    const result = await runDiffAnalysis(issueKey, payload?.diffText || '', 'jira-ui');
    const audit = await getIssueAudit(issueKey);
    return { state: result.state, diffAnalysis: result.diffAnalysis, audit };
  },

  verifyReadiness: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    const state = await runVerifyShipReadiness({
      issueKey,
      evidenceSummary: payload?.evidenceSummary || '',
      testsPassed: Boolean(payload?.testsPassed),
      postComment: payload?.postComment !== false,
      source: 'jira-ui',
    });
    const audit = await getIssueAudit(issueKey);
    return { state, audit };
  },

  getProjectBoard: async ({ payload, context }) => {
    const projectKey = payload?.projectKey || context?.extension?.project?.key;
    if (!projectKey) {
      throw new Error('Could not resolve projectKey from Jira context.');
    }

    const issues = await listProjectIssuesWithScores(projectKey, 25);
    return { projectKey, issues };
  },

  scanProjectIssues: async ({ payload, context }) => {
    const projectKey = payload?.projectKey || context?.extension?.project?.key;
    if (!projectKey) {
      throw new Error('Could not resolve projectKey from Jira context.');
    }

    const current = await listProjectIssuesWithScores(projectKey, 15);
    const BATCH_SIZE = 5;
    for (let i = 0; i < current.length; i += BATCH_SIZE) {
      await Promise.all(
        current.slice(i, i + BATCH_SIZE).map((item) => compileIssueContext(item.issueKey))
      );
    }
    const refreshed = await listProjectIssuesWithScores(projectKey, 25);
    return { projectKey, issues: refreshed };
  },

  scanSingleIssue: async ({ payload }) => {
    const issueKey = payload?.issueKey;
    if (!issueKey) {
      throw new Error('issueKey is required.');
    }
    const state = await compileIssueContext(issueKey);
    return { state };
  },
});
