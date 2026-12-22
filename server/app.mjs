// The web service. Only the owner's signed requests get past `enter`.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Auth, Limit, address } from './auth.mjs';
import { Fail } from './fail.mjs';
import { MODELS, OpenAI } from './openai.mjs';
import { Spend } from './spend.mjs';
import { HEARD, LANGS, SOURCES, VOICES, job, quiz, reading, talk } from './tutor.mjs';
import { converse } from './voice.mjs';

const KB = 1024, MB = KB * KB;
export const VERSION = 1;
const TYPES = ['chat', 'grade', 'quiz', 'coach', 'script', 'oral', 'profile'];
const KEEP = 15 * 60_000, MOST_JOBS = 8, MOST_CALLS = 2;

export function createApp({ store, origin, hosts, openaiKey, openaiBase, who = '', setupHash, setupUntil, day, month, now = Date.now }) {
  const auth = new Auth({ store, origin, setupHash, setupUntil, now, secret: createHash('sha256').update('sign-in tickets|' + openaiKey).digest() });
  const spend = new Spend({ store, day, month, now });
  const ai = new OpenAI({ key: openaiKey, base: openaiBase, who, spend });

  const send = (res, status, body, headers = {}) => {
    const data = Buffer.isBuffer(body) ? body : Buffer.from(body === undefined ? '' : JSON.stringify(body));
    res.writeHead(status, { ...(!Buffer.isBuffer(body) && body !== undefined && { 'content-type': 'application/json; charset=utf-8' }), 'content-length': data.length, ...headers });
    res.end(data);
  };
  const read = (req, max, patience = 60_000) => new Promise((ok, no) => {
    const parts = [], late = setTimeout(() => { no(new Fail(408, 'bad_request')); req.destroy(); }, patience);
    let size = 0;
    const end = (f, x) => { clearTimeout(late); f(x); };
    if (+req.headers['content-length'] > max) return end(no, new Fail(413, 'too_big'));
    req.on('data', d => { size += d.length; if (size > max) { end(no, new Fail(413, 'too_big')); req.destroy(); } else parts.push(d); });
    req.on('end', () => end(ok, Buffer.concat(parts)));
    req.on('error', () => end(no, new Fail(400, 'bad_request')));
    req.on('close', () => end(no, new Fail(400, 'bad_request')));
  });
  const parse = body => {
    try { const x = JSON.parse(body); if (x && typeof x === 'object' && !Array.isArray(x)) return x; } catch {}
    throw new Fail(400, 'bad_request');
  };
  // Google's front end adds the caller's address last. Anything before it is the caller's own claim.
  const ip = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',').at(-1).trim();

  // ---------- Work that outlives the connection ----------
  // Phones cut the line when the screen locks. The work goes on here under a name
  // the browser chose, and the browser picks it up again under that name.
  const jobs = new Map();
  let reads = 0;
  const running = () => [...jobs.values()].filter(j => !j.over).length;
  const jobName = id => { if (typeof id !== 'string' || !/^[\w-]{8,60}$/.test(id)) throw new Fail(400, 'bad_request'); return id; };
  function begin(id, session, work) {
    // Sent twice after a broken line, it is still one job.
    if (jobs.has(jobName(id))) return jobs.get(id);
    for (const [k, j] of jobs) if (j.over && now() - j.at > KEEP) jobs.delete(k);
    if (running() >= MOST_JOBS) throw new Fail(429, 'slow_down');
    const job = { events: [], ears: new Set(), over: false, at: now(), from: session.thumb, stop: new AbortController() };
    const say = e => { job.events.push(e); for (const f of [...job.ears]) f(); };
    jobs.set(id, job);
    (async () => {
      let last;
      try { last = { type: 'done', ...(await work(say, job.stop.signal)) }; } catch (e) { last = { type: 'error', ...told(e) }; }
      job.over = true; job.at = now();
      say(last);
    })();
    return job;
  }
  /** Streams a job from event `from` on. A line every ten seconds shows that it is alive. */
  function follow(res, job, from = 0) {
    let next = Math.max(0, from | 0);
    if (res.destroyed) return;
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'x-accel-buffering': 'no' });
    const beat = setInterval(() => res.write('data: {"type":"wait"}\n\n'), 10_000);
    const leave = () => { clearInterval(beat); job.ears.delete(flush); };
    const flush = () => {
      while (next < job.events.length) res.write('data: ' + JSON.stringify({ ...job.events[next], n: ++next }) + '\n\n');
      if (job.over) { leave(); res.end(); }
    };
    res.on('close', leave);
    job.ears.add(flush);
    res.write('data: {"type":"wait"}\n\n');
    flush();
  }
  const told = e => {
    if (e instanceof Fail) return { error: e.code, ...e.extra };
    console.error('unexpected', e?.name, e?.code || '', String(e?.stack || '').split('\n').slice(1, 3).join(' '));
    return { error: 'server' };
  };
  const stopJobs = only => { for (const j of jobs.values()) if (!j.over && (!only || j.from === only)) j.stop.abort(); };
  async function keep(id, type, title, value) {
    const data = JSON.stringify(value);
    if (data.length > 700_000) throw new Fail(413, 'too_big');
    if (!(await store.get('vault', id)) && (await store.list('vault', ['at'])).length >= 900) throw new Fail(409, 'vault_full');
    await store.set('vault', id, { type, title: String(title || '').slice(0, 120), at: now(), data, ...(id === 'profile' && { text: String(value?.text || '').slice(0, 1500) }) });
  }
  const about = async () => (await store.get('vault', 'profile'))?.text || '';

  // Sign-in bodies are small and arrive at once. An address may keep only a few unfinished ones open.
  const waiting = new Map();
  async function short(req, max) {
    const from = address(ip(req)), n = waiting.get(from) || 0;
    auth.begins.check(from);
    if (n >= 6) throw new Fail(429, 'slow_down');
    waiting.set(from, n + 1);
    try { return parse(await read(req, max, 4000)); }
    finally { const left = waiting.get(from) - 1; left > 0 ? waiting.set(from, left) : waiting.delete(from); }
  }
  async function open(req, res, path, host) {
    if (path === '/v1/auth/begin') return send(res, 200, await auth.begin(await short(req, 4 * KB), host, ip(req)));
    if (path === '/v1/auth/setup') return send(res, 200, await auth.setup(await short(req, 32 * KB), host, ip(req)));
    if (path === '/v1/auth/login') return send(res, 200, await auth.login(await short(req, 32 * KB), host, ip(req)));
    return enter(req, res, path, host);
  }

  async function enter(req, res, path, host) {
    const gone = new AbortController();
    res.on('close', () => gone.abort());
    const session = await auth.session(req.headers['x-cisa-proof'], { method: req.method, path: req.url, host }, ip(req));
    const max = path === '/v1/transcribe' ? 20 * MB : path === '/v1/tutor' ? 9 * MB : path.startsWith('/v1/vault') ? 800 * KB : 400 * KB;
    const raw = await read(req, max);
    await session.sealed(raw);
    const route = req.method + ' ' + path, body = () => parse(raw);

    switch (route) {
      case 'GET /v1/me': return send(res, 200, { version: VERSION, models: MODELS, voices: VOICES, spend: await spend.totals(), ...(await auth.overview(session)) });
      case 'POST /v1/auth/stepup': return send(res, 200, await auth.stepup(session, body(), host));
      case 'POST /v1/auth/add': await auth.addPasskey(session, body(), host); return send(res, 204);
      case 'POST /v1/auth/drop': await auth.dropPasskey(session, body()); stopJobs(); return send(res, 204);
      case 'POST /v1/auth/password': await auth.setPassword(session, body()); stopJobs(); return send(res, 204);
      case 'POST /v1/auth/logout': { const b = body(); await auth.logout(session, b); stopJobs(b.all ? undefined : session.thumb); return send(res, 204); }

      case 'POST /v1/tutor': {
        const b = body(), input = talk({ ...b, about: await about() });
        const effort = b.deep ? 'high' : b.kind === 'ask' ? 'low' : 'medium';
        return follow(res, begin(b.id, session, async (say, signal) => {
          const { text, model, links } = await ai.respond({ kind: b.kind, input, signal, effort, max: b.deep ? 60_000 : 40_000, search: b.search ? SOURCES : undefined, onText: t => say({ type: 'text', text: t }) });
          return { text, by: model, links };
        }));
      }
      case 'POST /v1/make': {
        const b = { ...body(), about: await about() }, id = jobName(b.id);
        return follow(res, begin(id, session, async (say, signal) => {
          const data = b.kind === 'quiz' ? await quiz(ai, b, signal, step => say({ type: 'step', step })) : await job(ai, b, signal);
          // Kept here, not by the browser, which may be asleep.
          const doc = b.kind === 'quiz' ? { ...data, answers: [] } : { ...(b.note && typeof b.note === 'object' ? b.note : {}), result: data };
          await keep(id, b.kind, b.title, doc).catch(() => {});
          return { data };
        }));
      }
      case 'POST /v1/transcribe': {
        const l = new URL(req.url, 'http://x').searchParams.get('lang');
        const text = await ai.transcribe(raw, String(req.headers['content-type']).split(';')[0], Object.hasOwn(HEARD, l) ? HEARD[l] : [], gone.signal);
        return send(res, 200, { text });
      }
      case 'POST /v1/listen': {
        const b = body();
        if (typeof b.text !== 'string' || !b.text.trim() || b.text.length > 700 || !Object.hasOwn(LANGS, b.lang) || !VOICES.includes(b.voice)) throw new Fail(400, 'bad_request');
        if (reads >= 4) throw new Fail(429, 'slow_down');
        reads++;
        let audio;
        try { ({ audio } = await ai.read({ text: b.text, voice: b.voice, manner: reading(b.lang), signal: gone.signal })); } finally { reads--; }
        return send(res, 200, audio, { 'content-type': 'audio/mpeg' });
      }
      case 'POST /v1/check': return follow(res, begin(body().id, session, (say, signal) => checkup(ai, say, signal)));
      case 'GET /v1/vault': return send(res, 200, { items: (await store.list('vault', ['type', 'title', 'at'])).filter(x => !['profile', 'script'].includes(x.type)).sort((a, b) => b.at - a.at) });
    }
    const task = /^\/v1\/job\/([\w-]{8,60})$/.exec(path)?.[1];
    if (task) {
      const j = jobs.get(task);
      if (req.method === 'DELETE') { j?.stop.abort(); return send(res, 204); }
      if (!j || req.method !== 'GET') throw new Fail(404, 'job_gone');
      return follow(res, j, Number(new URL(req.url, 'http://x').searchParams.get('from')) || 0);
    }
    const id = /^\/v1\/vault\/([\w-]{1,60})$/.exec(path)?.[1];
    if (id && req.method === 'GET') {
      const doc = await store.get('vault', id);
      if (!doc) throw new Fail(404, 'not_found');
      return send(res, 200, { id, type: doc.type, title: doc.title, at: doc.at, data: JSON.parse(doc.data) });
    }
    if (id && req.method === 'PUT') {
      const b = body();
      if (!TYPES.includes(b.type) || (id === 'profile') !== (b.type === 'profile')) throw new Fail(400, 'bad_request');
      await keep(id, b.type, b.title, b.data ?? null);
      return send(res, 204);
    }
    if (id && req.method === 'DELETE') { await store.del('vault', id); return send(res, 204); }
    throw new Fail(404, 'not_found');
  }

  const up = new Limit(30, 60_000, now);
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
      if (!allowed(host)) throw new Fail(421, 'bad_host');
      // For the installer. Google keeps some addresses ending in z for itself.
      if (path === '/v1/up' && req.method === 'GET') { up.hit(address(ip(req))); return send(res, 200, { app: 'cisa-ai', version: VERSION, owner: !!(await auth.owner()) }); }
      if (req.headers.origin !== origin) throw new Fail(403, 'bad_origin');
      res.setHeader('access-control-allow-origin', origin);
      if (req.method === 'OPTIONS') {
        return send(res, 204, undefined, { 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': 'content-type, x-cisa-proof', 'access-control-max-age': '7200' });
      }
      await (req.method === 'POST' && path.startsWith('/v1/auth/') ? open : enter)(req, res, path, host);
    } catch (e) {
      const status = e instanceof Fail ? e.status : 500;
      if (!res.headersSent) send(res, status, told(e), status === 413 || status === 408 ? { connection: 'close' } : {});
      else res.destroy();
    }
  });
  server.requestTimeout = 120_000;
  server.headersTimeout = 15_000;

  // Voice. A browser cannot sign the opening of a socket, so the first message carries the proof.
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 256 * KB });
  // Sockets that have not proved who they are, oldest first. When there are too
  // many the oldest makes room, so strangers cannot keep the owner out.
  const guests = new Map(), calls = new Set(), MOST_GUESTS = 60;
  server.on('upgrade', (req, socket, head) => {
    const host = String(req.headers.host || ''), from = address(ip(req));
    socket.on('error', () => {});
    if (req.url !== '/v1/voice' || req.headers.origin !== origin || !allowed(host) || [...guests.values()].filter(x => x === from).length >= 3) return socket.destroy();
    if (guests.size >= MOST_GUESTS) guests.keys().next().value.destroy();
    guests.set(socket, from);
    const settle = () => guests.delete(socket);
    socket.on('close', settle);
    sockets.handleUpgrade(req, socket, head, ws => {
      const bye = code => { try { ws.send(JSON.stringify({ type: 'error', error: code }), () => ws.terminate()); } catch { ws.terminate(); } setTimeout(() => ws.terminate(), 500).unref(); };
      const slow = setTimeout(() => bye('signin'), 3000);
      ws.on('error', () => ws.terminate());
      ws.on('close', () => { clearTimeout(slow); calls.delete(ws); });
      ws.once('message', async (raw, binary) => {
        clearTimeout(slow);
        try {
          if (binary || raw.length > 200 * KB) throw new Fail(400, 'bad_request');
          const first = parse(raw), payload = String(first.start || '');
          const session = await auth.session(first.proof, { method: 'WS', path: '/v1/voice', host }, ip(req));
          await session.sealed(Buffer.from(payload));
          settle();
          await spend.open();
          const start = { ...parse(payload), about: await about() };
          // From here to the end there is no waiting, so the phone cannot have left unseen
          // and two calls cannot take the same place.
          if (ws.readyState !== 1) return;
          if (calls.size >= MOST_CALLS) throw new Fail(429, 'voice_busy');
          calls.add(ws);
          converse({ ws, ai, spend, start, still: async () => !!(await auth.valid(session.thumb)) });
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
    if (signal.aborted) return;
    say({ type: 'step', step: name });
    const t = Date.now();
    try { const note = await work(); results.push({ name, model: note?.model || model, ok: true, ms: Date.now() - t }); return note; }
    catch (e) { results.push({ name, model, ok: false, error: e instanceof Fail ? e.code : 'server', ms: Date.now() - t }); }
  };
  const input = [{ role: 'user', content: 'Reply with the single word: ready' }], small = { kind: 'check', max: 25_000, effort: 'low', signal };
  await one('deep', MODELS.deep[0], () => ai.respond({ ...small, input }));
  await one('second', MODELS.second[0], () => ai.respond({ ...small, tier: 'second', input }));
  await one('schema', MODELS.deep[0], () => ai.respond({ ...small, input, schema: { type: 'object', additionalProperties: false, properties: { word: { type: 'string' } }, required: ['word'] } }));
  await one('search', MODELS.deep[0], () => ai.respond({ ...small, input: [{ role: 'user', content: 'Search isaca.org and name the five CISA domains.' }], search: ['isaca.org'] }));
  const read = await one('read', MODELS.voice, () => ai.read({ text: '風險評估由業務目標開始。', voice: 'marin', manner: reading('yue'), signal }));
  if (read) await one('listen', MODELS.listen, async () => { if (!(await ai.transcribe(read.audio, 'audio/mpeg', ['yue'])).trim()) throw new Fail(502, 'openai_cut'); });
  return { results };
}
