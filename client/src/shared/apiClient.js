// Generic fetch wrapper shared by both apps. Each app builds its own specific functions on
// top of this, pointed at its own endpoint prefix — the functions themselves aren't shared,
// only this plumbing (JSON encoding, error-message extraction) is.
export async function apiFetch(path, { method = 'GET', body, isForm = false } = {}) {
  const options = { method };
  if (isForm) {
    options.body = body; // FormData — let the browser set the multipart boundary itself
  } else if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(path, options);
  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const json = await response.json();
      if (json && typeof json.error === 'string') message = json.error;
    } catch {
      // response body wasn't JSON — keep the generic message
    }
    throw new Error(message);
  }
  return response;
}
