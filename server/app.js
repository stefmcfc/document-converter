const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const multer = require('multer');

const aiService = require('./shared/aiService');
const ApiError = require('./shared/ApiError');
const slideDeckRoutes = require('./apps/slideDeck/routes');
const documentConverterRoutes = require('./apps/documentConverter/routes');

const app = express();

app.use(helmet());
app.disable('x-powered-by');

// Browser traffic arrives same-origin through the Vite proxy in dev, so CORS only needs to
// admit the client directly. Without this restriction any website open in the user's browser
// could call the local API cross-origin — e.g. spend the configured AI key via /enhance.
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));

// enhancementAvailable lets each app's client disable its Enhance step with a notice instead
// of discovering a missing key via a failed request.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', enhancementAvailable: aiService.isAvailable() });
});

app.use('/api/slide-deck', slideDeckRoutes);
app.use('/api/documents', documentConverterRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Central error handler — the only place error responses are produced, so their shape stays
// { error: "message" } everywhere. The unused fourth parameter is required: Express
// recognises error handlers by arity.
app.use((err, req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large — the limit is 5 MB.'
        : 'File upload failed.';
    return res.status(400).json({ error: message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large — the limit is 5 MB.' });
  }
  console.error(err); // full detail stays server-side
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

module.exports = app;
