// AI enhancement, shared by both apps. All provider specifics live here only. Any
// OpenAI-compatible provider works without code changes: the SDK reads OPENAI_BASE_URL from
// the environment, so Ollama, OpenRouter, Google AI Studio, and Groq are all just .env
// settings. What differs per app/mode (instructions, which field is being replaced) is
// supplied by the caller — this module only knows how to talk to the provider.
const OpenAI = require('openai');
const ApiError = require('./ApiError');

const DEFAULT_MODEL = 'gpt-4o-mini';
const REQUEST_TIMEOUT_MS = 60 * 1000;

// Checked per request, not at module load — a missing key must never crash the server, it
// just disables enhancement in whichever app calls this.
function isAvailable() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function createClient() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: REQUEST_TIMEOUT_MS });
}

// Upstream failures become ApiErrors with user-safe messages; SDK details (stack, request
// ids, key fragments) stay server-side.
function toApiError(err) {
  if (err instanceof OpenAI.APIError) {
    if (err.status === 401) {
      return new ApiError(502, 'The AI provider rejected the API key — check OPENAI_API_KEY.');
    }
    if (err.status === 429) {
      return new ApiError(502, 'The AI service is rate-limiting requests. Try again shortly.');
    }
  }
  if (err instanceof OpenAI.APIConnectionError) {
    return new ApiError(502, 'The AI service could not be reached. Your content is unchanged.');
  }
  console.error(err);
  return new ApiError(502, 'AI enhancement failed. Your content is unchanged.');
}

// Not every OpenAI-compatible provider or model supports JSON mode — some reject the request
// with a 400 that names the parameter. Those we retry without it; the prompt alone usually
// suffices.
function isJsonModeRejection(err) {
  return (
    err instanceof OpenAI.APIError &&
    err.status === 400 &&
    /response_format|json_object|json mode/i.test(String(err.message))
  );
}

// Models running without JSON mode often wrap their JSON in a Markdown code fence; unwrap it
// so JSON.parse sees the payload. Done with string ops — the equivalent regex backtracks
// super-linearly on adversarial input.
function stripCodeFence(text) {
  let s = text.trim();
  if (s.length < 6 || !s.startsWith('```') || !s.endsWith('```')) return text;
  s = s.slice(3, -3);
  if (s.startsWith('json')) s = s.slice(4);
  return s.trim();
}

/**
 * Enhance a batch of items in one request.
 * @param {object} params
 * @param {{ id: number | string, [key: string]: unknown }[]} params.items - sent to the
 *   model as-is (JSON-stringified); only `id` is required by this function itself.
 * @param {string} params.systemPrompt - full system prompt, including the expected response
 *   shape `{"items": [{"id": <same id>, "<field>": "..."}]}` — built by the caller since
 *   instructions differ per app/mode.
 * @param {string} params.field - which field of each response item holds the enhanced value.
 * @param {object} [params.client] - injectable for tests; defaults to a real OpenAI client.
 * @returns {Promise<{ id: number | string, [field]: string }[]>} one entry per item the
 *   model returned usable output for — items it skipped or mangled are simply absent, so one
 *   bad item never fails the rest.
 */
async function enhance({ items, systemPrompt, field, client = createClient() }) {
  const request = (jsonMode) =>
    client.chat.completions.create({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(items) },
      ],
    });

  let response;
  try {
    response = await request(true);
  } catch (err) {
    if (!isJsonModeRejection(err)) throw toApiError(err);
    try {
      response = await request(false);
    } catch (retryErr) {
      throw toApiError(retryErr);
    }
  }

  let parsed;
  try {
    parsed = JSON.parse(stripCodeFence(response.choices[0].message.content));
  } catch {
    throw new ApiError(502, 'The AI returned an unusable response. Your content is unchanged.');
  }

  const validIds = new Set(items.map((item) => item.id));
  return (Array.isArray(parsed.items) ? parsed.items : []).filter((entry) => {
    if (!entry || !validIds.has(entry.id)) return false;
    // `field` is always a fixed string chosen by the calling route (e.g. "content" or
    // "notes"), never taken from the request body — not user-controlled. `entry` is parsed
    // JSON from the model response, and this is a read, not an assignment, so there is no
    // prototype-pollution path here even if `field` were ever attacker-influenced.
    if (!Object.prototype.hasOwnProperty.call(entry, field)) return false;
    // eslint-disable-next-line security/detect-object-injection -- see comment above
    const value = entry[field];
    return typeof value === 'string' && value.trim() !== '';
  });
}

module.exports = { enhance, isAvailable };
