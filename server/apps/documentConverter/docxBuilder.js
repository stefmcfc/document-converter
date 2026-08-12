// AST → Word document (spec §3, extended by
// claude/specs/document-style-options-pdf-docx.md §4), using the `docx` package. Font, color
// palette, heading style, and page-break-on-h1 come from the selected style options; the AST
// (markdownAst.js) has already reduced Markdown to the node shapes handled here, so this
// module is a straight mapping, not a parser.
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  ExternalHyperlink,
  LevelFormat,
  AlignmentType,
  BorderStyle,
  ShadingType,
} = require('docx');

const MONOSPACE_FONT = 'Courier New';
const BLOCKQUOTE_INDENT_TWIPS = 720; // 0.5 inch
const TWIPS_PER_INCH = 1440;
const LINE_SPACING_SINGLE = 240; // docx expresses line spacing in 240ths of a line
const HEADING_BORDER_SIZE = 6; // eighths of a point (~0.75pt) — a thin rule, not heavy

// Presets store CSS font stacks (shared with the HTML/PDF paths); Word wants a single
// family name, so take the stack's first entry.
function firstFontFamily(cssStack) {
  return String(cssStack)
    .split(',')[0]
    .trim()
    .replace(/^["']|["']$/g, '');
}

// document-palette colors are always resolved 6-digit hex (server/apps/documentConverter/
// exportService.js) — docx wants them without the leading '#'.
function stripHash(hex) {
  return String(hex).replace('#', '');
}

function textRun(run, fontFamily, color) {
  return new TextRun({
    text: run.text,
    bold: run.bold === true,
    italics: run.italic === true,
    font: run.code === true ? MONOSPACE_FONT : fontFamily,
    ...(color ? { color: stripHash(color) } : {}),
  });
}

// Link runs always get the palette's accent color and an underline, explicitly — not Word's
// built-in "Hyperlink" named style, which pulls its color from the document theme rather than
// anything this builder controls per export. `textColor` (only set for headings, see below)
// applies to non-link runs only; a link's color is always its own, regardless of headingStyle.
function runsToChildren(runs, fontFamily, accent, textColor) {
  return (runs || []).map((run) =>
    run.href
      ? new ExternalHyperlink({
          link: run.href,
          children: [
            new TextRun({
              text: run.text,
              font: fontFamily,
              color: stripHash(accent),
              underline: {},
            }),
          ],
        })
      : textRun(run, fontFamily, textColor)
  );
}

// claude/specs/stages/13-code-table-neutral-styles.md — "grey" fully decouples the code-block
// background from the palette (same fixed value as the PDF/HTML path's NEUTRAL_GREY).
const NEUTRAL_GREY_HEX = 'F5F5F5';

// One monospace paragraph for the whole block, one TextRun per source line (`break` inserts
// the line break before the run's text). Shaded with the palette's accentSoft by default — the
// one palette effect from spec §2.2 that's representable in .docx as-is, unlike tables (§2.3).
function codeParagraph(node, spacing, accentSoft, codeBlockStyle) {
  const lines = String(node.text).split('\n');
  const fill = codeBlockStyle === 'grey' ? NEUTRAL_GREY_HEX : stripHash(accentSoft);
  return new Paragraph({
    spacing,
    shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
    children: lines.map(
      (line, index) =>
        new TextRun({ text: line, font: MONOSPACE_FONT, ...(index > 0 ? { break: 1 } : {}) })
    ),
  });
}

// headingStyle -> paragraph-level shading/border, per spec §2.4/§4. `plain`/`coloured` need
// neither.
// "shaded-lined" (claude/specs/style-step-sheet-layout.md §5) combines both effects, so this
// builds the properties object incrementally rather than branching per exact value.
function headingParagraphProperties(headingStyle, accent, accentSoft) {
  const properties = {};
  if (headingStyle === 'shaded' || headingStyle === 'shaded-lined') {
    properties.shading = { fill: stripHash(accentSoft), type: ShadingType.CLEAR, color: 'auto' };
  }
  if (headingStyle === 'lined' || headingStyle === 'shaded-lined') {
    properties.border = {
      bottom: { style: BorderStyle.SINGLE, color: stripHash(accent), size: HEADING_BORDER_SIZE },
    };
  }
  return properties;
}

function headingParagraph(node, fontFamily, spacing, styleOptions, isFirstH1) {
  const { headingStyle, accent, accentSoft, pageBreakOnH1 } = styleOptions;
  const headingTextColor = headingStyle === 'plain' ? undefined : accent;
  return new Paragraph({
    heading: HeadingLevel[`HEADING_${node.level}`],
    spacing,
    ...headingParagraphProperties(headingStyle, accent, accentSoft),
    ...(pageBreakOnH1 && node.level === 1 && !isFirstH1 ? { pageBreakBefore: true } : {}),
    children: runsToChildren(node.runs, fontFamily, accent, headingTextColor),
  });
}

// Each ordered list gets its own numbering reference (pushed onto numberingConfigs) so
// numbering restarts at 1 for every contiguous list run instead of continuing across the
// document.
function listParagraphs(node, fontFamily, accent, spacing, numberingConfigs) {
  let numbering;
  if (node.ordered) {
    const reference = `ordered-list-${numberingConfigs.length + 1}`;
    numberingConfigs.push({
      reference,
      levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START },
      ],
    });
    numbering = { reference, level: 0 };
  }
  return node.items.map(
    (itemRuns) =>
      new Paragraph({
        spacing,
        children: runsToChildren(itemRuns, fontFamily, accent),
        ...(node.ordered ? { numbering } : { bullet: { level: 0 } }),
      })
  );
}

async function buildDocx(nodes, styleOptions) {
  const fontFamily = firstFontFamily(styleOptions.fontFamily);
  const spacing = { line: Math.round(styleOptions.lineHeight * LINE_SPACING_SINGLE) };
  const marginTwips = Math.round(styleOptions.margin * TWIPS_PER_INCH);
  const { accent, accentSoft } = styleOptions;

  let sawFirstH1 = false;
  const numberingConfigs = [];
  const children = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'heading': {
        const isFirstH1 = node.level === 1 && !sawFirstH1;
        if (node.level === 1) sawFirstH1 = true;
        children.push(headingParagraph(node, fontFamily, spacing, styleOptions, isFirstH1));
        break;
      }
      case 'blockquote':
        children.push(
          new Paragraph({
            spacing,
            indent: { left: BLOCKQUOTE_INDENT_TWIPS },
            children: runsToChildren(node.runs, fontFamily, accent),
          })
        );
        break;
      case 'code':
        children.push(codeParagraph(node, spacing, accentSoft, styleOptions.codeBlockStyle));
        break;
      case 'list':
        children.push(...listParagraphs(node, fontFamily, accent, spacing, numberingConfigs));
        break;
      default:
        children.push(
          new Paragraph({ spacing, children: runsToChildren(node.runs, fontFamily, accent) })
        );
    }
  }

  const doc = new Document({
    numbering: { config: numberingConfigs },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: marginTwips,
              right: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

module.exports = { buildDocx };
