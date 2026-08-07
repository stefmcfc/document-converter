const test = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');
const { parseBody } = require('../shared/validate');
const ApiError = require('../shared/ApiError');

const schema = z.object({ markdown: z.string().min(1, 'need markdown') });

test('parseBody returns the parsed data on success', () => {
  const data = parseBody(schema, { markdown: 'hello' });
  assert.deepEqual(data, { markdown: 'hello' });
});

test('parseBody throws a 400 ApiError using the schema message on failure', () => {
  assert.throws(
    () => parseBody(schema, { markdown: '' }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 400);
      assert.equal(err.message, 'need markdown');
      return true;
    }
  );
});

test('parseBody handles an undefined/missing body without throwing a different error type', () => {
  assert.throws(() => parseBody(schema, undefined), ApiError);
});
