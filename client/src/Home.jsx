import { Link } from 'react-router-dom';

// Deliberately minimal — a real homepage/landing page is its own build-order stage
// (PROJECT_PLAN.md Section 11). This just makes the Slide Deck app reachable for now.
export default function Home() {
  return (
    <main className="home">
      <h1>Markdown Converter</h1>
      <ul>
        <li>
          <Link to="/slide-deck">Slide Deck Generator</Link>
        </li>
      </ul>
    </main>
  );
}
