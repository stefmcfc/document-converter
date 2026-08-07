// /api/slide-deck/* — deck-shaped: slides, themes, speaker notes. Mirrors the flat export
// contract in PROJECT_PLAN.md Section 4 — this route is the only consumer of its own
// request shape, so there's no need for the nested deck/document discriminator that a single
// shared endpoint across both apps would have needed.
const express = require('express');
const multer = require('multer');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const { generateSlides } = require('./slideGenerator');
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

const MODE_INSTRUCTIONS = {
  improve:
    "Rewrite each slide's content to be tighter and clearer. Keep the meaning, structure, " +
    'and Markdown formatting; do not add new facts. Return each slide with the field "content".',
  expand:
    "Keep each slide's existing content and append 2-4 supporting Markdown bullet points " +
    'that reinforce it. Slides that are already detailed may gain fewer. Return each slide ' +
    'with the field "content".',
  notes:
    'Write 2-4 sentences of speaker notes for each slide — what the presenter should say ' +
    'beyond what is on screen. Do not modify slide content. Return each slide with the field ' +
    '"notes".',
};
const MODES = Object.keys(MODE_INSTRUCTIONS);

function systemPromptFor(mode) {
  const field = mode === 'notes' ? 'notes' : 'content';
  return (
    'You enhance Markdown slide decks. The user message is a JSON array of slides: ' +
    '[{ "id": number, "title": string or null, "content": "Markdown body" }].\n\n' +
    `${MODE_INSTRUCTIONS[mode]}\n\n` +
    `Respond with ONLY a JSON object shaped {"items": [{"id": <same id>, "${field}": ` +
    '"Markdown"}]} covering every slide. Do not invent new slides or change ids. Values ' +
    'must be plain Markdown — never HTML.'
  );
}

const slideSchema = z.object({
  id: z.number(),
  title: z.string().nullable().optional(),
  content: z.string(),
  html: z.string().optional(),
  notes: z.string().optional(),
});

const parseSchema = z.object({
  markdown: z.string().min(1, 'Request body must include non-empty "markdown" text.'),
});
const renderSchema = z.object({ markdown: z.string() });
const enhanceSchema = z.object({
  slides: z.array(slideSchema).min(1, 'Request body must include a non-empty "slides" array.'),
  mode: z.enum(MODES, { message: `"mode" must be one of: ${MODES.join(', ')}.` }),
});
const exportSchema = z.object({
  slides: z.array(slideSchema).min(1, 'Request body must include a non-empty "slides" array.'),
  format: z.enum(['pdf', 'html'], { message: '"format" must be "pdf" or "html".' }),
  theme: z.enum(exportService.THEMES, {
    message: `"theme" must be one of: ${exportService.THEMES.join(', ')}.`,
  }),
  includeNotes: z.boolean().optional(),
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

router.post('/parse', (req, res) => {
  const { markdown } = parseBody(parseSchema, req.body);
  const slides = generateSlides(markdown);
  if (slides.length === 0) {
    throw new ApiError(400, 'No slides could be generated from that Markdown.');
  }
  res.json({ slides });
});

router.post('/render', (req, res) => {
  const { markdown } = parseBody(renderSchema, req.body);
  res.json({ html: render(markdown) });
});

router.post('/enhance', expensiveLimiter, async (req, res, next) => {
  try {
    const { slides, mode } = parseBody(enhanceSchema, req.body);
    if (!aiService.isAvailable()) {
      throw new ApiError(503, 'AI enhancement is unavailable — no AI provider is configured.');
    }
    const field = mode === 'notes' ? 'notes' : 'content';
    const items = slides.map(({ id, title, content }) => ({ id, title, content }));
    const results = await aiService.enhance({ items, systemPrompt: systemPromptFor(mode), field });
    const byId = new Map(results.map((r) => [r.id, r]));
    const enhanced = slides.map((slide) => {
      const result = byId.get(slide.id);
      if (!result) return slide;
      if (mode === 'notes') return { ...slide, notes: result.notes };
      return { ...slide, content: result.content, html: render(result.content) };
    });
    res.json({ slides: enhanced });
  } catch (err) {
    next(err);
  }
});

router.post('/export', expensiveLimiter, async (req, res, next) => {
  try {
    const { slides, format, theme, includeNotes } = parseBody(exportSchema, req.body);
    const options = { includeNotes: includeNotes === true };
    if (format === 'html') {
      res.set('Content-Type', 'text/html; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="slide-deck.html"');
      return res.send(exportService.renderDeckDocument(slides, theme, options));
    }
    const pdf = await exportService.exportPdf(slides, theme, options);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'attachment; filename="slide-deck.pdf"');
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
