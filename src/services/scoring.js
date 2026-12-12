/**
 * Deterministic, explainable Context Completeness, ADR Compliance, Diff Hygiene,
 * and Ship Confidence scoring engine.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'when', 'then',
  'given', 'must', 'should', 'have', 'been', 'will', 'are', 'was', 'were',
  'not', 'can', 'all', 'any', 'user', 'users', 'system', 'able', 'only',
]);

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function computeContextScore({
  descriptionText = '',
  acceptanceCriteria = [],
  linkedDocs = [],
  unresolvedBlockers = [],
}) {
  const hasRichDescription = descriptionText.trim().length > 50;
  const hasAcceptanceCriteria = acceptanceCriteria.length > 0;
  const hasLinkedDocs = linkedDocs.length > 0;
  const hasNoBlockers = unresolvedBlockers.length === 0;

  const breakdown = {
    descriptionPoints: hasRichDescription ? 30 : descriptionText.trim().length > 0 ? 10 : 0,
    acceptanceCriteriaPoints: hasAcceptanceCriteria ? 30 : 0,
    linkedDocsPoints: hasLinkedDocs ? 25 : 0,
    noBlockersPoints: hasNoBlockers ? 15 : 0,
  };

  const contextScore =
    breakdown.descriptionPoints +
    breakdown.acceptanceCriteriaPoints +
    breakdown.linkedDocsPoints +
    breakdown.noBlockersPoints;

  const warnings = [];
  if (!hasRichDescription) warnings.push('Issue description is missing or too brief (< 50 chars).');
  if (!hasAcceptanceCriteria) warnings.push('No explicit Acceptance Criteria bullets or checkboxes found.');
  if (!hasLinkedDocs) warnings.push('No linked Confluence ADR or Spec found via Teamwork Graph.');
  if (!hasNoBlockers) {
    warnings.push(`${unresolvedBlockers.length} unresolved blocking issue(s): ${unresolvedBlockers.map((b) => b.key).join(', ')}.`);
  }

  return { contextScore, breakdown, warnings };
}

export function evaluateEvidenceAgainstACs(acceptanceCriteria = [], evidenceSummary = '') {
  if (acceptanceCriteria.length === 0) {
    const hasEvidence = evidenceSummary.trim().length >= 20;
    return {
      matchedACs: [],
      missingACs: [],
      coverageRatio: hasEvidence ? 0.75 : 0.25,
      note: 'No explicit Acceptance Criteria defined on ticket; fallback evidence check applied.',
    };
  }

  const evidenceLower = evidenceSummary.toLowerCase();
  const evidenceTokens = new Set(tokenize(evidenceSummary));

  const matchedACs = [];
  const missingACs = [];

  for (const ac of acceptanceCriteria) {
    const explicitMention = evidenceLower.includes(ac.id.toLowerCase());
    const acTokens = tokenize(ac.text);
    const overlapCount = acTokens.filter((t) => evidenceTokens.has(t)).length;
    const overlapRatio = acTokens.length > 0 ? overlapCount / acTokens.length : 0;

    if (explicitMention || overlapRatio >= 0.3 || overlapCount >= 2) {
      matchedACs.push({ ...ac, verified: true, confidence: explicitMention ? 'explicit' : 'semantic-token-match' });
    } else {
      missingACs.push({ ...ac, verified: false });
    }
  }

  const coverageRatio = matchedACs.length / acceptanceCriteria.length;
  return { matchedACs, missingACs, coverageRatio };
}

export function evaluateAdrCompliance(constraints = [], implementationSummary = '') {
  if (constraints.length === 0) {
    return {
      compliant: true,
      checkedCount: 0,
      flaggedRules: [],
      satisfiedRequirements: [],
      note: 'No normative ADR constraints extracted from linked Confluence docs.',
    };
  }

  const summaryLower = implementationSummary.toLowerCase();
  const summaryTokens = new Set(tokenize(implementationSummary));
  const flaggedRules = [];
  const satisfiedRequirements = [];

  for (const item of constraints) {
    const ruleLower = item.rule.toLowerCase();

    // 1. Check explicit negative rules ("must not X", "never X", "shall not X", "avoid X")
    const negMatch = ruleLower.match(/(?:must\s+not|never|shall\s+not|avoid)\s+(?:use\s+|store\s+|expose\s+|hardcode\s+|bypass\s+)?([^.;!\n]{3,90})/i);
    if (negMatch) {
      const forbiddenClause = negMatch[1].trim();
      const forbiddenTokens = tokenize(forbiddenClause).filter(
        (t) => !['use', 'store', 'expose', 'hardcode', 'bypass', 'data'].includes(t)
      );
      if (forbiddenTokens.length > 0) {
        const matchedTokens = forbiddenTokens.filter((t) => summaryLower.includes(t));
        const matchRatio = matchedTokens.length / forbiddenTokens.length;
        const negatedInSummary = matchedTokens.some((t) =>
          new RegExp(`(?:no|without|removed|avoided|never|not)\\s+(?:[a-z0-9_-]+\\s+){0,2}${t}`, 'i').test(summaryLower)
        );

        if ((matchRatio >= 0.6 || matchedTokens.length >= 2) && !negatedInSummary) {
          flaggedRules.push({
            ...item,
            reason: `Implementation mentions "${matchedTokens.join(', ')}" which may violate rule: "${item.rule}"`,
          });
        }
      }
      continue;
    }

    // 2. Check positive mandatory requirements ("must use X", "required", "always")
    const posMatch = ruleLower.match(/(?:must\s+use|must\s+be|always\s+use|required\s+to)\s+([^.;!\n]{3,90})/i);
    if (posMatch) {
      const reqTokens = tokenize(posMatch[1]).filter(
        (t) => !['use', 'using', 'used', 'with', 'must', 'always'].includes(t)
      );
      const matched = reqTokens.filter((t) => summaryTokens.has(t));
      if (reqTokens.length > 0 && matched.length >= Math.min(2, reqTokens.length)) {
        satisfiedRequirements.push(item);
      }
    }
  }

  return {
    compliant: flaggedRules.length === 0,
    checkedCount: constraints.length,
    flaggedRules,
    satisfiedRequirements,
    note: flaggedRules.length === 0
      ? `Checked ${constraints.length} ADR constraint(s) with no violations detected.`
      : `${flaggedRules.length} potential ADR compliance risk(s) detected.`,
  };
}

const SECURITY_HYGIENE_CHECKS = [
  {
    id: 'SEC-LOCALSTORAGE',
    pattern: /\blocalStorage\.(?:setItem|getItem)\b/i,
    severity: 'high',
    message: 'Detected browser localStorage usage in diff; verify no sensitive tokens or secrets are persisted client-side.',
  },
  {
    id: 'SEC-HARDCODED-SECRET',
    pattern: /(?:api[_-]?key|secret|password|private[_-]?key|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}['"]/i,
    severity: 'high',
    message: 'Detected potential hardcoded credential or token literal in diff.',
  },
  {
    id: 'SEC-TLS-DISABLED',
    pattern: /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0/i,
    severity: 'high',
    message: 'Detected disabled TLS certificate verification in diff.',
  },
  {
    id: 'SEC-EVAL',
    pattern: /\beval\s*\(|new\s+Function\s*\(/i,
    severity: 'medium',
    message: 'Detected dynamic code execution (eval / new Function) in diff.',
  },
];

/**
 * Analyzes a unified git diff or code change summary against Acceptance Criteria,
 * Confluence ADR constraints, and built-in security/testing hygiene checks.
 */
export function analyzeDiffPayload(diffText = '', acceptanceCriteria = [], adrConstraints = []) {
  const fileMatches = [...diffText.matchAll(/^(?:\+\+\+\s+b\/|diff --git a\/\S+\s+b\/)([^\s\n]+)/gm)].map(
    (m) => m[1]
  );
  const changedFiles = [...new Set(fileMatches)];

  const hasTestFiles =
    changedFiles.some((f) => /\.(test|spec)\.[jt]sx?$|__tests__|_test\./i.test(f)) ||
    /\b(describe|it|test|expect|assert)\s*\(/i.test(diffText);

  const securityFindings = [];
  for (const check of SECURITY_HYGIENE_CHECKS) {
    if (check.pattern.test(diffText)) {
      securityFindings.push({
        id: check.id,
        severity: check.severity,
        message: check.message,
      });
    }
  }

  const acEvaluation = evaluateEvidenceAgainstACs(acceptanceCriteria, diffText);
  const adrEvaluation = evaluateAdrCompliance(adrConstraints, diffText);

  return {
    changedFiles,
    changedFileCount: changedFiles.length,
    hasTestSignals: hasTestFiles,
    securityFindings,
    acEvaluation,
    adrEvaluation,
    readyForVerification:
      adrEvaluation.compliant &&
      securityFindings.filter((f) => f.severity === 'high').length === 0,
  };
}

export function computeShipConfidence({
  contextScore = 0,
  acCoverageRatio = 0,
  testsPassed = false,
  adrCompliant = true,
  unresolvedBlockers = [],
  specDriftDetected = false,
}) {
  const contextContribution = Math.round(contextScore * 0.3);
  const acContribution = Math.round(acCoverageRatio * 35);
  const testContribution = testsPassed ? 20 : 0;
  const adrContribution = adrCompliant ? 15 : 0;

  let confidenceScore = contextContribution + acContribution + testContribution + adrContribution;
  if (specDriftDetected) {
    confidenceScore = Math.max(0, confidenceScore - 20);
  }
  confidenceScore = Math.max(0, Math.min(100, confidenceScore));

  let gateStatus = 'NEEDS REVIEW';
  if (unresolvedBlockers.length > 0 || confidenceScore < 60 || !adrCompliant) {
    gateStatus = 'BLOCKED';
  } else if (confidenceScore >= 85 && testsPassed && !specDriftDetected) {
    gateStatus = 'READY TO SHIP';
  }

  return {
    confidenceScore,
    gateStatus,
    breakdown: {
      contextContribution,
      acContribution,
      testContribution,
      adrContribution,
      specDriftPenalty: specDriftDetected ? -20 : 0,
    },
  };
}
