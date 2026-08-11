import { Link } from 'react-router-dom';

// Thin navigation layer only — deliberately not coupled to either app's internal
// components or state, so a third app (or splitting one out later) stays cheap.
export default function Home() {
  return (
    <main className="home">
      <h1>Markdown Converter</h1>
      <ul>
        <li>
          <Link to="/slide-deck">Slide Deck Generator</Link>
        </li>
        <li>
          <Link to="/document-converter">Document Converter</Link>
        </li>
      </ul>
    </main>
  );
}
