const test = require('node:test');
const assert = require('node:assert/strict');
const OpenAI = require('openai');
const aiService = require('../shared/aiService');
const ApiError = require('../shared/ApiError');

function fakeClient(createImpl) {
  return { chat: { completions: { create: createImpl } } };
}

function chatResponse(content) {
  return { choices: [{ message: { content } }] };
}

test('isAvailable reflects whether OPENAI_API_KEY is set', () => {
  const original = process.env.OPENAI_API_KEY;
  try {
    delete process.env.OPENAI_API_KEY;
    assert.equal(aiService.isAvailable(), false);
    process.env.OPENAI_API_KEY = 'sk-test';
    assert.equal(aiService.isAvailable(), true);
  } finally {
    if (original === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = original;
  }
});

test('enhance sends items to the client and returns results for valid ids', async () => {
  const client = fakeClient(async () =>
    chatResponse(JSON.stringify({ items: [{ id: 1, content: 'Better text' }] }))
  );
  const result = await aiService.enhance({
    items: [{ id: 1, content: 'Original text' }],
    systemPrompt: 'improve this',
    field: 'content',
    client,
  });
  assert.deepEqual(result, [{ id: 1, content: 'Better text' }]);
});

test('enhance filters out entries with unknown ids', async () => {
  const client = fakeClient(async () =>
    chatResponse(JSON.stringify({ items: [{ id: 999, content: 'Not requested' }] }))
  );
  const result = await aiService.enhance({
    items: [{ id: 1, content: 'Original' }],
    systemPrompt: 'improve this',
    field: 'content',
    client,
  });
  assert.deepEqual(result, []);
});

test('enhance filters out entries with an empty or missing field value', async () => {
  const client = fakeClient(async () =>
    chatResponse(JSON.stringify({ items: [{ id: 1, content: '' }, { id: 2 }] }))
  );
  const result = await aiService.enhance({
    items: [
      { id: 1, content: 'a' },
      { id: 2, content: 'b' },
    ],
    systemPrompt: 'improve this',
    field: 'content',
    client,
  });
  assert.deepEqual(result, []);
});

test('enhance strips a markdown code fence wrapped around the JSON response', async () => {
  const fenced = '```json\n' + JSON.stringify({ items: [{ id: 1, content: 'Fixed' }] }) + '\n```';
  const client = fakeClient(async () => chatResponse(fenced));
  const result = await aiService.enhance({
    items: [{ id: 1, content: 'a' }],
    systemPrompt: 'improve this',
    field: 'content',
    client,
  });
  assert.deepEqual(result, [{ id: 1, content: 'Fixed' }]);
});

test('enhance retries without JSON mode when the provider rejects response_format', async () => {
  let callCount = 0;
  const client = fakeClient(async (params) => {
    callCount += 1;
    if (params.response_format) {
      throw new OpenAI.APIError(
        400,
        undefined,
        'Unsupported parameter: response_format',
        undefined
      );
    }
    return chatResponse(JSON.stringify({ items: [{ id: 1, content: 'Retried ok' }] }));
  });
  const result = await aiService.enhance({
    items: [{ id: 1, content: 'a' }],
    systemPrompt: 'improve this',
    field: 'content',
    client,
  });
  assert.equal(callCount, 2);
  assert.deepEqual(result, [{ id: 1, content: 'Retried ok' }]);
});

test('enhance maps a 401 provider error to a user-safe 502 ApiError', async () => {
  const client = fakeClient(async () => {
    throw new OpenAI.APIError(401, {}, 'Invalid API key', undefined);
  });
  await assert.rejects(
    () =>
      aiService.enhance({
        items: [{ id: 1, content: 'a' }],
        systemPrompt: 'x',
        field: 'content',
        client,
      }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 502);
      assert.doesNotMatch(err.message, /Invalid API key/);
      return true;
    }
  );
});

test('enhance maps a 429 provider error to a user-safe 502 ApiError', async () => {
  const client = fakeClient(async () => {
    throw new OpenAI.APIError(429, {}, 'Rate limited', undefined);
  });
  await assert.rejects(
    () =>
      aiService.enhance({
        items: [{ id: 1, content: 'a' }],
        systemPrompt: 'x',
        field: 'content',
        client,
      }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 502);
      return true;
    }
  );
});

test('enhance maps a connection error to a user-safe 502 ApiError', async () => {
  const client = fakeClient(async () => {
    throw new OpenAI.APIConnectionError({ message: 'ECONNREFUSED' });
  });
  await assert.rejects(
    () =>
      aiService.enhance({
        items: [{ id: 1, content: 'a' }],
        systemPrompt: 'x',
        field: 'content',
        client,
      }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 502);
      return true;
    }
  );
});

test('enhance maps an unparseable response to a user-safe 502 ApiError', async () => {
  const client = fakeClient(async () => chatResponse('not json at all'));
  await assert.rejects(
    () =>
      aiService.enhance({
        items: [{ id: 1, content: 'a' }],
        systemPrompt: 'x',
        field: 'content',
        client,
      }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 502);
      return true;
    }
  );
});
