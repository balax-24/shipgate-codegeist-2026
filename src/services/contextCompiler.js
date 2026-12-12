import { asUser, getAppContext, route } from '@forge/api';
import {
  adfToText,
  stripHtml,
  extractAcceptanceCriteria,
  extractAdrConstraints,
} from './adfParser.js';
import { computeContextScore } from './scoring.js';
import { getIssueState, saveIssueState, linkPageToIssue } from './storage.js';

/**
 * Queries Atlassian Teamwork Graph for cross-product nodes and linked external PRs.
 * Gracefully degrades if specific curated fields or graph preview edges are absent.
 */
async function fetchTeamworkGraphContext(userApi, issueId, issueKey) {
  if (typeof userApi.requestTeamworkGraph !== 'function') {
    return { available: false, nodes: [], linkedPRs: [], workItem: null, queriesRun: [] };
  }

  const queriesRun = [];
  let nodes = [];
  let linkedPRs = [];
  let workItem = null;
  let available = false;

  const appCtx = getAppContext();
  const cloudId = appCtx?.installContext?.split('/')?.pop();
  const issueAri = cloudId && issueId ? `ari:cloud:jira:${cloudId}:issue/${issueId}` : null;

  if (issueAri) {
    try {
      const workItemQuery = `
        query ShipGateWorkItem($id: ID!) {
          jiraWorkItem(id: $id) {
            id
            key
            summary
            status {
              name
            }
          }
        }
      `;
      const wiRes = await userApi.requestTeamworkGraph(workItemQuery, { id: issueAri });
      if (wiRes.ok) {
        const wiPayload = await wiRes.json();
        if (!wiPayload?.errors?.length && wiPayload?.data?.jiraWorkItem) {
          workItem = wiPayload.data.jiraWorkItem;
          queriesRun.push('jiraWorkItem');
          available = true;
        }
      }
    } catch {
      // Optional depending on tenant Teamwork Graph readiness
    }

    try {
      const prQuery = `
        query ShipGateLinkedPRs($id: ID!) {
          jiraWorkItemLinkedExternalPullRequests(id: $id, first: 10) {
            edges {
              node {
                id
                title
                url
                status
              }
            }
          }
        }
      `;
      const prRes = await userApi.requestTeamworkGraph(prQuery, { id: issueAri });
      if (prRes.ok) {
        const prData = await prRes.json();
        if (!prData?.errors?.length && prData?.data?.jiraWorkItemLinkedExternalPullRequests) {
          const edges = prData.data.jiraWorkItemLinkedExternalPullRequests.edges || [];
          linkedPRs = edges.map((e) => e?.node).filter(Boolean);
          queriesRun.push('jiraWorkItemLinkedExternalPullRequests');
          available = true;
        }
      }
    } catch {
      // Curated PR field optional depending on site connectors
    }
  }

  try {
    const searchQuery = `
      query ShipGateIssueContext($q: String!) {
        search(query: $q, first: 10) {
          nodes {
            id
            title
            type
            url
          }
        }
      }
    `;
    const response = await userApi.requestTeamworkGraph(searchQuery, { q: issueKey });
    if (response.ok) {
      const payload = await response.json();
      if (!payload?.errors?.length && payload?.data?.search) {
        nodes = payload.data.search.nodes || [];
        queriesRun.push('search');
        available = true;
      }
    }
  } catch {
    // Keep going with Jira/Confluence REST hydration
  }

  return { available, nodes, linkedPRs, workItem, queriesRun };
}

function extractConfluencePageIdFromUrl(url = '') {
  const match = url.match(/\/pages\/(\d+)/) || url.match(/pageId=(\d+)/);
  return match ? match[1] : null;
}

async function fetchConfluencePageDetails(userApi, pageId, fallbackTitle = 'Linked Confluence Page') {
  try {
    const res = await userApi.requestConfluence(
      route`/wiki/api/v2/pages/${pageId}?body-format=storage`
    );
    if (!res.ok) {
      return null;
    }
    const page = await res.json();
    const bodyHtml = page?.body?.storage?.value || '';
    const plainText = stripHtml(bodyHtml);
    return {
      id: pageId,
      title: page.title || fallbackTitle,
      versionNumber: page?.version?.number || 1,
      versionCreatedAt: page?.version?.createdAt || null,
      excerpt: plainText.slice(0, 1200),
      constraints: extractAdrConstraints(plainText, page.title || fallbackTitle),
    };
  } catch {
    return null;
  }
}

function buildContextFingerprint({ descriptionText, acceptanceCriteria, linkedDocs }) {
  const acText = acceptanceCriteria.map((a) => a.text).join('|');
  const docsSig = linkedDocs.map((d) => `${d.id || d.url}:${d.versionNumber || 1}`).join('|');
  return `${descriptionText.trim()}::${acText}::${docsSig}`;
}

export function buildMarkdownBrief({
  issueKey,
  summary,
  status,
  priority,
  projectKey,
  epic,
  descriptionText,
  acceptanceCriteria,
  linkedDocs,
  linkedPRs,
  adrConstraints,
  unresolvedBlockers,
  contextScore,
}) {
  const lines = [
    `# ShipGate AI Build Brief — ${issueKey}: ${summary}`,
    `- **Project:** ${projectKey} | **Status:** ${status} | **Priority:** ${priority}`,
    `- **Context Completeness Score:** ${contextScore}/100`,
  ];

  if (epic) {
    lines.push(`- **Parent Epic:** ${epic.key} — ${epic.summary}`);
  }

  lines.push('', '## Description', descriptionText.trim() || '_No description provided._');

  lines.push('', '## Acceptance Criteria');
  if (acceptanceCriteria.length > 0) {
    for (const ac of acceptanceCriteria) {
      lines.push(`- [ ] **${ac.id}:** ${ac.text}`);
    }
  } else {
    lines.push('- _None detected. Define explicit Acceptance Criteria before coding._');
  }

  lines.push('', '## Linked Specs & ADR Guardrails');
  if (linkedDocs.length > 0) {
    for (const doc of linkedDocs) {
      const ver = doc.versionNumber ? ` (v${doc.versionNumber})` : '';
      lines.push(`- **${doc.title}**${ver}${doc.url ? ` — ${doc.url}` : ''}`);
    }
  } else {
    lines.push('- _No linked Confluence ADRs/specs found._');
  }

  if (adrConstraints.length > 0) {
    lines.push('', '### Extracted Engineering Guardrails');
    for (const c of adrConstraints) {
      lines.push(`- **[${c.source}]** ${c.rule}`);
    }
  }

  if (linkedPRs?.length > 0) {
    lines.push('', '## Linked Pull Requests (Teamwork Graph)');
    for (const pr of linkedPRs) {
      lines.push(`- **${pr.title || 'PR'}** (${pr.status || 'Open'}) — ${pr.url || ''}`);
    }
  }

  if (unresolvedBlockers.length > 0) {
    lines.push('', '## Unresolved Blockers');
    for (const b of unresolvedBlockers) {
      lines.push(`- **${b.key}** (${b.status}): ${b.summary}`);
    }
  }

  return lines.join('\n');
}

/**
 * Compiles complete build context for a Jira issue, checks SpecDrift, saves context
 * state to Forge KVS, and returns the structured brief + confidence gate state.
 */
export async function compileIssueContext(issueKey) {
  const userApi = asUser();

  const issueRes = await userApi.requestJira(
    route`/rest/api/3/issue/${issueKey}`
  );
  if (!issueRes.ok) {
    const errText = await issueRes.text();
    throw new Error(`Failed to fetch Jira issue ${issueKey} (${issueRes.status}): ${errText}`);
  }
  const issue = await issueRes.json();
  const fields = issue.fields || {};
  const projectKey = fields.project?.key || issueKey.split('-')[0];
  const summary = fields.summary || issueKey;
  const status = fields.status?.name || 'Unknown';
  const priority = fields.priority?.name || 'Medium';
  const assignee = fields.assignee?.displayName || 'Unassigned';

  const descriptionText = typeof fields.description === 'string'
    ? fields.description
    : adfToText(fields.description);

  const acceptanceCriteria = extractAcceptanceCriteria(descriptionText);

  const epic = fields.parent
    ? {
        key: fields.parent.key,
        summary: fields.parent.fields?.summary || '',
      }
    : null;

  const unresolvedBlockers = [];
  const relatedIssues = [];
  for (const link of fields.issuelinks || []) {
    const linked = link.inwardIssue || link.outwardIssue;
    if (!linked) continue;
    const linkType = link.inwardIssue ? link.type?.inward : link.type?.outward;
    const linkedStatus = linked.fields?.status?.name || 'Unknown';
    const isDone = /done|closed|resolved/i.test(linkedStatus);

    const item = {
      key: linked.key,
      summary: linked.fields?.summary || '',
      status: linkedStatus,
      relation: linkType || 'relates to',
    };
    relatedIssues.push(item);

    if (/is blocked by/i.test(linkType || '') && !isDone) {
      unresolvedBlockers.push(item);
    }
  }

  const [remoteLinksRes, twgResult] = await Promise.all([
    userApi.requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`),
    fetchTeamworkGraphContext(userApi, issue.id, issueKey),
  ]);

  const linkedDocsMap = new Map();
  if (remoteLinksRes.ok) {
    const remoteLinks = await remoteLinksRes.json();
    for (const rl of remoteLinks || []) {
      const url = rl.object?.url || '';
      const title = rl.object?.title || 'Remote Link';
      const pageId = rl.object?.globalId?.match(/pageId=(\d+)/)?.[1] || extractConfluencePageIdFromUrl(url);
      if (pageId || /confluence|wiki/i.test(url)) {
        linkedDocsMap.set(pageId || url, { id: pageId, title, url, source: 'jira-remotelink' });
      }
    }
  }

  for (const node of twgResult.nodes || []) {
    const pageId = extractConfluencePageIdFromUrl(node.url || '');
    if (pageId && !linkedDocsMap.has(pageId)) {
      linkedDocsMap.set(pageId, {
        id: pageId,
        title: node.title || 'Teamwork Graph Document',
        url: node.url || '',
        source: 'teamwork-graph',
      });
    }
  }

  const linkedDocs = [];
  const adrConstraints = [];
  for (const doc of linkedDocsMap.values()) {
    if (doc.id) {
      await linkPageToIssue(doc.id, issueKey);
      const details = await fetchConfluencePageDetails(userApi, doc.id, doc.title);
      if (details) {
        linkedDocs.push({
          ...doc,
          versionNumber: details.versionNumber,
          versionCreatedAt: details.versionCreatedAt,
          excerpt: details.excerpt,
        });
        adrConstraints.push(...details.constraints);
        continue;
      }
    }
    linkedDocs.push(doc);
  }

  const { contextScore, breakdown, warnings } = computeContextScore({
    descriptionText,
    acceptanceCriteria,
    linkedDocs,
    unresolvedBlockers,
  });

  const contextFingerprint = buildContextFingerprint({
    descriptionText,
    acceptanceCriteria,
    linkedDocs,
  });

  const previous = await getIssueState(issueKey);

  // Detect SpecDrift automatically if verified spec/Confluence docs changed since verification
  let specDriftDetected = previous?.specDriftDetected || false;
  let specDriftReason = previous?.specDriftReason || null;

  if (previous?.lastVerifiedAt) {
    const verifiedTime = Date.parse(previous.lastVerifiedAt);
    const updatedDoc = linkedDocs.find(
      (d) => d.versionCreatedAt && Date.parse(d.versionCreatedAt) > verifiedTime
    );
    if (updatedDoc) {
      specDriftDetected = true;
      specDriftReason = `Confluence page "${updatedDoc.title}" (v${updatedDoc.versionNumber}) changed after last verification.`;
    } else if (previous.verifiedFingerprint && previous.verifiedFingerprint !== contextFingerprint) {
      specDriftDetected = true;
      specDriftReason = 'Issue description, Acceptance Criteria, or linked Confluence spec changed after last verification.';
    }
  }

  const aiBuildBrief = buildMarkdownBrief({
    issueKey,
    summary,
    status,
    priority,
    projectKey,
    epic,
    descriptionText,
    acceptanceCriteria,
    linkedDocs,
    linkedPRs: twgResult.linkedPRs,
    adrConstraints,
    unresolvedBlockers,
    contextScore,
  });

  const ideMcpPrompt = `Use the ShipGate MCP Server tools to implement ${issueKey} cleanly:
1. Call get-issue-build-context(issueKey: "${issueKey}") to retrieve all Acceptance Criteria and Confluence ADR guardrails.
2. Implement the changes and run tests, then call analyze-code-diff(issueKey: "${issueKey}", diffText: "<git diff>").
3. Finally call verify-ship-readiness(issueKey: "${issueKey}", evidenceSummary: "<verified ACs>", testsPassed: true).`;

  const resolvedGateStatus =
    unresolvedBlockers.length > 0
      ? 'BLOCKED'
      : specDriftDetected
        ? 'NEEDS REVIEW'
        : previous?.gateStatus || 'NEEDS REVIEW';

  const nextState = await saveIssueState(issueKey, {
    issueKey,
    projectKey,
    summary,
    status,
    priority,
    assignee,
    contextScore,
    contextBreakdown: breakdown,
    warnings,
    acceptanceCriteria,
    linkedDocs: linkedDocs.map(({ id, title, url, source, versionNumber, versionCreatedAt }) => ({
      id,
      title,
      url,
      source,
      versionNumber,
      versionCreatedAt,
    })),
    adrConstraints,
    unresolvedBlockers,
    relatedIssues,
    linkedPRs: twgResult.linkedPRs,
    epic,
    teamworkGraphUsed: twgResult.available,
    teamworkGraphQueries: twgResult.queriesRun,
    teamworkGraphNodeCount: twgResult.nodes.length,
    contextFingerprint,
    verifiedFingerprint: previous?.verifiedFingerprint || null,
    specDriftDetected,
    specDriftReason,
    confidenceScore: previous?.confidenceScore ?? 0,
    gateStatus: resolvedGateStatus,
    acResults: previous?.acResults || [],
    adrCompliance: previous?.adrCompliance || null,
    lastDiffAnalysis: previous?.lastDiffAnalysis || null,
    lastVerifiedAt: previous?.lastVerifiedAt || null,
    lastEvidenceSummary: previous?.lastEvidenceSummary || null,
    aiBuildBrief,
    ideMcpPrompt,
  });

  return nextState;
}
