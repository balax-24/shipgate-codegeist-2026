import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContextScore,
  evaluateEvidenceAgainstACs,
  evaluateAdrCompliance,
  analyzeDiffPayload,
  computeShipConfidence,
} from '../src/services/scoring.js';

test('computeContextScore awards 100 for rich description, ACs, linked docs, and no blockers', () => {
  const res = computeContextScore({
    descriptionText: 'Implement full OAuth 2.1 refresh token rotation with reuse detection and audit logging.',
    acceptanceCriteria: [{ id: 'AC-1', text: 'Rotate refresh token on every use' }],
    linkedDocs: [{ id: '123', title: 'ADR-014' }],
    unresolvedBlockers: [],
  });

  assert.equal(res.contextScore, 100);
  assert.equal(res.warnings.length, 0);
});

test('computeContextScore surfaces actionable warnings for missing context', () => {
  const res = computeContextScore({
    descriptionText: 'Short',
    acceptanceCriteria: [],
    linkedDocs: [],
    unresolvedBlockers: [{ key: 'SHIP-9', status: 'In Progress' }],
  });

  assert.equal(res.contextScore, 10);
  assert.equal(res.warnings.length, 4);
});

test('evaluateEvidenceAgainstACs matches explicit AC ids, rejects negations and AC-10 vs AC-1', () => {
  const acs = [
    { id: 'AC-1', text: 'Rotate refresh token on every use' },
    { id: 'AC-2', text: 'Return HTTP 401 on expired token' },
  ];

  const badEval = evaluateEvidenceAgainstACs(
    acs,
    'AC-1 is not done yet. Verified AC-10 unrelated item.'
  );
  assert.equal(badEval.matchedACs.length, 0);
  assert.equal(badEval.missingACs.length, 2);

  const goodEval = evaluateEvidenceAgainstACs(
    acs,
    'Completed AC-1 and verified HTTP 401 response for expired token in integration tests.'
  );
  assert.equal(goodEval.matchedACs.length, 2);
  assert.equal(goodEval.coverageRatio, 1);

  const humanEval = evaluateEvidenceAgainstACs(acs, 'Reviewed manually', ['AC-1']);
  assert.equal(humanEval.matchedACs.length, 1);
  assert.equal(humanEval.matchedACs[0].confidence, 'human-confirmed');
});

test('evaluateAdrCompliance flags unmitigated violations and allows out-of-localStorage remediation', () => {
  const constraints = [
    { id: 'RULE-1', source: 'ADR-014', rule: 'Services must not store raw refresh tokens in localStorage.' },
  ];

  const violation = evaluateAdrCompliance(
    constraints,
    'Implemented auth helper storing raw refresh tokens in localStorage for quick reload.'
  );
  assert.equal(violation.compliant, false);
  assert.equal(violation.possibleConflicts.length, 1);

  const clean = evaluateAdrCompliance(
    constraints,
    'Moved refresh tokens out of localStorage into HttpOnly Secure cookies.'
  );
  assert.equal(clean.compliant, true);
});

test('computeShipConfidence produces READY TO SHIP when all gates pass', () => {
  const res = computeShipConfidence({
    contextScore: 100,
    acCoverageRatio: 1,
    testsPassed: true,
    adrCompliant: true,
    unresolvedBlockers: [],
  });

  assert.equal(res.confidenceScore, 100);
  assert.equal(res.gateStatus, 'READY TO SHIP');
});

test('computeShipConfidence marks BLOCKED when unresolved blockers exist', () => {
  const res = computeShipConfidence({
    contextScore: 85,
    acCoverageRatio: 1,
    testsPassed: true,
    adrCompliant: true,
    unresolvedBlockers: [{ key: 'SHIP-2' }],
  });

  assert.equal(res.gateStatus, 'BLOCKED');
});

test('computeShipConfidence applies SpecDrift penalty and prevents READY TO SHIP', () => {
  const res = computeShipConfidence({
    contextScore: 100,
    acCoverageRatio: 1,
    testsPassed: true,
    adrCompliant: true,
    unresolvedBlockers: [],
    specDriftDetected: true,
  });

  assert.equal(res.confidenceScore, 80);
  assert.equal(res.gateStatus, 'NEEDS REVIEW');
  assert.equal(res.breakdown.specDriftPenalty, -20);
});

test('analyzeDiffPayload detects changed files, tests, security issues, and ADR compliance', () => {
  const diff = `
diff --git a/src/auth/tokenStore.js b/src/auth/tokenStore.js
+++ b/src/auth/tokenStore.js
+localStorage.setItem('refresh_token', rawToken);
diff --git a/tests/tokenStore.test.js b/tests/tokenStore.test.js
+++ b/tests/tokenStore.test.js
+test('rotates refresh token', () => {});
`;
  const acs = [{ id: 'AC-1', text: 'Rotate refresh token on every use' }];
  const constraints = [
    { id: 'RULE-1', source: 'ADR-014', rule: 'Services must not store raw refresh tokens in localStorage.' },
  ];

  const analysis = analyzeDiffPayload(diff, acs, constraints);
  assert.equal(analysis.changedFileCount, 2);
  assert.equal(analysis.hasTestSignals, true);
  assert.equal(analysis.securityFindings.length, 1);
  assert.equal(analysis.securityFindings[0].id, 'SEC-LOCALSTORAGE');
  assert.equal(analysis.readyForVerification, false);
});

test('analyzeDiffPayload ignores removed lines and only scans added lines', () => {
  const removalDiff = `
diff --git a/src/auth/tokenStore.js b/src/auth/tokenStore.js
--- a/src/auth/tokenStore.js
+++ b/src/auth/tokenStore.js
@@ -1,3 +1,3 @@
-localStorage.setItem('refresh_token', rawToken);
+setHttpOnlyCookie('refresh_token', signedToken);
diff --git a/tests/tokenStore.test.js b/tests/tokenStore.test.js
+++ b/tests/tokenStore.test.js
+test('uses HttpOnly cookies', () => {});
`;
  const acs = [{ id: 'AC-1', text: 'Use HttpOnly cookies' }];
  const constraints = [
    { id: 'RULE-1', source: 'ADR-014', rule: 'Services must not store raw refresh tokens in localStorage.' },
  ];

  const analysis = analyzeDiffPayload(removalDiff, acs, constraints);
  assert.equal(analysis.isUnifiedDiff, true);
  assert.equal(analysis.securityFindings.length, 0);
  assert.equal(analysis.adrEvaluation.compliant, true);
  assert.equal(analysis.readyForVerification, true);
});
