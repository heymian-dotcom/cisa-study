import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import net from 'node:net';
import WebSocket from 'ws';
import { Browser, CODE, GOOD, ORIGIN, Passkey, start } from './kit.mjs';

const ready = async options => {
  const s = await start(options), phone = await s.open(), key = new Passkey(), r = await phone.setup(key);
  assert.equal(r.status, 200);
  return { ...s, phone, key };
};

test('nobody gets in before setup, and setup needs the installer code', async () => {
  const s = await start();
  try {
    const b = await s.open(), key = new Passkey();
    assert.equal((await b.login(key)).status, 401);
    assert.deepEqual((await b.setup(key, { code: 'WRONGWRONGWRONGWRONGWRON' })).body, { error: 'code' });
    for (const [password, why] of [['short', 'short'], ['aaaaaaaaaaaaaaaa', 'simple'], ['Password12345', 'common']])
      assert.equal((await b.setup(key, { password })).body.error, 'password_' + why);
    assert.equal((await b.setup(key, { code: 'abcd-efgh jklm-npqr stuv-wxyz' })).status, 200);
    const other = await s.open();
    assert.deepEqual((await other.setup(new Passkey())).body, { error: 'code' }, 'a code works once');
  } finally { s.close(); }
  const late = await start({ setupUntil: Date.now() - 1 });
  try { assert.equal((await (await late.open()).setup(new Passkey())).body.error, 'code'); } finally { late.close(); }
});

test('both the passkey and the password are needed, and the answer never tells which failed', async () => {
  const s = await ready();
  try {
    const pc = await s.open();
    const wrongPassword = await pc.login(s.key, 'some other password 1'), wrongKey = await pc.login(new Passkey());
    assert.deepEqual([wrongPassword.status, wrongPassword.body], [wrongKey.status, wrongKey.body]);
    assert.deepEqual(wrongKey.body, { error: 'login' });
    assert.equal((await pc.login(s.key, GOOD, { flags: 0x01 })).status, 401, 'Face ID or a PIN is required');
    assert.equal((await pc.login(s.key, GOOD, { origin: 'https://evil.example' })).status, 401);
    assert.equal((await pc.login(s.key, GOOD, { rp: 'github.io' })).status, 401);
    const imposter = new Passkey(); imposter.id = s.key.id;
    assert.equal((await pc.login(imposter)).status, 401, 'the id alone is not enough');
    assert.equal((await pc.login(s.key)).status, 200);
    assert.equal((await pc.call('GET', '/v1/me')).body.sessions.length, 2);
  } finally { s.close(); }
});

test('wrong passwords lock only after a valid passkey, so strangers cannot lock the owner out', async () => {
  const s = await ready();
  try {
    s.app.auth.tries.n = s.app.auth.begins.n = 1000;
    const b = await s.open();
    for (let i = 0; i < 12; i++) assert.equal((await b.login(new Passkey(), 'guess number ' + i)).body.error, 'login');
    assert.equal((await b.login(s.key)).status, 200);
    for (let i = 0; i < 6; i++) await b.login(s.key, 'wrong password ' + i);
    assert.equal((await b.login(s.key)).body.error, 'locked');
  } finally { s.close(); }
});

test('a sign-in cannot be replayed or passed on by a look-alike server', async () => {
  const s = await ready();
  try {
    const pc = await s.open(), body = await pc.loginBody(s.key);
    assert.equal((await pc.raw('POST', '/v1/auth/login', body)).status, 200);
    assert.equal((await pc.raw('POST', '/v1/auth/login', body)).body.error, 'expired');
    // The same ticket in a list is not another ticket.
    const listed = JSON.stringify({ ...JSON.parse(await pc.loginBody(s.key)), nonce: [JSON.parse(body).nonce] });
    assert.equal((await pc.raw('POST', '/v1/auth/login', listed)).body.error, 'expired');
    // The learner signs for the server they believe they talk to.
    const thief = await s.open(), stolen = await thief.begin('login');
    const passed = s.key.get(thief.chal('login', stolen, 'cisa-ai-evil.example'));
    assert.equal((await thief.raw('POST', '/v1/auth/login', JSON.stringify({ nonce: stolen, key: thief.jwk, password: GOOD, credential: passed }))).body.error, 'login');
    // A challenge made for one browser does not open another.
    const n2 = await thief.begin('login');
    assert.equal((await thief.raw('POST', '/v1/auth/login', JSON.stringify({ nonce: n2, key: thief.jwk, password: GOOD, credential: s.key.get(pc.chal('login', n2)) }))).body.error, 'login');
    // A ticket belongs to the key it was made for, and to its purpose.
    const n3 = await pc.begin('login');
    assert.equal((await thief.raw('POST', '/v1/auth/login', JSON.stringify({ nonce: n3, key: thief.jwk, password: GOOD, credential: s.key.get(thief.chal('login', n3)) }))).body.error, 'expired');
    assert.equal((await pc.raw('POST', '/v1/auth/setup', JSON.stringify({ nonce: n3, key: pc.jwk, code: CODE, password: GOOD, credential: {} }))).body.error, 'expired');
  } finally { s.close(); }
});

test('every AI route refuses a request that is unsigned, altered, repeated, stale or from another site', async () => {
  const s = await ready();
  try {
    const { phone } = s, stranger = await s.open(), body = JSON.stringify({ id: 'job-12345678', kind: 'ask', lang: 'yue', messages: [{ role: 'user', text: 'hi' }] });
    const routes = [['GET', '/v1/me'], ['POST', '/v1/tutor'], ['POST', '/v1/make'], ['POST', '/v1/transcribe'], ['POST', '/v1/listen'], ['POST', '/v1/check'], ['GET', '/v1/vault'], ['PUT', '/v1/vault/a'], ['GET', '/v1/job/job-12345678'],
      ['DELETE', '/v1/vault/a'], ['POST', '/v1/auth/add'], ['POST', '/v1/auth/drop'], ['POST', '/v1/auth/password'], ['POST', '/v1/auth/logout'], ['POST', '/v1/auth/stepup']];
    s.app.auth.strangers.n = 1000;
    for (const [m, p] of routes) {
      assert.equal((await stranger.raw(m, p, m === 'GET' ? undefined : body)).body.error, 'signin', 'unsigned ' + p);
      assert.equal((await stranger.call(m, p, m === 'GET' ? undefined : {})).body.error, 'signin', 'unknown browser ' + p);
    }
    assert.equal(s.openai.seen.length, 0, 'OpenAI was never called');
    const proof = await phone.proof('POST', '/v1/tutor', body), send = (b, p, h) => phone.raw('POST', p || '/v1/tutor', b, { 'x-cisa-proof': proof, ...h });
    assert.equal((await send(body.replace('hi', 'ho'))).body.error, 'signin', 'altered body');
    assert.equal((await send(body, '/v1/make')).body.error, 'signin', 'other route');
    assert.equal((await send(body, null, { origin: 'https://evil.example' })).body.error, 'bad_origin');
    assert.equal((await send(body)).status, 200);
    assert.equal((await send(body)).body.error, 'repeat', 'repeated');
    assert.equal((await phone.call('GET', '/v1/me')).status, 200, 'a repeat signs nobody out');
    const old = await phone.proof('GET', '/v1/me', '', { ts: Date.now() - 200_000 }), r = await phone.raw('GET', '/v1/me', undefined, { 'x-cisa-proof': old });
    assert.equal(r.body.error, 'clock');
    assert.ok(Math.abs(r.body.now - Date.now()) < 5000);
  } finally { s.close(); }
});

test('only the study site may call, and answers carry no secret', async () => {
  const s = await ready();
  try {
    const none = await fetch(s.base + '/v1/me');
    assert.equal(none.status, 403);
    assert.equal(none.headers.get('access-control-allow-origin'), null);
    const pre = await fetch(s.base + '/v1/me', { method: 'OPTIONS', headers: { origin: ORIGIN } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), ORIGIN);
    const me = await s.phone.call('GET', '/v1/me'), all = JSON.stringify(me.body);
    for (const secret of ['sk-secret', 'hash', 'salt', s.key.pair.publicKey.export({ format: 'jwk' }).x]) assert.ok(!all.includes(secret), secret);
    const saved = JSON.stringify([await s.store.get('owner', 'main'), await s.store.list('sessions')]);
    assert.ok(!saved.includes(GOOD));
    assert.equal((await (await fetch(s.base + '/v1/up')).json()).owner, true);
  } finally { s.close(); }
});

test('changing the lock asks for both again, and ends other sessions', async () => {
  const s = await ready();
  try {
    const { phone, key } = s, pc = await s.open(), second = new Passkey();
    await pc.login(key);
    assert.equal((await phone.call('POST', '/v1/auth/password', { password: 'a new good password 7' })).body.error, 'confirm');
    assert.equal((await phone.stepup(key, 'not the password 123')).body.error, 'login');
    assert.equal((await phone.stepup(key)).status, 200);
    const nonce = await phone.begin('add');
    assert.equal((await phone.call('POST', '/v1/auth/add', { nonce, key: phone.jwk, name: 'Windows Hello', credential: second.create(phone.chal('add', nonce)) })).status, 204);
    assert.equal((await phone.call('GET', '/v1/me')).body.passkeys.length, 2);
    assert.equal((await phone.call('POST', '/v1/auth/password', { password: 'a new good password 7' })).status, 204);
    assert.equal((await phone.call('GET', '/v1/me')).status, 200, 'this device stays');
    assert.equal((await pc.call('GET', '/v1/me')).body.error, 'signin', 'the other is out');
    assert.equal((await pc.login(second)).status, 401, 'old password');
    assert.equal((await pc.login(second, 'a new good password 7')).status, 200);
    await phone.stepup(key, 'a new good password 7');
    assert.equal((await phone.call('POST', '/v1/auth/drop', { id: key.id.toString('base64url') })).status, 204);
    assert.equal((await pc.call('GET', '/v1/me')).body.error, 'signin', 'every other device is signed out');
    await phone.stepup(second, 'a new good password 7'); await pc.login(second, 'a new good password 7');
    assert.equal((await phone.call('POST', '/v1/auth/drop', { id: second.id.toString('base64url') })).body.error, 'last_passkey');
    await pc.call('POST', '/v1/auth/logout', { all: true });
    assert.equal((await phone.call('GET', '/v1/me')).body.error, 'signin');
    assert.equal((await pc.call('GET', '/v1/me')).body.error, 'signin');
  } finally { s.close(); }
});

test('a session ends after seven days, and a new installer code replaces the owner', async () => {
  let t = Date.now();
  const s = await ready({ now: () => t });
  try {
    t += 6.9 * 864e5; s.phone.shift = 6.9 * 864e5;
    assert.equal((await s.phone.call('GET', '/v1/me')).status, 200);
    t += 0.2 * 864e5; s.phone.shift = 7.1 * 864e5;
    assert.equal((await s.phone.call('GET', '/v1/me')).body.error, 'signin');
    await s.phone.login(s.key);
    const fresh = 'ZZZZYYYYXXXXWWWWVVVVUUUU';
    s.app.auth.setupHash = createHash('sha256').update(fresh).digest('hex'); s.app.auth.setupUntil = t + 1000;
    const b = await s.open(), key = new Passkey();
    assert.equal((await b.setup(key, { code: CODE })).body.error, 'code');
    assert.equal((await b.setup(key, { code: fresh, password: 'brand new password 3' })).status, 200);
    assert.equal((await s.phone.call('GET', '/v1/me')).body.error, 'signin', 'old sessions end');
    assert.equal((await s.phone.login(s.key)).body.error, 'login', 'old passkey ends');
  } finally { s.close(); }
});

test('a voice call needs the same proof', async () => {
  const s = await ready();
  const talk = (first, origin = ORIGIN) => new Promise(ok => {
    const ws = new WebSocket(s.base.replace('http', 'ws') + '/v1/voice', { origin }), got = [];
    ws.on('open', async () => ws.send(await first()));
    ws.on('message', (d, bin) => { got.push(bin ? { sound: d.length } : JSON.parse(d)); if (got.some(x => x.sound)) ws.send(JSON.stringify({ type: 'end' })); });
    ws.on('close', () => ok(got)); ws.on('error', () => ok('refused'));
  });
  try {
    const payload = JSON.stringify({ mode: 'drill', lang: 'yue', voice: 'marin', context: { points: ['RTO'] } });
    assert.equal(await talk(async () => '{}', 'https://evil.example'), 'refused');
    assert.deepEqual(await talk(async () => JSON.stringify({ start: payload, proof: '' })), [{ type: 'error', error: 'signin' }]);
    const proof = await s.phone.proof('WS', '/v1/voice', payload);
    assert.deepEqual(await talk(async () => JSON.stringify({ start: payload.replace('drill', 'free'), proof })), [{ type: 'error', error: 'signin' }]);
    const got = await talk(async () => JSON.stringify({ start: payload, proof: await s.phone.proof('WS', '/v1/voice', payload) }));
    assert.equal(got[0].type, 'ready');
    assert.ok(got.some(x => x.type === 'tutor') && got.some(x => x.sound));
    assert.ok((await s.phone.call('GET', '/v1/me')).body.spend.today > 0);
  } finally { s.close(); }
});

// ---------- Attacks found in review. Each one worked before it was fixed. ----------
test('a wrong or used code is refused before the phone makes a passkey that would replace the good one', async () => {
  const s = await ready();
  try {
    const b = await s.open();
    for (const code of [CODE, 'WRONGWRONGWRONGWRONGWRON', undefined]) {
      const r = await b.raw('POST', '/v1/auth/begin', JSON.stringify({ key: b.jwk, purpose: 'setup', code }));
      assert.deepEqual(r.body, { error: 'code' });
    }
  } finally { s.close(); }
});
test('guesses sent all at once are still counted', async () => {
  const s = await ready();
  try {
    s.app.auth.tries.n = s.app.auth.begins.n = 1000;
    const bodies = [], b = await s.open();
    for (let i = 0; i < 20; i++) bodies.push(await b.loginBody(s.key, i < 19 ? 'wrong password ' + i : GOOD));
    const got = (await Promise.all(bodies.map(x => b.raw('POST', '/v1/auth/login', x)))).map(r => r.body.error || 'in');
    assert.equal(got.filter(x => x === 'login').length, 6);
    assert.equal(got.filter(x => x === 'locked').length, 14);
  } finally { s.close(); }
});
test('one signed request works once, even when copies arrive together', async () => {
  const s = await ready();
  try {
    const body = JSON.stringify({ type: 'chat', title: 'x', data: 1 }), proof = await s.phone.proof('PUT', '/v1/vault/abc', body);
    const got = await Promise.all(Array.from({ length: 12 }, () => s.phone.raw('PUT', '/v1/vault/abc', body, { 'x-cisa-proof': proof })));
    assert.equal(got.filter(r => r.status === 204).length, 1);
  } finally { s.close(); }
});
test('a request held open does not survive a change of the lock', async () => {
  const s = await ready();
  try {
    const pc = await s.open();
    await pc.login(s.key); await pc.stepup(s.key);
    const body = JSON.stringify({ password: 'password of the thief 1' }), proof = await pc.proof('POST', '/v1/auth/password', body), { hostname, port } = new URL(s.base);
    const answer = new Promise(ok => {
      const c = net.connect(port, hostname); let got = '';
      c.on('data', d => { got += d; }); c.on('close', () => ok(got));
      c.write(`POST /v1/auth/password HTTP/1.1\r\nHost: ${new URL(s.base).host}\r\nOrigin: ${ORIGIN}\r\nX-Cisa-Proof: ${proof}\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n${body.slice(0, 5)}`);
      setTimeout(() => c.write(body.slice(5)), 700);
    });
    await new Promise(r => setTimeout(r, 200));
    await s.phone.stepup(s.key);
    assert.equal((await s.phone.call('POST', '/v1/auth/password', { password: 'chosen by the owner 2' })).status, 204);
    assert.match(await answer, /401[\s\S]*signin/);
    assert.equal((await s.phone.call('GET', '/v1/me')).status, 200, 'the owner stays in');
  } finally { s.close(); }
});
test('deleting a passkey signs out every other device, however it signed in', async () => {
  const s = await ready();
  try {
    const { phone, key } = s, second = new Passkey(), pc = await s.open();
    await phone.stepup(key);
    const nonce = await phone.begin('add');
    await phone.call('POST', '/v1/auth/add', { nonce, key: phone.jwk, name: 'PC', credential: second.create(phone.chal('add', nonce)) });
    // The computer came in with the phone's passkey, as the app suggests for the first time.
    assert.equal((await pc.login(key)).status, 200);
    await phone.stepup(key);
    assert.equal((await phone.call('POST', '/v1/auth/drop', { id: second.id.toString('base64url') })).status, 204);
    assert.equal((await pc.call('GET', '/v1/me')).body.error, 'signin');
    assert.equal((await phone.call('GET', '/v1/me')).status, 200);
  } finally { s.close(); }
});
test('strangers cannot use up the owner\'s chances, and bad proofs stop costing database reads', async () => {
  const s = await ready();
  try {
    const from = (b, ip, path, body) => b.raw('POST', path, body, { 'x-forwarded-for': ip });
    const b = await s.open(), begin = JSON.stringify({ key: b.jwk, purpose: 'login' });
    for (let i = 0; i < 200; i++) await from(b, '203.0.113.' + (i % 20), '/v1/auth/begin', begin);
    const one = []; for (let i = 0; i < 40; i++) one.push((await from(b, '2001:db8:1:2::' + i.toString(16), '/v1/auth/begin', begin)).status);
    assert.equal(one.filter(x => x === 429).length, 10, 'one IPv6 home counts as one address');
    assert.equal((await from(b, '198.51.100.7', '/v1/auth/begin', begin)).status, 200, 'the owner is not affected');
    let reads = 0; const get = s.store.get.bind(s.store); s.store.get = (...a) => { reads++; return get(...a); };
    for (let i = 0; i < 100; i++) await b.raw('POST', '/v1/make', '{}', { 'x-cisa-proof': await b.proof('POST', '/v1/make', '{}'), 'x-forwarded-for': '203.0.113.99' });
    assert.ok(reads <= 60, reads + ' reads');
  } finally { s.close(); }
});
const dial = (s, origin = ORIGIN) => new Promise((ok, no) => { const ws = new WebSocket(s.base.replace('http', 'ws') + '/v1/voice', { origin }); ws.on('open', () => ok(ws)); ws.on('error', no); });
const first = async (b, x = {}) => { const start = JSON.stringify({ mode: 'free', lang: 'yue', voice: 'marin', ...x }); return JSON.stringify({ start, proof: await b.proof('WS', '/v1/voice', start) }); };
const soon = async f => { for (let i = 0; i < 60; i++) { if (f()) return true; await new Promise(r => setTimeout(r, 25)); } return false; };
test('calls dropped while they connect give their place back and never reach OpenAI', async () => {
  const s = await ready(), get = s.store.get.bind(s.store);
  try {
    s.store.get = async (...a) => { await new Promise(r => setTimeout(r, 40)); return get(...a); };
    for (let i = 0; i < 3; i++) { const ws = await dial(s); ws.send(await first(s.phone)); setTimeout(() => ws.terminate(), 20); await new Promise(r => ws.on('close', r)); }
    await new Promise(r => setTimeout(r, 400));
    assert.equal(s.openai.seen.filter(x => x.ws).length, 0);
    const ws = await dial(s), got = []; ws.on('message', (d, bin) => bin || got.push(JSON.parse(d)));
    ws.send(await first(s.phone));
    assert.ok(await soon(() => got.some(x => x.type === 'ready')));
    ws.terminate();
  } finally { s.close(); }
});
test('ten calls opened together become two', async () => {
  const s = await ready();
  try {
    const all = await Promise.all([1, 2, 3].map(() => dial(s))), got = [];
    all.forEach(ws => ws.on('message', (d, bin) => bin || got.push(JSON.parse(d))));
    await assert.rejects(dial(s), 'a fourth unsigned socket from one address');
    await Promise.all(all.map(async ws => ws.send(await first(s.phone))));
    assert.ok(await soon(() => got.some(x => x.error === 'voice_busy')));
    assert.equal(got.filter(x => x.type === 'ready').length, 2);
  } finally { s.close(); }
});
test('signing out ends a running call', { timeout: 20_000 }, async () => {
  const s = await ready();
  try {
    const ws = await dial(s), got = []; ws.on('message', (d, bin) => bin || got.push(JSON.parse(d)));
    ws.send(await first(s.phone)); await soon(() => got.some(x => x.type === 'ready'));
    await s.phone.call('POST', '/v1/auth/logout', { all: true });
    await new Promise(r => ws.on('close', r));
    assert.equal(got.at(-1).error, 'signin');
    assert.ok(await soon(() => !s.openai.seen.sockets.size), 'and the line to OpenAI');
  } finally { s.close(); }
});
test('unfinished sign-ins and silent sockets do not keep the owner out', { timeout: 20_000 }, async () => {
  const s = await ready(), { hostname, port } = new URL(s.base), host = new URL(s.base).host, lines = [];
  try {
    for (let i = 0; i < 12; i++) {
      const c = net.connect(port, hostname); c.on('error', () => {}); lines.push(new Promise(ok => { let got = ''; c.on('data', d => { got += d; }); c.on('close', () => ok(got)); }));
      c.write(`POST /v1/auth/begin HTTP/1.1\r\nHost: ${host}\r\nOrigin: ${ORIGIN}\r\nX-Forwarded-For: 203.0.113.5\r\nContent-Length: 300\r\nConnection: close\r\n\r\n{`);
    }
    const strangers = [];
    for (let i = 0; i < 70; i++) { const ws = new WebSocket(s.base.replace('http', 'ws') + '/v1/voice', { origin: ORIGIN, headers: { 'x-forwarded-for': '198.51.100.' + i } }); ws.on('error', () => {}); strangers.push(ws); }
    await new Promise(r => setTimeout(r, 300));
    const ws = await dial(s), got = []; ws.on('message', (d, bin) => bin || got.push(JSON.parse(d))); ws.send(await first(s.phone));
    assert.ok(await soon(() => got.some(x => x.type === 'ready')), 'the owner still gets a call');
    ws.terminate(); strangers.forEach(x => x.terminate());
    assert.equal((await (await s.open()).login(s.key)).status, 200);
    const ends = await Promise.all(lines);
    assert.ok(ends.filter(x => x.includes('429')).length >= 6, 'only a few may wait');
  } finally { s.close(); }
});
test('signing out one device leaves the work of the other alone', async () => {
  let go; const wait = new Promise(r => { go = r; });
  const s = await ready({ script: { coach: async () => { await wait; return { verdict: 'v', causes: [], week: [], caution: 'c' }; } } });
  try {
    const pc = await s.open(); await pc.login(s.key);
    const work = s.phone.job('/v1/make', { kind: 'coach', lang: 'yue', context: { a: 1 } });
    await new Promise(r => setTimeout(r, 100));
    await pc.call('POST', '/v1/auth/logout', {});
    go();
    assert.equal((await work).end.type, 'done');
  } finally { s.close(); }
});
