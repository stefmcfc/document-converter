import { Link } from 'react-router-dom';
import PaletteSwitcher from './PaletteSwitcher';

// Rendered once around every route in main.jsx — a persistent top bar is how the palette
// switcher ends up visible on every page without per-page wiring.
export default function AppShell({ children }) {
  return (
    <>
      <header className="app-shell-header">
        <Link to="/" className="app-shell-title">
          Markdown Converter
        </Link>
        <PaletteSwitcher />
      </header>
      {children}
    </>
  );
}
