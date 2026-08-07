// Slide-deck-only: splits Markdown into raw chunks, one per slide. Not shared — the
// Document Converter app has no concept of chunking content at all.
//
// Rules: split on `---` horizontal rules; if none exist, fall back to splitting on
// `#`/`##` headings. `---` and heading-looking lines inside fenced code blocks are never
// delimiters. A `---` immediately following a text line (no blank line between) is a
// setext-heading underline, not a horizontal rule, per CommonMark.

function maskFencedCodeBlocks(lines) {
  const masked = [];
  let inFence = false;
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      masked.push('');
      continue;
    }
    masked.push(inFence ? '' : line);
  }
  return masked;
}

function isHorizontalRuleLine(line, prevLine) {
  if (!/^-{3,}\s*$/.test(line)) return false;
  return prevLine === undefined || prevLine.trim() === '';
}

function isHeadingLine(line) {
  return /^#{1,2}\s+\S/.test(line);
}

function splitByRemovedLines(lines, indices) {
  const chunks = [];
  let start = 0;
  for (const idx of indices) {
    chunks.push(lines.slice(start, idx).join('\n'));
    start = idx + 1;
  }
  chunks.push(lines.slice(start).join('\n'));
  return chunks;
}

function splitByStartingLines(lines, indices) {
  if (indices.length === 0) return [lines.join('\n')];
  const chunks = [];
  if (indices[0] > 0) {
    chunks.push(lines.slice(0, indices[0]).join('\n'));
  }
  for (let i = 0; i < indices.length; i++) {
    const start = indices[i];
    const end = i + 1 < indices.length ? indices[i + 1] : lines.length;
    chunks.push(lines.slice(start, end).join('\n'));
  }
  return chunks;
}

function splitIntoChunks(markdown) {
  if (typeof markdown !== 'string' || markdown.trim() === '') return [];

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const maskedLines = maskFencedCodeBlocks(lines);

  const hrIndices = [];
  for (let i = 0; i < maskedLines.length; i++) {
    if (isHorizontalRuleLine(maskedLines[i], maskedLines[i - 1])) hrIndices.push(i);
  }

  let rawChunks;
  if (hrIndices.length > 0) {
    rawChunks = splitByRemovedLines(lines, hrIndices);
  } else {
    const headingIndices = [];
    for (let i = 0; i < maskedLines.length; i++) {
      if (isHeadingLine(maskedLines[i])) headingIndices.push(i);
    }
    rawChunks = splitByStartingLines(lines, headingIndices);
  }

  return rawChunks.map((chunk) => chunk.trim()).filter((chunk) => chunk !== '');
}

module.exports = { splitIntoChunks };
