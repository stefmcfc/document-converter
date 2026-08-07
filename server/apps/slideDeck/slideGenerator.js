// Slide-deck-only: turns raw Markdown chunks (markdownParser.js) into slide objects. Uses
// the shared render() for sanitized HTML — never rolls its own sanitization.
const { splitIntoChunks } = require('./markdownParser');
const { render } = require('../../shared/markdown');

function extractTitle(chunk) {
  const lines = chunk.split('\n');
  const headingIndex = lines.findIndex((line) => /^#{1,2}\s+\S/.test(line.trim()));
  if (headingIndex === -1) return { title: null, content: chunk };
  const title = lines[headingIndex].trim().replace(/^#{1,2}\s+/, '');
  const content = lines
    .filter((_, i) => i !== headingIndex)
    .join('\n')
    .trim();
  return { title, content };
}

function generateSlides(markdown) {
  return splitIntoChunks(markdown).map((chunk, index) => {
    const { title, content } = extractTitle(chunk);
    return {
      id: index + 1,
      title,
      content,
      html: render(content),
      notes: '',
    };
  });
}

module.exports = { generateSlides };
