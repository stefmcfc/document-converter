const test = require('node:test');
const assert = require('node:assert/strict');
const ApiError = require('../shared/ApiError');

test('ApiError is an instance of Error carrying a status code', () => {
  const err = new ApiError(404, 'Not found.');
  assert.ok(err instanceof Error);
  assert.equal(err.status, 404);
  assert.equal(err.message, 'Not found.');
});

test('ApiError.name identifies it as ApiError, not a generic Error', () => {
  const err = new ApiError(400, 'Bad request.');
  assert.equal(err.name, 'ApiError');
});
