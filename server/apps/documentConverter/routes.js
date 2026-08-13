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

const renderSchema = z.object({ markdown: z.string() });

// fontPreset/colorPalette/headingStyle/codeBlockStyle/tableStyle (claude/specs/
// document-style-options-pdf-docx.md §5; claude/specs/stages/13-code-table-neutral-styles.md
// for the last two) are required for every format now — claude/specs/html-dark-mode-theme.md
// §2 brought format: "html" to parity with docx/pdf's existing styling options.
const PRESET_STYLE_FIELDS = [
  'fontPreset',
  'colorPalette',
  'headingStyle',
  'codeBlockStyle',
  'tableStyle',
];

// pageBreakOnH1 stays docx/pdf-only — pagination has no meaning for a scrolling HTML document
// (claude/specs/html-dark-mode-theme.md §2).
// backgroundTheme is html-only — PDF/.docx have no background concept, by design
// (document-style-options-pdf-docx.md §1's white-page invariant; claude/specs/
// html-dark-mode-theme.md §6).

const exportSchema = z
  .object({
    markdown: z.string().min(1, 'Request body must include non-empty "markdown" text.'),
    format: z.enum(['html', 'docx', 'pdf'], {
      message: '"format" must be "html", "docx", or "pdf".',
    }),
    stylePreset: z.enum(exportService.STYLE_PRESETS, {
      message: `"stylePreset" must be one of: ${exportService.STYLE_PRESETS.join(', ')}.`,
    }),
    fontPreset: z
      .enum(exportService.FONT_PRESETS, {
        message: `"fontPreset" must be one of: ${exportService.FONT_PRESETS.join(', ')}.`,
      })
      .optional(),
    colorPalette: z
      .enum(exportService.PALETTE_PRESETS, {
        message: `"colorPalette" must be one of: ${exportService.PALETTE_PRESETS.join(', ')}.`,
      })
      .optional(),
    headingStyle: z
      .enum(exportService.HEADING_STYLES, {
        message: `"headingStyle" must be one of: ${exportService.HEADING_STYLES.join(', ')}.`,
      })
      .optional(),
    pageBreakOnH1: z.boolean({ message: '"pageBreakOnH1" must be a boolean.' }).optional(),
    codeBlockStyle: z
      .enum(exportService.CODE_BLOCK_STYLES, {
        message: `"codeBlockStyle" must be one of: ${exportService.CODE_BLOCK_STYLES.join(', ')}.`,
      })
      .optional(),
    tableStyle: z
      .enum(exportService.TABLE_STYLES, {
        message: `"tableStyle" must be one of: ${exportService.TABLE_STYLES.join(', ')}.`,
      })
      .optional(),
    backgroundTheme: z
      .enum(exportService.BACKGROUND_THEMES, {
        message: `"backgroundTheme" must be one of: ${exportService.BACKGROUND_THEMES.join(', ')}.`,
      })
      .optional(),
  })
  .superRefine((body, ctx) => {
    for (const field of PRESET_STYLE_FIELDS) {
      if (body[field] === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: [field],
          message: `"${field}" is required.`,
        });
      }
    }
    if (body.format !== 'html' && body.pageBreakOnH1 === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['pageBreakOnH1'],
        message: '"pageBreakOnH1" is required when "format" is "docx" or "pdf".',
      });
    }
    if (body.format === 'html' && body.backgroundTheme === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['backgroundTheme'],
        message: '"backgroundTheme" is required when "format" is "html".',
      });
    }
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

router.post('/export', expensiveLimiter, async (req, res, next) => {
  try {
    const body = parseBody(exportSchema, req.body);
    const { markdown, format, stylePreset } = body;
    const styleOptions = {
      stylePreset,
      fontPreset: body.fontPreset,
      colorPalette: body.colorPalette,
      headingStyle: body.headingStyle,
      pageBreakOnH1: body.pageBreakOnH1,
      codeBlockStyle: body.codeBlockStyle,
      tableStyle: body.tableStyle,
      backgroundTheme: body.backgroundTheme,
    };
    if (format === 'html') {
      res.set('Content-Type', 'text/html; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="document.html"');
      return res.send(exportService.renderStandaloneHtmlDocument(markdown, styleOptions));
    }
    if (format === 'docx') {
      const docx = await exportService.exportDocx(markdown, styleOptions);
      res.set(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.set('Content-Disposition', 'attachment; filename="document.docx"');
      return res.send(docx);
    }
    const pdf = await exportService.exportPdf(markdown, styleOptions);
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', 'attachment; filename="document.pdf"');
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
