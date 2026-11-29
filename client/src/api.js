// Thin HTTP layer. No business logic lives in the browser: every response is the server's truth.
async function call(url, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch('/api' + url, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
const t = (id) => `/trips/${id}`;
export const api = {
  listTrips: () => call('/trips'),
  overview: () => call('/trips/overview'),
  getTrip: (id) => call(t(id)),
  createTrip: (b) => call('/trips', { method: 'POST', body: b }),
  updateTrip: (id, b) => call(t(id), { method: 'PATCH', body: b }),
  deleteTrip: (id) => call(t(id), { method: 'DELETE' }),
  search: (q) => call('/places/search?q=' + encodeURIComponent(q)),
  addDestination: (id, b) => call(t(id) + '/destinations', { method: 'POST', body: b }),
  noteDestination: (id, d, notes) => call(`${t(id)}/destinations/${d}`, { method: 'PATCH', body: { notes } }),
  removeDestination: (id, d) => call(`${t(id)}/destinations/${d}`, { method: 'DELETE' }),
  addActivity: (id, day, b) => call(`${t(id)}/days/${day}/activities`, { method: 'POST', body: b }),
  updateActivity: (id, day, a, b) => call(`${t(id)}/days/${day}/activities/${a}`, { method: 'PATCH', body: b }),
  removeActivity: (id, day, a) => call(`${t(id)}/days/${day}/activities/${a}`, { method: 'DELETE' }),
  upload: (id, file) => { const f = new FormData(); f.append('file', file); return call(t(id) + '/documents', { method: 'POST', body: f }); },
  removeDoc: (id, d) => call(`${t(id)}/documents/${d}`, { method: 'DELETE' }),
  chat: (b) => call('/assistant/chat', { method: 'POST', body: b }),
  generate: (b) => call('/assistant/generate', { method: 'POST', body: b }),
};
