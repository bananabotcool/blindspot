/**
 * Shared fetch wrapper — ensures credentials: 'include' on every request.
 */
export async function api(url, options = {}) {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Request failed');
    const err = new Error(text);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/**
 * For requests that may return non-JSON (e.g. 204 No Content).
 */
export async function apiRaw(url, options = {}) {
  const res = await fetch(url, { credentials: 'include', ...options });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Request failed');
    const err = new Error(text);
    err.status = res.status;
    throw err;
  }
  return res;
}

/**
 * For form data uploads (don't set Content-Type — let browser set boundary).
 */
export async function apiUpload(url, formData) {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => 'Upload failed');
    const err = new Error(text);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
