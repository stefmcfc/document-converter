// quiet: true — recent dotenv versions print a rotating promotional tip to stdout on every
// load otherwise, which has no place in this app's own server output.
require('dotenv').config({ quiet: true });
const app = require('./app');

const port = process.env.PORT || 3001;

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
