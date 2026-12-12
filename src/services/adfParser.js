/**
 * Utilities to convert Jira Atlassian Document Format (ADF) and Confluence storage
 * HTML into clean plain text and structured Acceptance Criteria / ADR guardrails.
 */

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join('');

  const { type, text, content, attrs } = node;

  if (type === 'text') {
    return text || '';
  }

  if (type === 'hardBreak') {
    return '\n';
  }

  const childrenText = Array.isArray(content) ? content.map(adfToText).join('') : '';

  switch (type) {
    case 'heading': {
      const level = attrs?.level || 2;
      return `\n${'#'.repeat(level)} ${childrenText.trim()}\n`;
    }
    case 'paragraph':
      return `${childrenText.trim()}\n`;
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return `${childrenText}\n`;
    case 'listItem':
      return `- ${childrenText.trim()}\n`;
    case 'taskItem': {
      const checked = attrs?.state === 'DONE' ? 'x' : ' ';
      return `- [${checked}] ${childrenText.trim()}\n`;
    }
    case 'codeBlock':
      return `\n\`\`\`\n${childrenText.trim()}\n\`\`\`\n`;
    case 'blockquote':
      return `> ${childrenText.trim()}\n`;
    case 'rule':
      return '\n---\n';
    default:
      return childrenText;
  }
}

export function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extracts Acceptance Criteria items from plain text / markdown converted from ADF.
 * Recognizes sections starting with "Acceptance Criteria" or "AC", checkboxes, or
 * Given/When/Then criteria lines.
 */
export function extractAcceptanceCriteria(text) {
  if (!text || typeof text !== 'string') return [];

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const criteria = [];
  let inAcSection = false;

  for (const line of lines) {
    const cleanHeading = line.replace(/^#+\s*/, '').replace(/\*+/g, '').trim();

    if (/^(acceptance\s*criteria|ac|definition\s*of\s*done|requirements)\s*:?$/i.test(cleanHeading)) {
      inAcSection = true;
      continue;
    }

    // Stop AC section on next major markdown heading
    if (inAcSection && /^#{1,4}\s+/.test(line)) {
      inAcSection = false;
    }

    const bulletMatch = line.match(/^(?:[-*]|\d+\.)\s+(?:\[[ xX]\]\s*)?(.+)$/);
    if (inAcSection && bulletMatch) {
      criteria.push(bulletMatch[1].trim());
      continue;
    }

    // Also capture explicit task checkboxes or Given/When/Then lines anywhere
    const checkboxMatch = line.match(/^[-*]\s+\[[ xX]\]\s+(.+)$/);
    if (checkboxMatch) {
      criteria.push(checkboxMatch[1].trim());
      continue;
    }

    if (/^(given|when|then)\b/i.test(line) && line.length > 12) {
      criteria.push(line);
    }
  }

  // Deduplicate while preserving order
  return [...new Set(criteria)].map((textItem, idx) => ({
    id: `AC-${idx + 1}`,
    text: textItem,
  }));
}

/**
 * Extracts normative rules ("MUST", "MUST NOT", "NEVER", "ALWAYS", "REQUIRED", "Decision:")
 * from linked Confluence ADR or specification text.
 */
export function extractAdrConstraints(text, docTitle = 'Linked Doc') {
  if (!text || typeof text !== 'string') return [];
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[-*#>\s]+/, '').trim())
    .filter((s) => s.length >= 15 && s.length <= 280);

  const rulePattern = /\b(must\s+not|must|never|always|required|shall\s+not|shall|decision|prohibited|deprecated|enforce)\b/i;

  const matches = sentences.filter((s) => rulePattern.test(s));
  return [...new Set(matches)].slice(0, 8).map((rule, idx) => ({
    id: `RULE-${idx + 1}`,
    source: docTitle,
    rule,
  }));
}
