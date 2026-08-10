// html is always server-sanitized (server/shared/markdown.js) before it reaches here —
// never render client-generated HTML this way. One continuous scrollable panel: the whole
// document, no slide tabs or per-chunk navigation.
export default function DocumentPreview({ html }) {
  return <div className="document-preview" dangerouslySetInnerHTML={{ __html: html }} />;
}
