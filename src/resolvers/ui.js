import { asUser, route } from '@forge/api';
import { makeResolver } from '@forge/resolver';
import { compileIssueContext } from '../services/contextCompiler.js';
import { getIssueState, getIssueAudit, appendIssueAudit } from '../services/storage.js';
import {
  runVerifyShipReadiness,
  runDiffAnalysis,
  listProjectIssuesWithScores,
} from '../services/gateEngine.js';

async function assertUserCanViewIssue(issueKey) {
  const res = await asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=key`
  );
  if (!res.ok) {
    throw new Error(`Permission denied or Jira issue ${issueKey} not accessible (${res.status}).`);
  }
}

export const handler = makeResolver({
  getIssueDashboard: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    // Enforce Jira ACL check before returning any cached Forge KVS data
    await assertUserCanViewIssue(issueKey);

    let state = await getIssueState(issueKey);
    if (!state) {
      state = await compileIssueContext(issueKey, { persist: true });
    }
    const audit = await getIssueAudit(issueKey);
    return { state, audit };
  },

  compileContext: async ({ payload, context }) => {
    const issueKey = payload?.issueKey || context?.extension?.issue?.key;
    if (!issueKey) {
      throw new Error('Could not resolve issueKey from Jira context.');
    }

    const state = await compileIssueContext(issueKey, { persist: true });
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

    const result = await runDiffAnalysis(issueKey, payload?.diffText || '', 'jira-ui', {
      persist: true,
    });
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
      confirmedAcIds: payload?.confirmedAcIds || [],
      adrOverrideConfirmed: Boolean(payload?.adrOverrideConfirmed),
      postComment: Boolean(payload?.postComment),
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
        current
          .slice(i, i + BATCH_SIZE)
          .map((item) => compileIssueContext(item.issueKey, { persist: true }))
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
    const state = await compileIssueContext(issueKey, { persist: true });
    return { state };
  },

  createSampleIssue: async ({ payload, context }) => {
    const projectKey = payload?.projectKey || context?.extension?.project?.key;
    if (!projectKey) {
      throw new Error('Could not resolve projectKey from Jira context.');
    }

    const userApi = asUser();
    const issuePayload = {
      fields: {
        project: { key: projectKey },
        summary: '[Sample] Implement OAuth 2.1 refresh token rotation',
        issuetype: { name: 'Task' },
        description: {
          type: 'doc',
          version: 1,
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Sample ticket created by ShipGate for judge testing. Implement secure OAuth 2.1 refresh token rotation to prevent token replay attacks.',
                },
              ],
            },
            {
              type: 'heading',
              attrs: { level: 3 },
              content: [{ type: 'text', text: 'Acceptance Criteria' }],
            },
            {
              type: 'bulletList',
              content: [
                {
                  type: 'listItem',
                  content: [
                    {
                      type: 'paragraph',
                      content: [{ type: 'text', text: 'Rotate refresh tokens on every token refresh call' }],
                    },
                  ],
                },
                {
                  type: 'listItem',
                  content: [
                    {
                      type: 'paragraph',
                      content: [{ type: 'text', text: 'Invalidate entire token family on reuse detection' }],
                    },
                  ],
                },
                {
                  type: 'listItem',
                  content: [
                    {
                      type: 'paragraph',
                      content: [{ type: 'text', text: 'Return HTTP 401 on expired or revoked refresh tokens' }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    };

    const createRes = await userApi.requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(issuePayload),
    });

    if (!createRes.ok) {
      // Retry once with Story if Task is unavailable in this project's issue type scheme
      issuePayload.fields.issuetype = { name: 'Story' };
      const retryRes = await userApi.requestJira(route`/rest/api/3/issue`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(issuePayload),
      });
      if (!retryRes.ok) {
        const errText = await retryRes.text().catch(() => '');
        throw new Error(`Could not create sample issue in ${projectKey} (${retryRes.status}): ${errText}`);
      }
      const created = await retryRes.json();
      await compileIssueContext(created.key, { persist: true });
      const issues = await listProjectIssuesWithScores(projectKey, 25);
      return { createdKey: created.key, issues };
    }

    const created = await createRes.json();
    await compileIssueContext(created.key, { persist: true });
    const issues = await listProjectIssuesWithScores(projectKey, 25);
    return { createdKey: created.key, issues };
  },
});
