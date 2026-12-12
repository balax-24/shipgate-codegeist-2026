import { asUser, route } from '@forge/api';
import { compileIssueContext } from './contextCompiler.js';
import {
  evaluateEvidenceAgainstACs,
  evaluateAdrCompliance,
  analyzeDiffPayload,
  computeShipConfidence,
} from './scoring.js';
import {
  getIssueState,
  saveIssueState,
  appendIssueAudit,
  getProjectIssueKeys,
} from './storage.js';
import { publishGateReportToJira } from './jiraPublisher.js';

export async function runAdrComplianceCheck(issueKey, implementationSummary) {
  const contextState = await compileIssueContext(issueKey);
  const adrResult = evaluateAdrCompliance(contextState.adrConstraints, implementationSummary);

  const updated = await saveIssueState(issueKey, {
    ...contextState,
    adrCompliance: adrResult,
  });

  await appendIssueAudit(issueKey, {
    source: 'adr-check',
    action: 'check_adr_compliance',
    compliant: adrResult.compliant,
    summary: adrResult.note,
  });

  return {
    issueKey,
    adrCompliance: adrResult,
    constraintsChecked: contextState.adrConstraints,
    state: updated,
  };
}

export async function runDiffAnalysis(issueKey, diffText, source = 'mcp') {
  const contextState = await compileIssueContext(issueKey);
  const diffAnalysis = analyzeDiffPayload(
    diffText,
    contextState.acceptanceCriteria,
    contextState.adrConstraints
  );

  const updated = await saveIssueState(issueKey, {
    ...contextState,
    lastDiffAnalysis: {
      ...diffAnalysis,
      analyzedAt: new Date().toISOString(),
    },
    adrCompliance: diffAnalysis.adrEvaluation,
  });

  await appendIssueAudit(issueKey, {
    source,
    action: 'analyze_code_diff',
    summary: `Diff analyzed (${diffAnalysis.changedFileCount} files, ${diffAnalysis.securityFindings.length} security flags, ADR compliant: ${diffAnalysis.adrEvaluation.compliant})`,
  });

  return {
    issueKey,
    diffAnalysis,
    state: updated,
  };
}

export async function runVerifyShipReadiness({
  issueKey,
  evidenceSummary,
  testsPassed,
  source = 'mcp',
  postComment = true,
}) {
  const contextState = await compileIssueContext(issueKey);
  const acEval = evaluateEvidenceAgainstACs(contextState.acceptanceCriteria, evidenceSummary);
  const adrEval = evaluateAdrCompliance(contextState.adrConstraints, evidenceSummary);

  const confidence = computeShipConfidence({
    contextScore: contextState.contextScore,
    acCoverageRatio: acEval.coverageRatio,
    testsPassed: Boolean(testsPassed),
    adrCompliant: adrEval.compliant,
    unresolvedBlockers: contextState.unresolvedBlockers,
    specDriftDetected: false,
  });

  const acResults = [
    ...acEval.matchedACs,
    ...acEval.missingACs,
  ].sort((a, b) => a.id.localeCompare(b.id));

  const verifiedAt = new Date().toISOString();
  const nextState = await saveIssueState(issueKey, {
    ...contextState,
    confidenceScore: confidence.confidenceScore,
    gateStatus: confidence.gateStatus,
    confidenceBreakdown: confidence.breakdown,
    acResults,
    adrCompliance: adrEval,
    testsPassed: Boolean(testsPassed),
    specDriftDetected: false,
    specDriftReason: null,
    verifiedFingerprint: contextState.contextFingerprint,
    lastEvidenceSummary: evidenceSummary,
    lastVerifiedAt: verifiedAt,
  });

  let jiraSync = { commentPublished: false, labelSynced: false, appliedLabel: null };
  if (postComment) {
    jiraSync = await publishGateReportToJira(issueKey, nextState);
  }

  await appendIssueAudit(issueKey, {
    source,
    action: 'verify_ship_readiness',
    confidenceScore: confidence.confidenceScore,
    gateStatus: confidence.gateStatus,
    testsPassed: Boolean(testsPassed),
    commentPublished: jiraSync.commentPublished,
    labelSynced: jiraSync.labelSynced,
    summary: `${confidence.gateStatus} (${confidence.confidenceScore}/100) — ${acEval.matchedACs.length}/${contextState.acceptanceCriteria.length || 0} ACs verified${jiraSync.commentPublished ? ' · Jira report posted' : ''}`,
  });

  return { ...nextState, jiraSync };
}

/**
 * Fetches recent issues for a Jira project via JQL search and merges any saved
 * ShipGate scores from Forge KVS.
 */
export async function listProjectIssuesWithScores(projectKey, maxResults = 25) {
  const userApi = asUser();
  const jql = `project = "${projectKey}" ORDER BY updated DESC`;
  const searchRes = await userApi.requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&maxResults=${maxResults}&fields=summary,status,priority,issuetype`
  );

  let jiraIssues = [];
  if (searchRes.ok) {
    const data = await searchRes.json();
    jiraIssues = data.issues || [];
  } else {
    const trackedKeys = await getProjectIssueKeys(projectKey);
    const states = await Promise.all(trackedKeys.map((k) => getIssueState(k)));
    return states.filter(Boolean);
  }

  const enriched = await Promise.all(
    jiraIssues.map(async (issue) => {
      const saved = await getIssueState(issue.key);
      return {
        issueKey: issue.key,
        projectKey,
        summary: issue.fields?.summary || issue.key,
        status: issue.fields?.status?.name || 'Unknown',
        priority: issue.fields?.priority?.name || 'Medium',
        issueType: issue.fields?.issuetype?.name || 'Task',
        contextScore: saved?.contextScore ?? null,
        confidenceScore: saved?.confidenceScore ?? null,
        gateStatus: saved?.gateStatus || 'NOT SCANNED',
        specDriftDetected: Boolean(saved?.specDriftDetected),
        lastVerifiedAt: saved?.lastVerifiedAt || null,
        warningsCount: saved?.warnings?.length ?? 0,
      };
    })
  );

  return enriched;
}
