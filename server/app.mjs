// The web service. Only the owner's signed requests get past `enter`.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Auth } from './auth.mjs';
import { Fail } from './fail.mjs';
import { MODELS, OpenAI } from './openai.mjs';
import { Spend } from './spend.mjs';
import { HEARD, LANGS, SOURCES, VOICES, job, quiz, reading, talk } from './tutor.mjs';
import { converse } from './voice.mjs';

const KB = 1024, MB = KB * KB;
export const VERSION = 1;
const TYPES = ['chat', 'grade', 'quiz', 'coach', 'script', 'oral', 'profile'];

export function createApp({ store, origin, hosts, openaiKey, openaiBase, setupHash, setupUntil, day, month, now = Date.now }) {
  const auth = new Auth({ store, origin, setupHash, setupUntil, now });
  const spend = new Spend({ store, day, month, now });
  const ai = new OpenAI({ key: openaiKey, base: openaiBase, spend });
  let jobs = 0;

  const send = (res, status, body, headers = {}) => {
    const data = Buffer.isBuffer(body) ? body : Buffer.from(body === undefined ? '' : JSON.stringify(body));
    res.writeHead(status, { ...(!Buffer.isBuffer(body) && body !== undefined && { 'content-type': 'application/json; charset=utf-8' }), 'content-length': data.length, ...headers });
    res.end(data);
  };
  const read = (req, max) => new Promise((ok, no) => {
    const parts = [];
    let size = 0;
    if (+req.headers['content-length'] > max) return no(new Fail(413, 'too_big'));
    req.on('data', d => { size += d.length; if (size > max) { no(new Fail(413, 'too_big')); req.destroy(); } else parts.push(d); });
    req.on('end', () => ok(Buffer.concat(parts)));
    req.on('error', () => no(new Fail(400, 'bad_request')));
    req.on('aborted', () => no(new Fail(400, 'bad_request')));
  });
  const parse = body => {
    try { const x = JSON.parse(body); if (x && typeof x === 'object' && !Array.isArray(x)) return x; } catch {}
    throw new Fail(400, 'bad_request');
  };
  // Google's front end adds the caller's address last. Anything before it is the caller's own claim.
  const ip = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').at(-1).trim();

  /** Long answers arrive as events. A line every ten seconds keeps phones from giving up. */
  async function events(req, res, work) {
    if (jobs >= 8) throw new Fail(429, 'slow_down');
    jobs++;
    const stop = new AbortController();
    res.on('close', () => stop.abort());
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'x-accel-buffering': 'no' });
    const say = x => { if (!res.writableEnded && !res.destroyed) res.write('data: ' + JSON.stringify(x) + '\n\n'); };
    say({ type: 'start' });
    const beat = setInterval(() => say({ type: 'wait' }), 10_000);
    try { say({ type: 'done', ...(await work(say, stop.signal)) }); }
    catch (e) { say({ type: 'error', ...told(e) }); }
    finally { jobs--; clearInterval(beat); res.end(); }
  }
  const told = e => {
    if (e instanceof Fail) return { error: e.code, ...e.extra };
    console.error('unexpected', e?.name, e?.code || '', String(e?.stack || '').split('\n').slice(1, 3).join(' '));
    return { error: 'server' };
  };
  const about = async () => (await store.get('vault', 'profile'))?.text || '';

  async function open(req, res, path, host) {
    if (path === '/v1/auth/begin') return send(res, 200, await auth.begin(parse(await read(req, 4 * KB)), host, ip(req)));
    if (path === '/v1/auth/setup') return send(res, 200, await auth.setup(parse(await read(req, 32 * KB)), host, ip(req)));
    if (path === '/v1/auth/login') return send(res, 200, await auth.login(parse(await read(req, 32 * KB)), host, ip(req)));
    return enter(req, res, path, host);
  }

  async function enter(req, res, path, host) {
    const session = await auth.session(req.headers['x-cisa-proof'], { method: req.method, path: req.url, host });
    const max = path === '/v1/transcribe' ? 20 * MB : path === '/v1/tutor' ? 9 * MB : path.startsWith('/v1/vault') ? 800 * KB : 400 * KB;
    const raw = await read(req, max);
    await session.sealed(raw);
    const route = req.method + ' ' + path, body = () => parse(raw);

    switch (route) {
      case 'GET /v1/me': return send(res, 200, { version: VERSION, models: MODELS, voices: VOICES, spend: await spend.totals(), ...(await auth.overview(session)) });
      case 'POST /v1/auth/stepup': return send(res, 200, await auth.stepup(session, body(), host));
      case 'POST /v1/auth/add': await auth.addPasskey(session, body(), host); return send(res, 204);
      case 'POST /v1/auth/drop': await auth.dropPasskey(session, body()); return send(res, 204);
      case 'POST /v1/auth/password': await auth.setPassword(session, body()); return send(res, 204);
      case 'POST /v1/auth/logout': await auth.logout(session, body()); return send(res, 204);

      case 'POST /v1/tutor': {
        const b = body(), input = talk({ ...b, about: await about() });
        return events(req, res, async (say, signal) => {
          const { model, links } = await ai.respond({ kind: b.kind, input, signal, effort: b.deep ? 'high' : 'low', max: 12_000,
            search: b.search ? SOURCES : undefined, onText: t => say({ type: 'text', text: t }) });
          return { model, links };
        });
      }
      case 'POST /v1/make': {
        const b = { ...body(), about: await about() };
        return events(req, res, (say, signal) => (b.kind === 'quiz' ? quiz(ai, b, signal, step => say({ type: 'step', step })) : job(ai, b, signal)).then(data => ({ data })));
      }
      case 'POST /v1/transcribe': {
        const l = new URL(req.url, 'http://x').searchParams.get('lang');
        const text = await ai.transcribe(raw, String(req.headers['content-type']).split(';')[0], Object.hasOwn(HEARD, l) ? HEARD[l] : [],
          'CISA, ISACA, IS audit, COBIT, RTO, RPO, SoD, firewall, IDS, IPS, PKI, SDLC, BCP, DRP');
        return send(res, 200, { text });
      }
      case 'POST /v1/listen': {
        const b = body();
        if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 700 || !Object.hasOwn(LANGS, b.lang) || !VOICES.includes(b.voice)) throw new Fail(400, 'bad_request');
        const stop = new AbortController();
        res.on('close', () => stop.abort());
        const { audio } = await ai.read({ text: b.text, voice: b.voice, manner: reading(b.lang), signal: stop.signal });
        return send(res, 200, audio, { 'content-type': 'audio/mpeg' });
      }
      case 'POST /v1/check': return events(req, res, (say, signal) => checkup(ai, say, signal));
      case 'GET /v1/vault': return send(res, 200, { items: (await store.list('vault', ['type', 'title', 'at'])).filter(x => x.type !== 'profile').sort((a, b) => b.at - a.at) });
    }
    const id = /^\/v1\/vault\/([\w-]{1,40})$/.exec(path)?.[1];
    if (id && req.method === 'GET') {
      const doc = await store.get('vault', id);
      if (!doc) throw new Fail(404, 'not_found');
      return send(res, 200, { id, type: doc.type, title: doc.title, at: doc.at, data: JSON.parse(doc.data) });
    }
    if (id && req.method === 'PUT') {
      const b = body();
      if (!TYPES.includes(b.type) || (id === 'profile') !== (b.type === 'profile')) throw new Fail(400, 'bad_request');
      const data = JSON.stringify(b.data ?? null);
      if (data.length > 700_000) throw new Fail(413, 'too_big');
      const old = await store.get('vault', id);
      if (!old && (await store.list('vault', ['at'])).length >= 900) throw new Fail(409, 'vault_full');
      await store.set('vault', id, { type: b.type, title: String(b.title || '').slice(0, 120), at: now(), data, ...(id === 'profile' && { text: String(b.data?.text || '').slice(0, 1500) }) });
      return send(res, 204);
    }
    if (id && req.method === 'DELETE') { await store.del('vault', id); return send(res, 204); }
    throw new Fail(404, 'not_found');
  }

  const allowed = host => hosts.some(h => (h instanceof RegExp ? h.test(host) : h === host));
  const server = createServer(async (req, res) => {
    const host = String(req.headers.host || ''), path = req.url.split('?')[0];
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    res.setHeader('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('strict-transport-security', 'max-age=31536000');
    res.setHeader('vary', 'Origin');
    try {
      if (path === '/healthz' && req.method === 'GET') return send(res, 200, { app: 'cisa-ai', version: VERSION });
      if (!allowed(host)) throw new Fail(421, 'bad_host');
      if (req.headers.origin !== origin) throw new Fail(403, 'bad_origin');
      res.setHeader('access-control-allow-origin', origin);
      if (req.method === 'OPTIONS') {
        return send(res, 204, undefined, { 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': 'content-type, x-cisa-proof', 'access-control-max-age': '7200' });
      }
      await (req.method === 'POST' && path.startsWith('/v1/auth/') ? open : enter)(req, res, path, host);
    } catch (e) {
      const status = e instanceof Fail ? e.status : 500;
      if (!res.headersSent) send(res, status, told(e), status === 413 ? { connection: 'close' } : {});
      else res.destroy();
    }
  });
  server.requestTimeout = 120_000;
  server.headersTimeout = 15_000;

  // Voice. A browser cannot sign the opening of a socket, so the first message carries the proof.
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 256 * KB });
  let calls = 0;
  server.on('upgrade', (req, socket, head) => {
    const host = String(req.headers.host || '');
    if (req.url !== '/v1/voice' || req.headers.origin !== origin || !allowed(host) || calls >= 2) return socket.destroy();
    sockets.handleUpgrade(req, socket, head, ws => {
      const bye = code => { try { ws.send(JSON.stringify({ type: 'error', error: code })); } catch {} ws.close(4000, code); };
      const slow = setTimeout(() => bye('signin'), 8000);
      ws.on('error', () => ws.terminate());
      ws.once('message', async (raw, binary) => {
        clearTimeout(slow);
        try {
          if (binary || raw.length > 200 * KB) throw new Fail(400, 'bad_request');
          const first = parse(raw), payload = String(first.start || '');
          const session = await auth.session(first.proof, { method: 'WS', path: '/v1/voice', host });
          await session.sealed(Buffer.from(payload));
          await spend.open();
          calls++;
          ws.once('close', () => { calls--; });
          converse({ ws, ai, spend, start: { ...parse(payload), about: await about() } });
        } catch (e) { bye(told(e).error); }
      });
    });
  });
  return Object.assign(server, { auth, spend, ai });
}

/** One small real call to each model, so a missing permission shows before it is needed. */
async function checkup(ai, say, signal) {
  const results = [];
  const one = async (name, model, work) => {
    say({ type: 'step', step: name });
    const t = Date.now();
    try { const note = await work(); results.push({ name, model: note?.model || model, ok: true, ms: Date.now() - t }); return note; }
    catch (e) { results.push({ name, model, ok: false, error: e instanceof Fail ? e.code : 'server', ms: Date.now() - t }); }
  };
  const input = [{ role: 'user', content: 'Reply with the single word: ready' }], small = { kind: 'check', max: 2000, effort: 'low', signal };
  await one('deep', MODELS.deep[0], () => ai.respond({ ...small, input }));
  await one('second', MODELS.second[0], () => ai.respond({ ...small, tier: 'second', input }));
  await one('schema', MODELS.deep[0], () => ai.respond({ ...small, input, schema: { type: 'object', additionalProperties: false, properties: { word: { type: 'string' } }, required: ['word'] } }));
  await one('search', MODELS.deep[0], () => ai.respond({ ...small, max: 6000, input: [{ role: 'user', content: 'Search isaca.org and name the five CISA domains.' }], search: ['isaca.org'] }));
  const read = await one('read', MODELS.voice, () => ai.read({ text: '風險評估由業務目標開始。', voice: 'marin', manner: reading('yue'), signal }));
  if (read) await one('listen', MODELS.listen, async () => { if (!(await ai.transcribe(read.audio, 'audio/mpeg', ['yue'])).trim()) throw new Fail(502, 'openai_cut'); });
  return { results };
}
export const code = () => {
  const letters = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from(randomBytes(24), b => letters[b % 32]).join('');
};
