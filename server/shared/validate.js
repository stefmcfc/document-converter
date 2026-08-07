// Shared request-body validation: every route in both apps uses this instead of hand-rolled
// `typeof x !== 'string'` checks, per AGENTS.md.
const ApiError = require('./ApiError');

function parseBody(schema, body) {
  const result = schema.safeParse(body ?? {});
  if (!result.success) {
    throw new ApiError(400, result.error.issues[0].message);
  }
  return result.data;
}

module.exports = { parseBody };
