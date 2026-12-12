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

test('evaluateEvidenceAgainstACs matches explicit AC ids and semantic tokens', () => {
  const acs = [
    { id: 'AC-1', text: 'Rotate refresh token on every use' },
    { id: 'AC-2', text: 'Return HTTP 401 on expired token' },
  ];

  const evalRes = evaluateEvidenceAgainstACs(
    acs,
    'Completed AC-1 and verified HTTP 401 response for expired token in integration tests.'
  );

  assert.equal(evalRes.matchedACs.length, 2);
  assert.equal(evalRes.missingACs.length, 0);
  assert.equal(evalRes.coverageRatio, 1);
});

test('evaluateAdrCompliance flags potential negative rule violation', () => {
  const constraints = [
    { id: 'RULE-1', source: 'ADR-014', rule: 'Services must not store raw refresh tokens in localStorage.' },
  ];

  const violation = evaluateAdrCompliance(
    constraints,
    'Implemented auth helper storing raw refresh tokens in localStorage for quick reload.'
  );
  assert.equal(violation.compliant, false);
  assert.equal(violation.flaggedRules.length, 1);

  const clean = evaluateAdrCompliance(
    constraints,
    'Stored hashed refresh tokens in HttpOnly Secure cookies without localStorage.'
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
