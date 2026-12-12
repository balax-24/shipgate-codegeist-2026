import { asUser, route } from '@forge/api';

const GATE_LABELS = ['shipgate-ready', 'shipgate-review', 'shipgate-blocked'];

function statusToLabel(gateStatus) {
  if (gateStatus === 'READY TO SHIP') return 'shipgate-ready';
  if (gateStatus === 'BLOCKED') return 'shipgate-blocked';
  return 'shipgate-review';
}

function buildGateCommentAdf(state) {
  const acLines = (state.acResults || []).map((ac) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `${ac.verified ? '[PASS]' : '[MISSING]'} ${ac.id}: ${ac.text}`,
          },
        ],
      },
    ],
  }));

  const adrText = state.adrCompliance?.compliant
    ? `ADR Compliance: PASS (${state.adrCompliance.checkedCount || 0} rule(s) checked)`
    : `ADR Compliance: RISK (${state.adrCompliance?.flaggedRules?.map((r) => r.rule).join('; ') || 'Violation detected'})`;

  const content = [
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [
        {
          type: 'text',
          text: `ShipGate Release Gate Report — ${state.gateStatus} (${state.confidenceScore}/100)`,
        },
      ],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: `Context Score: ${state.contextScore}/100 | Ship Confidence: ${state.confidenceScore}/100 | Tests Passed: ${state.testsPassed ? 'Yes' : 'No'} | ${adrText}`,
        },
      ],
    },
  ];

  if (acLines.length > 0) {
    content.push({
      type: 'bulletList',
      content: acLines,
    });
  }

  if (state.lastEvidenceSummary) {
    content.push({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: `Evidence: ${state.lastEvidenceSummary.slice(0, 500)}`,
        },
      ],
    });
  }

  return {
    body: {
      type: 'doc',
      version: 1,
      content,
    },
  };
}

/**
 * Publishes an ADF ShipGate Confidence Report comment on the Jira issue and
 * syncs the JQL-searchable shipgate-* label (`shipgate-ready` / `shipgate-review` / `shipgate-blocked`).
 */
export async function publishGateReportToJira(issueKey, state) {
  const userApi = asUser();
  const result = { commentPublished: false, labelSynced: false, appliedLabel: null };

  try {
    const commentRes = await userApi.requestJira(
      route`/rest/api/3/issue/${issueKey}/comment`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildGateCommentAdf(state)),
      }
    );
    result.commentPublished = commentRes.ok;
  } catch {
    result.commentPublished = false;
  }

  try {
    const targetLabel = statusToLabel(state.gateStatus);
    const issueRes = await userApi.requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=labels`
    );
    if (issueRes.ok) {
      const issueData = await issueRes.json();
      const existingLabels = issueData?.fields?.labels || [];
      const preserved = existingLabels.filter((l) => !GATE_LABELS.includes(l));
      const nextLabels = [...new Set([...preserved, targetLabel])];

      const updateRes = await userApi.requestJira(
        route`/rest/api/3/issue/${issueKey}`,
        {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fields: { labels: nextLabels },
          }),
        }
      );
      if (updateRes.ok) {
        result.labelSynced = true;
        result.appliedLabel = targetLabel;
      }
    }
  } catch {
    result.labelSynced = false;
  }

  return result;
}
