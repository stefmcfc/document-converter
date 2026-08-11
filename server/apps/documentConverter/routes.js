// /api/documents/* — document-shaped: one continuous Markdown document, no slide/chunk
// concept. Mirrors the slide-deck route's conventions (upload config, zod validation,
// rate limiting) with a flat, document-specific contract per PROJECT_PLAN.md Section 4.
const express = require('express');
const multer = require('multer');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const exportService = require('./exportService');
const { render } = require('../../shared/markdown');
const aiService = require('../../shared/aiService');
const { parseBody } = require('../../shared/validate');
const ApiError = require('../../shared/ApiError');

const router = express.Router();

const ACCEPTED_MIME_TYPES = [
  'text/markdown',
  'text/x-markdown',
  'text/plain',
  'application/octet-stream', // browsers often fall back to this for .md
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extOk = path.extname(file.originalname).toLowerCase() === '.md';
    const mimeOk = ACCEPTED_MIME_TYPES.includes(file.mimetype);
    if (extOk && mimeOk) cb(null, true);
    else cb(new ApiError(400, 'Only .md (Markdown) files are accepted.'));
  },
});

const expensiveLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ error: 'Too many requests — wait a minute and try again.' }),
});

// No "notes" mode here — there's no presenter to write notes for (spec §5).
const MODE_INSTRUCTIONS = {
  improve:
    'Rewrite the document to be tighter and clearer. Keep its meaning, heading structure, ' +
    'and Markdown formatting; do not add new facts. Return the document with the field ' +
    '"content".',
  expand:
    "Keep the document's existing content and structure, and expand each section with " +
    'supporting Markdown detail (sentences or bullet points) that reinforces it. Sections ' +
    'that are already detailed may gain less. Return the document with the field "content".',
};
const MODES = Object.keys(MODE_INSTRUCTIONS);

function systemPromptFor(mode) {
  return (
    'You enhance Markdown documents. The user message is a JSON array containing one ' +
    'document: [{ "id": 1, "content": "the full Markdown document" }].\n\n' +
    `${MODE_INSTRUCTIONS[mode]}\n\n` +
    'Respond with ONLY a JSON object shaped {"items": [{"id": 1, "content": "Markdown"}]}. ' +
    'Do not change the id. The value must be plain Markdown — never HTML.'
  );
}

const renderSchema = z.object({ markdown: z.string() });
const enhanceSchema = z.object({
  markdown: z.string().min(1, 'Request body must include non-empty "markdown" text.'),
  mode: z.enum(MODES, { message: `"mode" must be one of: ${MODES.join(', ')}.` }),
});
const exportSchema = z.object({
  markdown: z.string().min(1, 'Request body must include non-empty "markdown" text.'),
  format: z.enum(['html', 'docx', 'pdf'], {
    message: '"format" must be "html", "docx", or "pdf".',
  }),
  stylePreset: z.enum(exportService.STYLE_PRESETS, {
    message: `"stylePreset" must be one of: ${exportService.STYLE_PRESETS.join(', ')}.`,
  }),
});

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No file was uploaded. Attach a .md file in the "file" field.');
  }
  const markdown = req.file.buffer.toString('utf8');
  if (markdown.trim() === '') {
    throw new ApiError(400, 'The uploaded file is empty.');
  }
  res.json({ markdown });
});

router.post('/render', (req, res) => {
  const { markdown } = parseBody(renderSchema, req.body);
  res.json({ html: render(markdown) });
});

router.post('/enhance', expensiveLimiter, async (req, res, next) => {
  try {
    const { markdown, mode } = parseBody(enhanceSchema, req.body);
    if (!aiService.isAvailable()) {
      throw new ApiError(503, 'AI enhancement is unavailable — no AI provider is configured.');
    }
    // The document has no per-item ids like slides do, so it rides through aiService.enhance
    // as a batch of one; an unusable model response leaves `results` empty and the original
    // markdown is returned unchanged (EARS 10).
    const results = await aiService.enhance({
      items: [{ id: 1, content: markdown }],
      systemPrompt: systemPromptFor(mode),
      field: 'content',
    });
    res.json({ markdown: results.length > 0 ? results[0].content : markdown });
  } catch (err) {
    next(err);
  }
});

router.post('/export', expensiveLimiter, async (req, res, next) => {
  try {
    const { markdown, format, stylePreset } = parseBody(exportSchema, req.body);
    if (format === 'html') {
      res.set('Content-Type', 'text/html; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="document.html"');
      return res.send(exportService.renderDocumentDocument(markdown, stylePreset));
    }
    if (format === 'docx') {
      const docx = await exportService.exportDocx(markdown, stylePreset);
      res.set(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.set('Content-Disposition', 'attachment; filename="document.docx"');
      return res.send(docx);
    }
    const pdf = await exportService.exportPdf(markdown, stylePreset);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'attachment; filename="document.pdf"');
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
