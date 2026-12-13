/**
 * Deterministic, explainable Context Completeness, ADR Compliance, Diff Hygiene,
 * and Ship Confidence scoring engine.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'when', 'then',
  'given', 'must', 'should', 'have', 'been', 'will', 'are', 'was', 'were',
  'not', 'can', 'all', 'any', 'user', 'users', 'system', 'able', 'only',
]);

const NEGATIVE_STATUS_RE = /\b(not\s+done|not\s+complete|not\s+implemented|not\s+verified|not\s+passing|not\s+met|todo|pending|incomplete|missing|failed|fail|failing|skipped|wip|unverified|blocked)\b/i;

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

/**
 * Extracts only added code lines (`+...`, excluding `+++ ...` headers) when input
 * is a unified git diff; falls back to full text for non-diff prose summaries.
 */
export function extractAddedDiffLines(diffText = '') {
  if (!diffText || typeof diffText !== 'string') {
    return { isUnifiedDiff: false, addedText: '', changedFiles: [] };
  }

  const fileMatches = [
    ...diffText.matchAll(/^(?:\+\+\+\s+b\/|diff --git a\/\S+\s+b\/)([^\s\n]+)/gm),
  ].map((m) => m[1]);
  const changedFiles = [...new Set(fileMatches)];

  const lines = diffText.split('\n');
  const hasDiffMarkers =
    changedFiles.length > 0 ||
    lines.some((l) => /^@@\s+-\d+/.test(l) || /^---\s+/.test(l) || /^\+\+\+\s+/.test(l));

  if (!hasDiffMarkers) {
    // Check if lines themselves look like +/- diff hunks
    const plusMinusLines = lines.filter((l) => /^[+-][^+-]/.test(l));
    if (plusMinusLines.length === 0) {
      return { isUnifiedDiff: false, addedText: diffText, changedFiles };
    }
  }

  const addedLines = lines
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1));

  return {
    isUnifiedDiff: true,
    addedText: addedLines.join('\n'),
    changedFiles,
  };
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

/**
 * Evaluates evidence and optional explicit human AC confirmations against ticket ACs.
 * - Uses strict word-boundary AC ID matching (`AC-1` will not match `AC-10`).
 * - Rejects negated AC statements (`"AC-1 is not done"` / `"AC-1 pending"`).
 * - Requires strong semantic overlap (>= 50% of meaningful tokens) when IDs aren't cited.
 */
export function evaluateEvidenceAgainstACs(
  acceptanceCriteria = [],
  evidenceSummary = '',
  confirmedAcIds = []
) {
  const confirmedSet = new Set(
    (Array.isArray(confirmedAcIds) ? confirmedAcIds : String(confirmedAcIds || '').split(','))
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
  );

  if (acceptanceCriteria.length === 0) {
    const hasEvidence = evidenceSummary.trim().length >= 20;
    return {
      matchedACs: [],
      missingACs: [],
      coverageRatio: hasEvidence ? 0.75 : 0.25,
      note: 'No explicit Acceptance Criteria defined on ticket; fallback evidence check applied.',
    };
  }

  const sentences = evidenceSummary
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const matchedACs = [];
  const missingACs = [];

  for (const ac of acceptanceCriteria) {
    if (confirmedSet.has(ac.id.toUpperCase())) {
      matchedACs.push({
        ...ac,
        verified: true,
        confidence: 'human-confirmed',
        quotedEvidence: 'Confirmed directly by reviewer.',
      });
      continue;
    }

    const idBoundaryRe = new RegExp(`\\b${escapeRegExp(ac.id)}\\b(?![0-9-])`, 'i');
    const idSentences = sentences.filter((s) => idBoundaryRe.test(s));

    let explicitPassed = false;
    let quotedEvidence = null;

    if (idSentences.length > 0) {
      const positiveSentence = idSentences.find((s) => !NEGATIVE_STATUS_RE.test(s));
      if (positiveSentence) {
        explicitPassed = true;
        quotedEvidence = positiveSentence;
      }
    }

    if (explicitPassed) {
      matchedACs.push({
        ...ac,
        verified: true,
        confidence: 'explicit',
        quotedEvidence,
      });
      continue;
    }

    // Only attempt semantic matching if AC wasn't explicitly marked failing/not done
    const explicitlyNegated = idSentences.some((s) => NEGATIVE_STATUS_RE.test(s));
    if (!explicitlyNegated) {
      const acTokens = tokenize(ac.text);
      const matchingSentence = sentences.find((s) => {
        if (NEGATIVE_STATUS_RE.test(s)) return false;
        const sentTokens = new Set(tokenize(s));
        const overlap = acTokens.filter((t) => sentTokens.has(t)).length;
        const ratio = acTokens.length > 0 ? overlap / acTokens.length : 0;
        return overlap >= 2 && ratio >= 0.5;
      });

      if (matchingSentence) {
        matchedACs.push({
          ...ac,
          verified: true,
          confidence: 'semantic-evidence',
          quotedEvidence: matchingSentence,
        });
        continue;
      }
    }

    missingACs.push({
      ...ac,
      verified: false,
      quotedEvidence: idSentences[0] || null,
    });
  }

  const coverageRatio = matchedACs.length / acceptanceCriteria.length;
  return { matchedACs, missingACs, coverageRatio };
}

const REMEDIATION_PREFIX =
  '(?:no|without|removed|removing|avoided|avoiding|never|not|out\\s+of|away\\s+from|instead\\s+of|replaced|migrated\\s+(?:off|away\\s+from)|moved\\s+(?:out\\s+of|away\\s+from|from)|eliminated)';

export function evaluateAdrCompliance(constraints = [], implementationSummary = '') {
  if (constraints.length === 0) {
    return {
      compliant: true,
      checkedCount: 0,
      possibleConflicts: [],
      flaggedRules: [],
      satisfiedRequirements: [],
      note: 'No normative ADR constraints extracted from linked Confluence docs.',
    };
  }

  const summaryLower = implementationSummary.toLowerCase();
  const summaryTokens = new Set(tokenize(implementationSummary));
  const possibleConflicts = [];
  const satisfiedRequirements = [];

  for (const item of constraints) {
    const ruleLower = item.rule.toLowerCase();

    const negMatch = ruleLower.match(
      /(?:must\s+not|never|shall\s+not|avoid)\s+(?:use\s+|store\s+|expose\s+|hardcode\s+|bypass\s+)?([^.;!\n]{3,90})/i
    );
    if (negMatch) {
      const forbiddenClause = negMatch[1].trim();
      const forbiddenTokens = tokenize(forbiddenClause).filter(
        (t) => !['use', 'store', 'expose', 'hardcode', 'bypass', 'data'].includes(t)
      );
      if (forbiddenTokens.length > 0) {
        const matchedTokens = forbiddenTokens.filter((t) => summaryLower.includes(t));
        const matchRatio = matchedTokens.length / forbiddenTokens.length;

        const remediatedInSummary = matchedTokens.some((t) =>
          new RegExp(`${REMEDIATION_PREFIX}\\s+(?:[a-z0-9_-]+\\s+){0,3}${escapeRegExp(t)}`, 'i').test(
            summaryLower
          )
        );

        if ((matchRatio >= 0.6 || matchedTokens.length >= 2) && !remediatedInSummary) {
          possibleConflicts.push({
            ...item,
            requiresHumanReview: true,
            reason: `Possible ADR conflict (${matchedTokens.join(', ')}) against rule: "${item.rule}" — confirm whether remediation applies.`,
          });
        }
      }
      continue;
    }

    const posMatch = ruleLower.match(
      /(?:must\s+use|must\s+be|always\s+use|required\s+to)\s+([^.;!\n]{3,90})/i
    );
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
    compliant: possibleConflicts.length === 0,
    checkedCount: constraints.length,
    possibleConflicts,
    flaggedRules: possibleConflicts,
    satisfiedRequirements,
    note:
      possibleConflicts.length === 0
        ? `Checked ${constraints.length} ADR constraint(s) with no conflicts detected.`
        : `${possibleConflicts.length} possible ADR conflict(s) detected (human review recommended).`,
  };
}

const SECURITY_HYGIENE_CHECKS = [
  {
    id: 'SEC-LOCALSTORAGE',
    pattern: /\blocalStorage\.(?:setItem|getItem)\b/i,
    severity: 'high',
    message:
      'Added code accesses browser localStorage; verify no sensitive tokens or secrets are persisted client-side.',
  },
  {
    id: 'SEC-HARDCODED-SECRET',
    pattern: /(?:api[_-]?key|secret|password|private[_-]?key|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}['"]/i,
    severity: 'high',
    message: 'Added code contains a potential hardcoded credential or token literal.',
  },
  {
    id: 'SEC-TLS-DISABLED',
    pattern: /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0/i,
    severity: 'high',
    message: 'Added code disables TLS certificate verification.',
  },
  {
    id: 'SEC-EVAL',
    pattern: /\beval\s*\(|new\s+Function\s*\(/i,
    severity: 'medium',
    message: 'Added code uses dynamic code execution (eval / new Function).',
  },
];

/**
 * Analyzes ONLY added lines (`+...`) of a unified git diff (or plain text if non-diff)
 * against Acceptance Criteria, Confluence ADR constraints, and security hygiene checks.
 */
export function analyzeDiffPayload(diffText = '', acceptanceCriteria = [], adrConstraints = []) {
  const { isUnifiedDiff, addedText, changedFiles } = extractAddedDiffLines(diffText);

  const hasTestSignals =
    changedFiles.some((f) => /\.(test|spec)\.[jt]sx?$|__tests__|_test\./i.test(f)) ||
    /\b(describe|it|test|expect|assert)\s*\(/i.test(addedText);

  const securityFindings = [];
  for (const check of SECURITY_HYGIENE_CHECKS) {
    if (check.pattern.test(addedText)) {
      securityFindings.push({
        id: check.id,
        severity: check.severity,
        message: check.message,
      });
    }
  }

  const acEvaluation = evaluateEvidenceAgainstACs(acceptanceCriteria, addedText);
  const adrEvaluation = evaluateAdrCompliance(adrConstraints, addedText);

  return {
    isUnifiedDiff,
    changedFiles,
    changedFileCount: changedFiles.length,
    hasTestSignals,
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
  adrOverrideConfirmed = false,
  unresolvedBlockers = [],
  specDriftDetected = false,
}) {
  const effectiveAdrCompliant = adrCompliant || adrOverrideConfirmed;
  const contextContribution = Math.round(contextScore * 0.3);
  const acContribution = Math.round(acCoverageRatio * 35);
  const testContribution = testsPassed ? 20 : 0;
  const adrContribution = effectiveAdrCompliant ? 15 : 0;

  let confidenceScore = contextContribution + acContribution + testContribution + adrContribution;
  if (specDriftDetected) {
    confidenceScore = Math.max(0, confidenceScore - 20);
  }
  confidenceScore = Math.max(0, Math.min(100, confidenceScore));

  let gateStatus = 'NEEDS REVIEW';
  if (unresolvedBlockers.length > 0 || confidenceScore < 60 || !effectiveAdrCompliant) {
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
