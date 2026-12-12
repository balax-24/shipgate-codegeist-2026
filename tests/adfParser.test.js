import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adfToText,
  stripHtml,
  extractAcceptanceCriteria,
  extractAdrConstraints,
} from '../src/services/adfParser.js';

test('adfToText converts headings, paragraphs, and taskItems cleanly', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Acceptance Criteria' }] },
      {
        type: 'taskList',
        content: [
          { type: 'taskItem', attrs: { state: 'TODO' }, content: [{ type: 'text', text: 'Rotate OAuth refresh token on use' }] },
          { type: 'taskItem', attrs: { state: 'DONE' }, content: [{ type: 'text', text: 'Reject expired tokens with HTTP 401' }] },
        ],
      },
    ],
  };

  const result = adfToText(doc);
  assert.match(result, /## Acceptance Criteria/);
  assert.match(result, /- \[ \] Rotate OAuth refresh token on use/);
  assert.match(result, /- \[x\] Reject expired tokens with HTTP 401/);
});

test('extractAcceptanceCriteria parses bullets under Acceptance Criteria heading', () => {
  const md = `
## Overview
Implement secure token rotation.

## Acceptance Criteria
- Rotate refresh tokens on every use
- Invalidate token family on reuse detection
- Return HTTP 401 on expired refresh token

## Notes
Follow ADR-014.
`;
  const acs = extractAcceptanceCriteria(md);
  assert.equal(acs.length, 3);
  assert.deepEqual(acs[0], { id: 'AC-1', text: 'Rotate refresh tokens on every use' });
  assert.deepEqual(acs[2], { id: 'AC-3', text: 'Return HTTP 401 on expired refresh token' });
});

test('stripHtml and extractAdrConstraints extract normative rules from Confluence HTML', () => {
  const html = `
    <h2>ADR-014: Token Storage</h2>
    <p>Services must not store raw refresh tokens in localStorage.</p>
    <p>All tokens must use HttpOnly Secure cookies.</p>
    <p>General background info about auth.</p>
  `;
  const text = stripHtml(html);
  const rules = extractAdrConstraints(text, 'ADR-014: Token Storage');
  assert.equal(rules.length, 2);
  assert.equal(rules[0].source, 'ADR-014: Token Storage');
  assert.match(rules[0].rule, /must not store raw refresh tokens/i);
});
