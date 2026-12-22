// A software passkey, a browser that signs its requests and a stand-in OpenAI.
import { createHash, generateKeyPairSync, randomBytes, sign, webcrypto } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { createApp } from '../app.mjs';
import { MemoryStore } from '../store.mjs';
import { challenge, proofText, sha, thumbprint } from '../auth.mjs';

export const ORIGIN = 'https://heymian-dotcom.github.io', CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const GOOD = 'correct horse battery 9';
const b64 = x => Buffer.from(x).toString('base64url');
const head = (major, n) => (n < 24 ? Buffer.from([(major << 5) | n]) : n < 256 ? Buffer.from([(major << 5) | 24, n]) : Buffer.from([(major << 5) | 25, n >> 8, n & 255]));
const cbor = v => {
  if (Number.isInteger(v)) return v >= 0 ? head(0, v) : head(1, -1 - v);
  if (Buffer.isBuffer(v)) return Buffer.concat([head(2, v.length), v]);
  if (typeof v === 'string') return Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)]);
  return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])]);
};
export class Passkey {
  constructor() {
    this.id = randomBytes(20); this.pair = generateKeyPairSync('ec', { namedCurve: 'P-256' }); this.counter = 0;
  }
  #client(type, chal, origin) { return Buffer.from(JSON.stringify({ type, challenge: chal, origin, crossOrigin: false })); }
  create(chal, { origin = ORIGIN, rp = new URL(origin).hostname, flags = 0x45 } = {}) {
    const j = this.pair.publicKey.export({ format: 'jwk' }), n = Buffer.alloc(2);
    n.writeUInt16BE(this.id.length);
    const cose = cbor(new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(j.x, 'base64url')], [-3, Buffer.from(j.y, 'base64url')]]));
    const data = Buffer.concat([sha(rp), Buffer.from([flags]), Buffer.alloc(4), Buffer.alloc(16), n, this.id, cose]);
    return { id: b64(this.id), rawId: b64(this.id), type: 'public-key', clientExtensionResults: {}, response: {
      clientDataJSON: b64(this.#client('webauthn.create', chal, origin)), attestationObject: b64(cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', data]]))) } };
  }
  get(chal, { origin = ORIGIN, rp = new URL(origin).hostname, flags = 0x05, counter } = {}) {
    const n = Buffer.alloc(4); n.writeUInt32BE(counter ?? this.counter);
    const data = Buffer.concat([sha(rp), Buffer.from([flags]), n]), client = this.#client('webauthn.get', chal, origin);
    return { id: b64(this.id), rawId: b64(this.id), type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: b64(client), authenticatorData: b64(data),
      signature: b64(sign('sha256', Buffer.concat([data, createHash('sha256').update(client).digest()]), this.pair.privateKey)) } };
  }
}
export class Browser {
  static async open(base, host) {
    const b = new Browser();
    b.base = base; b.host = host || new URL(base).host;
    b.keys = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const { kty, crv, x, y } = await webcrypto.subtle.exportKey('jwk', b.keys.publicKey);
    b.jwk = { kty, crv, x, y }; b.thumb = thumbprint(b.jwk); b.shift = 0;
    return b;
  }
  async raw(method, path, body, headers = {}) {
    const r = await fetch(this.base + path, { method, body, headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers } });
    const type = r.headers.get('content-type') || '';
    return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() : type.includes('event') ? (await r.text()).split('\n\n').filter(Boolean).map(x => JSON.parse(x.slice(6))) : Buffer.from(await r.arrayBuffer()) };
  }
  async proof(method, path, body = '', { nonce = b64(randomBytes(18)), ts = Date.now() + this.shift } = {}) {
    const said = proofText(method, path, this.host, String(ts), nonce, sha(body).toString('hex'));
    return ['v1', this.thumb, ts, nonce, b64(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.keys.privateKey, Buffer.from(said)))].join('.');
  }
  async call(method, path, data, type) {
    const body = data === undefined ? undefined : Buffer.isBuffer(data) ? data : JSON.stringify(data);
    return this.raw(method, path, body, { 'x-cisa-proof': await this.proof(method, path, body), ...(type && { 'content-type': type }) });
  }
  async begin(purpose, more = {}) { return (await this.raw('POST', '/v1/auth/begin', JSON.stringify({ key: this.jwk, purpose, ...more }))).body.nonce; }
  chal(purpose, nonce, host = this.host) { return challenge(purpose, host, this.thumb, nonce); }
  async setup(key, { code = CODE, password = GOOD, begin = code } = {}) {
    const first = await this.raw('POST', '/v1/auth/begin', JSON.stringify({ key: this.jwk, purpose: 'setup', code: begin }));
    if (first.status !== 200) return first;
    const { nonce } = first.body;
    return this.raw('POST', '/v1/auth/setup', JSON.stringify({ nonce, key: this.jwk, code, password, credential: key.create(this.chal('setup', nonce)), device: 'iPhone' }));
  }
  async loginBody(key, password = GOOD, options) {
    const nonce = await this.begin('login');
    return JSON.stringify({ nonce, key: this.jwk, password, credential: key.get(this.chal('login', nonce), options), device: 'Windows' });
  }
  async login(key, password, options) { return this.raw('POST', '/v1/auth/login', await this.loginBody(key, password, options)); }
  async stepup(key, password = GOOD) {
    const nonce = await this.begin('stepup');
    return this.call('POST', '/v1/auth/stepup', { nonce, key: this.jwk, password, credential: key.get(this.chal('stepup', nonce)) });
  }
  /** A long job, followed to its end. */
  async job(path, data, id = 'job-' + b64(randomBytes(9))) { const r = await this.call('POST', path, { id, ...data }); return { ...r, id, end: r.body.at?.(-1) }; }
}

/** Answers like OpenAI does. `script` maps a schema name (or "text") to a function of the request. */
export async function fakeOpenAI(script = {}) {
  const seen = [], usage = { input_tokens: 1000, output_tokens: 100, input_tokens_details: { cached_tokens: 0 } };
  const server = createServer((req, res) => {
    const parts = [];
    req.on('data', d => parts.push(d));
    req.on('end', async () => {
      const raw = Buffer.concat(parts), auth = req.headers.authorization;
      if (req.url === '/v1/audio/transcriptions') {
        seen.push({ url: req.url, auth, form: raw.toString('latin1') });
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ text: script.heard || '風險評估由業務目標開始', usage: { type: 'duration', seconds: 3 } }));
      }
      const body = JSON.parse(raw), name = body.text?.format?.name || 'text';
      seen.push({ url: req.url, auth, body });
      const answer = await (script[name] || (() => 'Hello.'))(body, seen);
      if (answer?.hang) { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('data: ' + JSON.stringify({ type: 'response.output_text.delta', delta: 'half an answer' }) + '\n\n'); return setTimeout(() => res.end(), answer.hang); }
      if (answer?.events) { res.writeHead(200, { 'content-type': 'text/event-stream' }); for (const e of answer.events) res.write('data: ' + JSON.stringify(e) + '\n\n'); return res.end(); }
      if (answer?.status) { res.writeHead(answer.status, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: answer.error })); }
      const text = typeof answer === 'string' ? answer : JSON.stringify(answer.data ?? answer);
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const say = x => res.write('event: ' + x.type + '\ndata: ' + JSON.stringify(x) + '\n\n');
      for (let i = 0; i < text.length; i += 40) say({ type: 'response.output_text.delta', delta: text.slice(i, i + 40) });
      say({ type: 'response.completed', response: { status: 'completed', usage, output: [{ type: 'message', content: [{ type: 'output_text', text, annotations: body.tools ? [{ type: 'url_citation', url: 'https://www.isaca.org/x?utm_source=openai', title: 'ISACA' }] : [] }] }] } });
      res.end();
    });
  });
  const wss = new WebSocketServer({ server });
  wss.on('connection', (ws, req) => {
    seen.push({ url: req.url, auth: req.headers.authorization, ws: true });
    seen.sockets ||= new Set(); seen.sockets.add(ws); ws.on('close', () => seen.sockets.delete(ws));
    ws.on('message', raw => {
      const e = JSON.parse(raw); seen.push({ event: e });
      if (script.event?.(e, ws)) return;
      if (e.type !== 'response.create') return;
      const given = e.response.input?.[0]?.content?.[0]?.text, text = given ? JSON.parse(given).text : '你好，我哋開始。';
      const said = script.voice ? script.voice(text, seen) : text, sound = Buffer.alloc(24000);
      ws.send(JSON.stringify({ type: 'response.output_audio_transcript.delta', item_id: 'i1', delta: said }));
      for (let i = 0; i < 2; i++) ws.send(JSON.stringify({ type: 'response.output_audio.delta', item_id: 'i1', delta: sound.toString('base64') }));
      ws.send(JSON.stringify({ type: 'response.output_audio_transcript.done', item_id: 'i1', transcript: said }));
      ws.send(JSON.stringify({ type: 'response.done', response: { status: 'completed', usage: { input_token_details: { text_tokens: 100 }, output_token_details: { audio_tokens: 200, text_tokens: 20 } } } }));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { base: 'http://127.0.0.1:' + server.address().port, seen, close: () => { wss.clients.forEach(c => c.terminate()); server.closeAllConnections(); server.close(); } };
}
export async function start({ script, origin = ORIGIN, ...options } = {}) {
  const openai = await fakeOpenAI(script), store = new MemoryStore();
  const app = createApp({ store, origin, hosts: [/^(127\.0\.0\.1|localhost):\d+$/], openaiKey: 'sk-secret-for-tests', openaiBase: openai.base,
    setupHash: createHash('sha256').update(CODE).digest('hex'), setupUntil: Date.now() + 3.6e6, ...options });
  await new Promise(r => app.listen(options.port || 0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + app.address().port;
  return { app, store, openai, base, open: () => Browser.open(base), close: () => { app.closeAllConnections(); app.close(); openai.close(); } };
}
