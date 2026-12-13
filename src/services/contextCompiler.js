import { __getRuntime, asUser, getAppContext, route } from '@forge/api';
import {
  adfToText,
  stripHtml,
  extractAcceptanceCriteria,
  extractAdrConstraints,
} from './adfParser.js';
import { computeContextScore } from './scoring.js';
import { getIssueState, saveIssueState, linkPageToIssue } from './storage.js';

async function executeTwgQuery(userApi, queryName, query, variables) {
  try {
    const res = await userApi.requestTeamworkGraph(query, variables);
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const errMsg = `${queryName}: HTTP ${res.status} ${text.slice(0, 200)}`;
      console.warn('[ShipGate TWG]', errMsg);
      return { ok: false, data: null, error: errMsg };
    }
    const payload = await res.json();
    if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
      const errMsg = `${queryName}: GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`;
      console.warn('[ShipGate TWG]', errMsg);
      return { ok: false, data: payload?.data || null, error: errMsg };
    }
    return { ok: true, data: payload?.data || null, error: null };
  } catch (err) {
    const errMsg = `${queryName}: ${err.message}`;
    console.warn('[ShipGate TWG]', errMsg);
    return { ok: false, data: null, error: errMsg };
  }
}

function resolveCloudId(issue) {
  try {
    const appCtx = getAppContext();
    const ctxCloudId = appCtx?.installation?.contexts?.find((c) => c?.cloudId)?.cloudId;
    if (ctxCloudId) return ctxCloudId;
  } catch {
    // ignore outside Forge runtime
  }
  try {
    const runtime = __getRuntime();
    if (runtime?.contextAri) {
      const fromAri = String(runtime.contextAri).split('/').pop();
      if (fromAri) return fromAri;
    }
  } catch {
    // ignore outside Forge runtime
  }
  const selfMatch = issue?.self?.match(/\/ex\/jira\/([0-9a-f-]+)\//i);
  return selfMatch ? selfMatch[1] : null;
}

/**
 * Queries Atlassian Teamwork Graph using verified schema fields:
 * - jiraWorkItemHierarchy (with ... on JiraWorkItem)
 * - jiraWorkItemLinkedExternalPullRequests (with ... on ExternalPullRequest)
 * - confluencePageOwners (with ... on AtlassianUser)
 * Logs any HTTP or GraphQL errors rather than failing silently.
 */
async function fetchTeamworkGraphContext(userApi, cloudId, issueId, confluencePageIds = []) {
  if (typeof userApi.requestTeamworkGraph !== 'function') {
    return {
      available: false,
      hierarchyItems: [],
      linkedPRs: [],
      confluenceOwners: [],
      queriesRun: [],
      errors: ['requestTeamworkGraph API not present in runtime'],
    };
  }

  const queriesRun = [];
  const errors = [];
  let hierarchyItems = [];
  let linkedPRs = [];
  const confluenceOwners = [];

  const issueAri = cloudId && issueId ? `ari:cloud:jira:${cloudId}:issue/${issueId}` : null;

  if (issueAri) {
    const hierarchyQuery = `
      query ShipGateHierarchy($id: ID!) {
        jiraWorkItemHierarchy(id: $id, first: 15) {
          edges {
            node {
              ... on JiraWorkItem {
                id
                key
                summary
                webUrl
                status {
                  name
                  statusCategory {
                    key
                  }
                }
              }
            }
          }
        }
      }
    `;
    const hierRes = await executeTwgQuery(userApi, 'jiraWorkItemHierarchy', hierarchyQuery, {
      id: issueAri,
    });
    if (hierRes.ok && hierRes.data?.jiraWorkItemHierarchy) {
      queriesRun.push('jiraWorkItemHierarchy');
      hierarchyItems = (hierRes.data.jiraWorkItemHierarchy.edges || [])
        .map((e) => e?.node)
        .filter((n) => n && n.key);
    } else if (hierRes.error) {
      errors.push(hierRes.error);
    }

    const prQuery = `
      query ShipGateLinkedPRs($id: ID!) {
        jiraWorkItemLinkedExternalPullRequests(id: $id, first: 10) {
          edges {
            node {
              ... on ExternalPullRequest {
                id
                title
                url
                status
                reviewStatus
              }
            }
          }
        }
      }
    `;
    const prRes = await executeTwgQuery(
      userApi,
      'jiraWorkItemLinkedExternalPullRequests',
      prQuery,
      { id: issueAri }
    );
    if (prRes.ok && prRes.data?.jiraWorkItemLinkedExternalPullRequests) {
      queriesRun.push('jiraWorkItemLinkedExternalPullRequests');
      linkedPRs = (prRes.data.jiraWorkItemLinkedExternalPullRequests.edges || [])
        .map((e) => e?.node)
        .filter((n) => n && (n.title || n.url));
    } else if (prRes.error) {
      errors.push(prRes.error);
    }
  } else {
    errors.push('Could not construct issue ARI (missing cloudId or issueId).');
  }

  if (cloudId && confluencePageIds.length > 0) {
    const pageAri = `ari:cloud:confluence:${cloudId}:page/${confluencePageIds[0]}`;
    const ownerQuery = `
      query ShipGatePageOwners($id: ID!) {
        confluencePageOwners(id: $id, first: 5) {
          edges {
            node {
              ... on AtlassianUser {
                id
                name
              }
            }
          }
        }
      }
    `;
    const ownerRes = await executeTwgQuery(userApi, 'confluencePageOwners', ownerQuery, {
      id: pageAri,
    });
    if (ownerRes.ok && ownerRes.data?.confluencePageOwners) {
      queriesRun.push('confluencePageOwners');
      for (const edge of ownerRes.data.confluencePageOwners.edges || []) {
        if (edge?.node?.name) {
          confluenceOwners.push(edge.node.name);
        }
      }
    } else if (ownerRes.error) {
      errors.push(ownerRes.error);
    }
  }

  return {
    available: queriesRun.length > 0,
    hierarchyItems,
    linkedPRs,
    confluenceOwners,
    queriesRun,
    errors,
  };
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
      lines.push(`- **${pr.title || 'PR'}** (${pr.status || 'OPEN'}) — ${pr.url || ''}`);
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
 * Compiles complete build context for a Jira issue and checks SpecDrift.
 * When `persist` is false (used by read-only GET actions), returns the compiled
 * state without mutating Forge KVS.
 */
export async function compileIssueContext(issueKey, { persist = true } = {}) {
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

  const remoteLinksRes = await userApi.requestJira(
    route`/rest/api/3/issue/${issueKey}/remotelink`
  );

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

  const confluencePageIds = [...linkedDocsMap.values()]
    .map((d) => d.id)
    .filter(Boolean);

  const cloudId = resolveCloudId(issue);
  const twgResult = await fetchTeamworkGraphContext(
    userApi,
    cloudId,
    issue.id,
    confluencePageIds
  );

  const linkedDocs = [];
  const adrConstraints = [];
  for (const doc of linkedDocsMap.values()) {
    if (doc.id) {
      if (persist) {
        await linkPageToIssue(doc.id, issueKey);
      }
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
3. Preview readiness with verify-ship-readiness(issueKey: "${issueKey}", evidenceSummary: "<verified ACs>", testsPassed: true, postToJira: false), then confirm before setting postToJira: true.`;

  const resolvedGateStatus =
    unresolvedBlockers.length > 0
      ? 'BLOCKED'
      : specDriftDetected
        ? 'NEEDS REVIEW'
        : previous?.gateStatus || 'NEEDS REVIEW';

  const compiledState = {
    issueKey,
    projectKey,
    summary,
    status,
    priority,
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
    teamworkGraphNodeCount: twgResult.hierarchyItems.length + twgResult.linkedPRs.length,
    teamworkGraphHierarchy: twgResult.hierarchyItems,
    teamworkGraphOwners: twgResult.confluenceOwners,
    teamworkGraphErrors: twgResult.errors,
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
  };

  if (!persist) {
    return compiledState;
  }

  return await saveIssueState(issueKey, compiledState);
}
