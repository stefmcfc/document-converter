// Markdown → small flat AST for the .docx export path only (spec §2). The HTML/PDF paths
// never touch this — they render full `marked` output via shared markdown.js. Scope is
// deliberately narrow: headings, paragraphs, single-level lists, blockquotes, fenced code,
// and inline bold/italic/code/links. Anything else degrades to plain text — this module must
// never throw on unexpected input, because an odd Markdown construct should degrade the
// .docx output, not fail the export.
const { marked } = require('marked');
const { normalizeFencedCodeBlocks } = require('../../shared/markdown');

// Flattens marked's inline token tree into { text, bold?, italic?, code?, href? } spans.
// `style` accumulates as we descend (bold containing italic yields both flags).
function extractRuns(tokens, style = {}) {
  const runs = [];
  for (const token of tokens || []) {
    switch (token.type) {
      case 'strong':
        runs.push(...extractRuns(token.tokens, { ...style, bold: true }));
        break;
      case 'em':
        runs.push(...extractRuns(token.tokens, { ...style, italic: true }));
        break;
      case 'link':
        runs.push(...extractRuns(token.tokens, { ...style, href: token.href }));
        break;
      case 'codespan':
        runs.push({ text: token.text, ...style, code: true });
        break;
      case 'br':
        runs.push({ text: ' ', ...style });
        break;
      case 'text':
        // In list items marked wraps block text in a 'text' token that itself has inline
        // sub-tokens; descend when present, otherwise it's a leaf.
        if (token.tokens && token.tokens.length > 0) {
          runs.push(...extractRuns(token.tokens, style));
        } else if (token.text) {
          runs.push({ text: token.text, ...style });
        }
        break;
      case 'escape':
        runs.push({ text: token.text, ...style });
        break;
      case 'image':
        // No image support in .docx v1 — degrade to the alt text, unformatted.
        if (token.text) runs.push({ text: token.text });
        break;
      default: {
        // Unrecognized inline token (del, html, ...): keep its plain text, drop formatting.
        const text = token.text ?? token.raw ?? '';
        if (text) runs.push({ text });
      }
    }
  }
  return runs;
}

function plainText(runs) {
  return runs.map((run) => run.text).join('');
}

// One flat runs array per list item; a nested list's items are flattened into the parent
// item's text (single-level only, per the v1 Out of Scope list).
function listItemRuns(item) {
  const runs = [];
  for (const child of item.tokens || []) {
    if (child.type === 'list') {
      for (const nested of child.items || []) {
        const nestedRuns = listItemRuns(nested);
        if (nestedRuns.length > 0) runs.push({ text: ` ${plainText(nestedRuns)}` });
      }
    } else if (child.tokens) {
      runs.push(...extractRuns(child.tokens));
    } else if (child.text) {
      runs.push({ text: child.text });
    }
  }
  return runs;
}

// Blockquotes flatten to one runs array regardless of how many paragraphs they contain —
// a left-indented paragraph is all the .docx side gives them (spec §3).
function blockquoteRuns(token) {
  const runs = [];
  for (const child of token.tokens || []) {
    if (child.tokens) {
      if (runs.length > 0) runs.push({ text: ' ' });
      runs.push(...extractRuns(child.tokens));
    }
  }
  return runs;
}

// Tables aren't supported in .docx v1 — degrade each row (header included) to a plain-text
// paragraph so the content survives even if the layout doesn't.
function tableParagraphs(token) {
  const rows = [token.header, ...(token.rows || [])];
  return rows
    .map((cells) => (cells || []).map((cell) => cell.text).join(' '))
    .filter((text) => text.trim() !== '')
    .map((text) => ({ type: 'paragraph', runs: [{ text }] }));
}

function buildAst(markdown) {
  const nodes = [];
  for (const token of marked.lexer(normalizeFencedCodeBlocks(markdown || ''))) {
    switch (token.type) {
      case 'heading':
        nodes.push({
          type: 'heading',
          level: token.depth,
          text: token.text,
          runs: extractRuns(token.tokens),
        });
        break;
      case 'paragraph':
        nodes.push({ type: 'paragraph', runs: extractRuns(token.tokens) });
        break;
      case 'list':
        nodes.push({
          type: 'list',
          ordered: Boolean(token.ordered),
          items: (token.items || []).map(listItemRuns),
        });
        break;
      case 'blockquote':
        nodes.push({ type: 'blockquote', runs: blockquoteRuns(token) });
        break;
      case 'code':
        nodes.push({ type: 'code', text: token.text, lang: token.lang || '' });
        break;
      case 'table':
        nodes.push(...tableParagraphs(token));
        break;
      case 'space':
      case 'hr':
      case 'html':
        break; // nothing document-shaped to keep
      default: {
        // Unknown block token: keep its plain text as a paragraph rather than throwing.
        const text = (token.text ?? token.raw ?? '').trim();
        if (text) nodes.push({ type: 'paragraph', runs: [{ text }] });
      }
    }
  }
  return nodes;
}

module.exports = { buildAst };
