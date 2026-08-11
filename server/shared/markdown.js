// Markdown -> sanitized HTML, shared by both apps. Never skip sanitization: this is the
// app's main XSS defense, since Markdown content is always user-supplied (and, once AI
// enhancement is enabled, model-generated too — treat that output as equally untrusted).
const { Marked } = require('marked');
const markedFootnote = require('marked-footnote');
const createDOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

// A dedicated instance rather than `marked.use()` on the shared singleton: markdownAst.js
// calls the singleton's `marked.lexer()` directly for the .docx export path, and footnote
// tokens would change that token stream in ways it doesn't handle. Scoping the extension to
// render() only keeps that path exactly as it was.
const markedWithFootnotes = new Marked().use(markedFootnote());

// CommonMark requires a closing code fence to be recognized even when followed by trailing
// spaces or tabs, but marked (as of 18.0.9) only ignores trailing *spaces* — a trailing tab
// leaves the fence "open" in its eyes, silently swallowing the rest of the document into one
// code block. Strips that trailing whitespace before parsing, everywhere raw Markdown is fed
// to marked (this module's render() and documentConverter/markdownAst.js's lexer call) so
// neither inherits the bug. Only touches lines that are *entirely* a fence delimiter plus
// trailing whitespace — an opening fence's info string (e.g. "```js") is never a match, so
// this can't misfire on real content.
const TRAILING_FENCE_WHITESPACE = /^( {0,3}(?:`{3,}|~{3,}))[ \t]+$/gm;

function normalizeFencedCodeBlocks(markdown) {
  return markdown.replace(TRAILING_FENCE_WHITESPACE, '$1');
}

function render(markdown) {
  const html = markedWithFootnotes.parse(normalizeFencedCodeBlocks(markdown || ''), {
    async: false,
  });
  return DOMPurify.sanitize(html);
}

module.exports = { render, normalizeFencedCodeBlocks };
