import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import './themes.css';
import Home from './Home';
import SlideDeckApp from './apps/slideDeck/SlideDeckApp';
import DocumentConverterApp from './apps/documentConverter/DocumentConverterApp';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/slide-deck/*" element={<SlideDeckApp />} />
        <Route path="/document-converter/*" element={<DocumentConverterApp />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
