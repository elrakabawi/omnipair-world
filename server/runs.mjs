import { randomUUID } from 'node:crypto';

// Chapter seven is the beacon at Dusk Point. Only server receipt times count.
export const LAST = 7;
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const fields = { start: [], status: ['token'], advance: ['token','chapter'], invalidate: ['token'], name: ['token','name'] };

export async function command(store, body, now = Date.now()) {
  const { action, token, chapter, name } = body ?? {};
  if (!Object.hasOwn(fields, action) || typeof action !== 'string' ||
      Object.keys(body).some(k => k !== 'action' && !fields[action].includes(k))) fail(400, 'Invalid request');
  if (action === 'start') {
    const token = randomUUID();
    await store.create(token, { start: now, last: now, chapter: 0 });
    return { token, elapsed: 0, chapter: 0 };
  }
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/.test(token)) fail(400, 'Invalid key');
  const old = await store.get(token);
  if (!old) fail(404, 'Unknown run');
  if (old.invalid) fail(409, 'Unranked run');
  const run = { ...old };
  if (action === 'name') {
    if (!old.score || typeof name !== 'string' || name.length > 20 || /[\p{Cc}\p{Cf}]/u.test(name)) fail(400, 'Invalid nickname');
    run.score = { ...old.score, name: name.trim() || 'Anonymous' };
  } else if (action !== 'status') {
    if (old.score) fail(409, 'Already finished');
    if (action === 'invalidate') run.invalid = true;
    else {
      if (chapter !== old.chapter + 1 || chapter > LAST) fail(409, 'Out of order');
      if (now - old.last < 1000) fail(409, 'Checkpoint too early');
      run.last = now;
      run.chapter = chapter;
      if (chapter === LAST) run.score = { id: randomUUID(), name: 'Anonymous', elapsed: now - run.start };
    }
  }
  if (action !== 'status' && !await store.replace(token, old, run)) fail(409, 'Run changed');
  return { chapter: run.chapter, elapsed: run.score?.elapsed ?? now - run.start, score: run.score };
}

async function read(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = req.body ?? '';
  if (!raw) for await (const chunk of req) {
    raw += chunk.toString('utf8');
    if (raw.length > 1024) fail(413, 'Request too large');
  }
  try { return JSON.parse(raw); } catch { fail(400, 'Invalid JSON'); }
}

export function handler(store) {
  return async (req, res) => {
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','no-store');
    try {
      if (req.method === 'GET') return res.end(JSON.stringify({ scores: await store.top(), storage: store.storage }));
      if (req.method !== 'POST') fail(405,'POST required');
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403,'Origin mismatch');
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') fail(415,'JSON required');
      res.end(JSON.stringify(await command(store, await read(req))));
    } catch (e) {
      res.statusCode = e.status || 503;
      res.end(JSON.stringify({ error: e.status ? e.message : 'Leaderboard unavailable' }));
    }
  };
}
