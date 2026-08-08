// quiet: true — recent dotenv versions print a rotating promotional tip to stdout on every
// load otherwise, which has no place in this app's own server output.
// path is explicit because dotenv otherwise resolves .env relative to process.cwd(), which
// is the repo root when this runs via `npm run dev` from root — not server/.env.
require('dotenv').config({ path: require('path').join(__dirname, '.env'), quiet: true });
const app = require('./app');

const port = process.env.PORT || 3001;

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
