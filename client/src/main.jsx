import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './Home';
import SlideDeckApp from './apps/slideDeck/SlideDeckApp';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/slide-deck/*" element={<SlideDeckApp />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
