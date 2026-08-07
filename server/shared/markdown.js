// Markdown -> sanitized HTML, shared by both apps. Never skip sanitization: this is the
// app's main XSS defense, since Markdown content is always user-supplied (and, once AI
// enhancement is enabled, model-generated too — treat that output as equally untrusted).
const { marked } = require('marked');
const createDOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

function render(markdown) {
  const html = marked.parse(markdown || '', { async: false });
  return DOMPurify.sanitize(html);
}

module.exports = { render };
