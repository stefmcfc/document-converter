// AST → Word document (spec §3), using the `docx` package. Fonts and margins come from the
// selected document-style preset; the AST (markdownAst.js) has already reduced Markdown to
// the node shapes handled here, so this module is a straight mapping, not a parser.
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  ExternalHyperlink,
  LevelFormat,
  AlignmentType,
} = require('docx');

const MONOSPACE_FONT = 'Courier New';
const BLOCKQUOTE_INDENT_TWIPS = 720; // 0.5 inch
const TWIPS_PER_INCH = 1440;
const LINE_SPACING_SINGLE = 240; // docx expresses line spacing in 240ths of a line

// Presets store CSS font stacks (shared with the HTML/PDF paths); Word wants a single
// family name, so take the stack's first entry.
function firstFontFamily(cssStack) {
  return String(cssStack)
    .split(',')[0]
    .trim()
    .replace(/^["']|["']$/g, '');
}

function textRun(run, bodyFont) {
  return new TextRun({
    text: run.text,
    bold: run.bold === true,
    italics: run.italic === true,
    font: run.code === true ? MONOSPACE_FONT : bodyFont,
  });
}

function runsToChildren(runs, bodyFont) {
  return (runs || []).map((run) =>
    run.href
      ? new ExternalHyperlink({
          link: run.href,
          children: [new TextRun({ text: run.text, style: 'Hyperlink', font: bodyFont })],
        })
      : textRun(run, bodyFont)
  );
}

function headingParagraph(node, headingFont, spacing) {
  return new Paragraph({
    heading: HeadingLevel[`HEADING_${node.level}`],
    spacing,
    children: runsToChildren(node.runs, headingFont),
  });
}

// One monospace paragraph for the whole block, one TextRun per source line (`break` inserts
// the line break before the run's text).
function codeParagraph(node, spacing) {
  const lines = String(node.text).split('\n');
  return new Paragraph({
    spacing,
    children: lines.map(
      (line, index) =>
        new TextRun({ text: line, font: MONOSPACE_FONT, ...(index > 0 ? { break: 1 } : {}) })
    ),
  });
}

async function buildDocx(nodes, preset) {
  const headingFont = firstFontFamily(preset.headingFont);
  const bodyFont = firstFontFamily(preset.bodyFont);
  const spacing = { line: Math.round(preset.lineHeight * LINE_SPACING_SINGLE) };
  const marginTwips = Math.round(preset.margin * TWIPS_PER_INCH);

  const numberingConfigs = [];
  const children = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'heading':
        children.push(headingParagraph(node, headingFont, spacing));
        break;
      case 'blockquote':
        children.push(
          new Paragraph({
            spacing,
            indent: { left: BLOCKQUOTE_INDENT_TWIPS },
            children: runsToChildren(node.runs, bodyFont),
          })
        );
        break;
      case 'code':
        children.push(codeParagraph(node, spacing));
        break;
      case 'list': {
        // Each ordered list gets its own numbering reference so numbering restarts at 1 for
        // every contiguous list run instead of continuing across the document.
        let numbering;
        if (node.ordered) {
          const reference = `ordered-list-${numberingConfigs.length + 1}`;
          numberingConfigs.push({
            reference,
            levels: [
              {
                level: 0,
                format: LevelFormat.DECIMAL,
                text: '%1.',
                alignment: AlignmentType.START,
              },
            ],
          });
          numbering = { reference, level: 0 };
        }
        for (const itemRuns of node.items) {
          children.push(
            new Paragraph({
              spacing,
              children: runsToChildren(itemRuns, bodyFont),
              ...(node.ordered ? { numbering } : { bullet: { level: 0 } }),
            })
          );
        }
        break;
      }
      default:
        children.push(new Paragraph({ spacing, children: runsToChildren(node.runs, bodyFont) }));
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
