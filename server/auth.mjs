// The lock. This service has exactly one owner and no sign-up.
//
// Signing in takes a passkey and the password together, in one request:
//   1. The passkey is checked first. A stranger has none, so a stranger never
//      reaches the password check and cannot guess, slow down or lock anything.
//   2. The password is checked second and slowly (scrypt).
// The answer never says which of the two was wrong.
//
// A session belongs to one browser. The browser makes a signing key that cannot
// be exported and signs every request with it, so there is no token to steal.
// The passkey signs a challenge that contains that key and the name of this
// server, so a look-alike server cannot pass a sign-in on to the real one.
//
// What this cannot stop: every page under the same address (here all projects
// of one GitHub account) shares the browser's storage and could use the session
// while it lasts.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual, webcrypto } from 'node:crypto';
import { promisify } from 'node:util';
import { verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server';
import { Fail } from './fail.mjs';

const slow = promisify(scrypt);
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const MINUTE = 60_000, DAY = 86_400_000;
export const SESSION = 7 * DAY;
const SUDO = 5 * MINUTE, PENDING = 5 * MINUTE, SKEW = 90_000;
const PURPOSES = ['setup', 'login', 'stepup', 'add'];
const MAX_WRONG = 6, LOCK = 15 * MINUTE;

const b64 = x => Buffer.from(x).toString('base64url');
export const sha = x => createHash('sha256').update(x).digest();
const same = (a, b) => a.length === b.length && timingSafeEqual(a, b);
const text = (x, max) => (typeof x === 'string' ? x : '').normalize('NFKC').replace(/[\p{C}<>]/gu, '').trim().slice(0, max);

export function thumbprint(key) {
  const ok = v => typeof v === 'string' && /^[\w-]{43}$/.test(v);
  if (key?.kty !== 'EC' || key.crv !== 'P-256' || !ok(key.x) || !ok(key.y)) throw new Fail(400, 'bad_key');
  return b64(sha(JSON.stringify({ crv: 'P-256', kty: 'EC', x: key.x, y: key.y })));
}
export const challenge = (purpose, host, thumb, nonce) => b64(sha(['cisa-ai/1', purpose, host, thumb, nonce].join('|')));
export const proofText = (method, path, host, ts, nonce, bodyHash) => [method, path, host, ts, nonce, bodyHash].join('\n');

export function passwordProblem(password) {
  if (typeof password !== 'string' || [...password].length < 12) return 'short';
  if (password.length > 200) return 'long';
  if (new Set(password.toLowerCase()).size < 6) return 'simple';
  // A common word is fine inside a longer sentence, not as most of the password.
  const rest = password.toLowerCase().replace(/password|passw0rd|isaca|cisa|0?1234\d*|qwerty(uiop)?|asdfgh|abcdef|iloveyou|admin|20\d\d/g, '');
  if (/^(.{1,6})\1+$/.test(password) || new Set(rest).size < 5) return 'common';
  return '';
}
async function hashPassword(password, salt = randomBytes(16)) {
  const key = await slow(password.normalize('NFKC'), salt, 32, COST);
  return { salt: b64(salt), hash: b64(key) };
}
async function passwordMatches(password, saved) {
  if (typeof password !== 'string' || password.length > 400) return false;
  const { hash } = await hashPassword(password, Buffer.from(saved.salt, 'base64url'));
  return same(Buffer.from(hash, 'base64url'), Buffer.from(saved.hash, 'base64url'));
}

/** One name per home connection: a household has a whole IPv6 /64 to itself. */
export function address(ip) {
  const v4 = /(?:^|:)(\d+\.\d+\.\d+\.\d+)$/.exec(ip)?.[1];
  if (v4 || !ip.includes(':')) return v4 || ip;
  const [head, tail] = ip.split('%')[0].split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const all = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return all.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':');
}

/** At most `n` events per `ms` for each name. */
export class Limit {
  constructor(n, ms, now) { Object.assign(this, { n, ms, now, seen: new Map() }); }
  #recent(name) { const t = this.now(); return (this.seen.get(name) || []).filter(x => t - x < this.ms); }
  check(name) { if (this.#recent(name).length >= this.n) throw new Fail(429, 'slow_down'); }
  add(name) {
    const list = [...this.#recent(name), this.now()];
    this.seen.delete(name);
    this.seen.set(name, list.slice(-this.n));
    if (this.seen.size > 20_000) this.seen.delete(this.seen.keys().next().value);
  }
  hit(name) { this.check(name); this.add(name); }
}

export class Auth {
  #used = new Map();
  #wrong = [];
  #busy = Promise.resolve();

  /** `secret` signs the sign-in tickets. It only has to stay the same for a few minutes. */
  constructor({ store, origin, setupHash = '', setupUntil = 0, secret = randomBytes(32), now = Date.now }) {
    Object.assign(this, { store, origin, rpID: new URL(origin).hostname, setupHash, setupUntil, secret, now });
    // Every limit is per address. A shared one would let a stranger use it up.
    this.begins = new Limit(30, MINUTE, now);
    this.tries = new Limit(10, MINUTE, now);
    this.setups = new Limit(20, 10 * MINUTE, now);
    this.strangers = new Limit(60, MINUTE, now);
  }
  owner() { return this.store.get('owner', 'main'); }

  /** Password work is heavy, so it runs one at a time. */
  #queue(work) {
    const next = this.#busy.then(work, work);
    this.#busy = next.catch(() => {});
    return next;
  }

  // A ticket carries its own proof, so a stranger cannot fill any memory with them.
  #seal(purpose, thumb, t, salt) { return createHmac('sha256', this.secret).update(['ticket', purpose, thumb, t, salt].join('|')).digest('base64url'); }
  async begin({ key, purpose, code }, host, ip) {
    if (!PURPOSES.includes(purpose)) throw new Fail(400, 'bad_request');
    const thumb = thumbprint(key), t = this.now(), salt = b64(randomBytes(12));
    this.begins.hit(address(ip));
    const owner = await this.owner();
    // Checked before the phone makes a passkey: a new one would replace a working one.
    if (purpose === 'setup') { this.setups.hit(address(ip)); this.#code(code, owner); }
    return { nonce: [t, salt, this.#seal(purpose, thumb, t, salt)].join('~'), now: t, owner: !!owner };
  }
  #take({ nonce, key }, purpose, thumb) {
    if (typeof nonce !== 'string') throw new Fail(400, 'expired');
    const [t, salt, seal, ...rest] = String(nonce).split('~'), mine = thumbprint(key), now = this.now();
    if (rest.length || !/^\d{13}$/.test(t) || !/^[\w-]{16}$/.test(salt) || !/^[\w-]{43}$/.test(seal) || (thumb && thumb !== mine) ||
      !same(Buffer.from(seal), Buffer.from(this.#seal(purpose, mine, t, salt))) || now - t > PENDING || !this.#once(nonce, +t + PENDING)) throw new Fail(400, 'expired');
    return { thumb: mine, purpose, key: { kty: 'EC', crv: 'P-256', x: key.x, y: key.y } };
  }
  /** True the first time only. */
  #once(name, until) {
    const t = this.now();
    if (this.#used.size > 2000) for (const [n, u] of this.#used) if (u < t) this.#used.delete(n);
    if (this.#used.has(name)) return false;
    this.#used.set(name, until);
    return true;
  }
  #code(code, owner) {
    const given = sha(text(code, 200).replace(/[\s-]/g, '').toUpperCase());
    if (!/^[0-9a-f]{64}$/.test(this.setupHash) || !same(given, Buffer.from(this.setupHash, 'hex')) || this.now() > this.setupUntil || owner?.setup === this.setupHash)
      throw new Fail(403, 'code');
  }

  async #newPasskey(p, nonce, host, credential, name) {
    let result;
    try {
      result = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: challenge(p.purpose, host, p.thumb, nonce),
        expectedOrigin: this.origin, expectedRPID: this.rpID, requireUserVerification: true,
      });
    } catch { throw new Fail(400, 'passkey'); }
    if (!result.verified || !result.registrationInfo.userVerified) throw new Fail(400, 'passkey');
    const c = result.registrationInfo.credential;
    return { id: c.id, key: b64(c.publicKey), counter: c.counter, name: text(name, 40) || 'Passkey',
      synced: result.registrationInfo.credentialBackedUp, at: this.now() };
  }
  /** Returns the matching passkey with its new counter, or null. */
  async #checkPasskey(p, nonce, host, credential, owner) {
    const saved = owner.passkeys.find(k => k.id === credential?.id);
    if (!saved) return null;
    try {
      const { verified, authenticationInfo: info } = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge: challenge(p.purpose, host, p.thumb, nonce),
        expectedOrigin: this.origin, expectedRPID: this.rpID, requireUserVerification: true,
        credential: { id: saved.id, publicKey: new Uint8Array(Buffer.from(saved.key, 'base64url')), counter: saved.counter },
      });
      return verified && info.userVerified ? { id: saved.id, counter: info.newCounter } : null;
    } catch { return null; }
  }
  /** Passkey first, password second, one answer for every failure. */
  async #both(p, { nonce, password, credential }, host) {
    const owner = await this.owner();
    if (!owner) throw new Fail(401, 'login');
    const key = await this.#checkPasskey(p, nonce, host, credential, owner);
    if (!key) throw new Fail(401, 'login');
    const t = this.now();
    // Counting and checking happen in one turn of the queue, so guesses sent together do not slip past.
    await this.#queue(async () => {
      const now = this.now();
      this.#wrong = this.#wrong.filter(x => now - x < LOCK);
      if (this.#wrong.length >= MAX_WRONG) throw new Fail(429, 'locked');
      if (!(await passwordMatches(password, owner.password))) { this.#wrong.push(now); throw new Fail(401, 'login'); }
      this.#wrong = [];
    });
    return this.store.tx(async tx => {
      const now = await tx.get('owner', 'main'), saved = now?.passkeys.find(k => k.id === key.id);
      if (!saved || now.epoch !== owner.epoch) throw new Fail(401, 'login');
      saved.counter = key.counter;
      saved.used = t;
      tx.set('owner', 'main', now);
      return now;
    });
  }
  async #start(p, owner, device, passkey) {
    const t = this.now();
    await this.store.set('sessions', p.thumb, { key: p.key, name: text(device, 60) || '未命名裝置', at: t, until: t + SESSION, epoch: owner.epoch, passkey });
    return { thumb: p.thumb, until: t + SESSION };
  }

  async setup(body, host, ip) {
    this.setups.hit(address(ip));
    const p = this.#take(body, 'setup');
    this.#code(body.code, await this.owner());
    const problem = passwordProblem(body.password);
    if (problem) throw new Fail(422, 'password_' + problem);
    const passkey = await this.#newPasskey(p, body.nonce, host, body.credential, body.device);
    const password = await this.#queue(() => hashPassword(body.password));
    const owner = await this.store.tx(async tx => {
      const old = await tx.get('owner', 'main');
      // One code sets up one owner, once. A new code comes only from the installer.
      if (old?.setup === this.setupHash) throw new Fail(403, 'code');
      const next = { setup: this.setupHash, epoch: b64(randomBytes(9)), password, passkeys: [passkey], at: this.now() };
      tx.set('owner', 'main', next);
      return next;
    });
    return this.#start(p, owner, body.device, passkey.id);
  }
  async login(body, host, ip) {
    this.tries.hit(address(ip));
    const p = this.#take(body, 'login');
    return this.#start(p, await this.#both(p, body, host), body.device, body.credential.id);
  }

  /** Whether a session is still good. Used again while a long call is open. */
  async valid(thumb) {
    const s = await this.store.get('sessions', thumb), owner = s && (await this.owner());
    return s && owner && s.epoch === owner.epoch && s.until >= this.now() ? { ...s, owner } : null;
  }
  /** Checks who is asking. The signature is checked by `sealed` once the body is known. */
  async session(proof, { method, path, host }, ip) {
    const from = address(ip), refuse = () => { this.strangers.add(from); throw new Fail(401, 'signin'); };
    // Someone who keeps sending bad proofs no longer costs a database read.
    this.strangers.check(from);
    const [v, thumb, ts, nonce, sig, ...rest] = String(proof || '').split('.');
    if (v !== 'v1' || rest.length || !/^[\w-]{43}$/.test(thumb) || !/^\d{13}$/.test(ts) || !/^[\w-]{16,64}$/.test(nonce) || !/^[\w-]{86}$/.test(sig)) refuse();
    const found = await this.valid(thumb), t = this.now();
    if (!found) refuse();
    if (Math.abs(t - ts) > SKEW) throw new Fail(401, 'clock', { now: t });
    const session = { thumb, ...found };
    session.sealed = async body => {
      const key = await webcrypto.subtle.importKey('jwk', { ...found.key, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const said = Buffer.from(proofText(method, path, host, ts, nonce, sha(body).toString('hex')));
      if (!(await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(sig, 'base64url'), said))) refuse();
      // The body may have taken a while. The lock can have changed meanwhile.
      const still = await this.valid(thumb);
      if (!still) refuse();
      // Browsers send a request again by themselves when a line breaks. It is refused, but nobody is signed out for it.
      if (!this.#once(thumb + nonce, this.now() + 2 * SKEW)) throw new Fail(409, 'repeat');
      Object.assign(session, still);
    };
    return session;
  }

  // Changing the lock asks for the passkey and the password again.
  async stepup(session, body, host) {
    const p = this.#take(body, 'stepup', session.thumb);
    await this.#both(p, body, host);
    await this.store.tx(async tx => {
      const s = await tx.get('sessions', session.thumb);
      if (s) tx.set('sessions', session.thumb, { ...s, sudo: this.now() + SUDO });
    });
    return { sudo: this.now() + SUDO };
  }
  #sudo(session) { if (!(session.sudo > this.now())) throw new Fail(403, 'confirm'); }
  #change(session, edit) {
    return this.store.tx(async tx => {
      const owner = await tx.get('owner', 'main');
      if (owner?.epoch !== session.epoch) throw new Fail(401, 'signin');
      const result = edit(owner);
      tx.set('owner', 'main', owner);
      return result;
    });
  }
  async addPasskey(session, body, host) {
    this.#sudo(session);
    const p = this.#take(body, 'add', session.thumb);
    const key = await this.#newPasskey(p, body.nonce, host, body.credential, body.name);
    await this.#change(session, owner => {
      if (owner.passkeys.length >= 8) throw new Fail(409, 'too_many');
      owner.passkeys = [...owner.passkeys.filter(k => k.id !== key.id), key];
    });
  }
  async dropPasskey(session, { id }) {
    this.#sudo(session);
    // Every other device is signed out. A lost computer may have signed in with the phone's passkey.
    await this.#newEpoch(session, owner => {
      if (owner.passkeys.length < 2) throw new Fail(409, 'last_passkey');
      owner.passkeys = owner.passkeys.filter(k => k.id !== id);
    });
  }
  async setPassword(session, { password }) {
    this.#sudo(session);
    const problem = passwordProblem(password);
    if (problem) throw new Fail(422, 'password_' + problem);
    const saved = await this.#queue(() => hashPassword(password));
    await this.#newEpoch(session, owner => { owner.password = saved; });
  }
  /** Ends every session. The one that asked may stay. */
  async #newEpoch(session, edit = () => {}, stay = true) {
    const epoch = await this.#change(session, owner => { edit(owner); return (owner.epoch = b64(randomBytes(9))); });
    for (const { id } of await this.store.list('sessions', ['until'])) if (!stay || id !== session.thumb) await this.store.del('sessions', id);
    if (stay) {
      const { sealed, owner, thumb, sudo, ...doc } = session;
      await this.store.set('sessions', thumb, { ...doc, epoch });
    }
  }
  async logout(session, { all }) {
    if (all) await this.#newEpoch(session, undefined, false);
    else await this.store.del('sessions', session.thumb);
  }
  async overview(session) {
    const t = this.now(), all = await this.store.list('sessions', ['name', 'at', 'until', 'epoch']);
    for (const s of all) if (s.until < t || s.epoch !== session.owner.epoch) await this.store.del('sessions', s.id);
    return {
      until: session.until,
      passkeys: session.owner.passkeys.map(({ id, name, at, used, synced }) => ({ id, name, at, used, synced })),
      sessions: all.filter(s => s.until >= t && s.epoch === session.owner.epoch).map(s => ({ name: s.name, at: s.at, here: s.id === session.thumb })),
    };
  }
}
