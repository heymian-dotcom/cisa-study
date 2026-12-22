// What each call costs, from the usage OpenAI reports and the public price list
// (US dollars per million tokens, read on 2026-12-22). An estimate, kept so that
// a fault or a stolen device cannot run up a bill without end.
import { Fail } from './fail.mjs';

const TEXT = { // input, cached input, output
  'gpt-6.3-astra': [8, 0.4, 40], 'gpt-6.2-sol': [2, 0.1, 10], 'gpt-6.1-terra': [1, 0.05, 5], 'gpt-6-luna': [0.1, 0.01, 0.5],
};
const VOICE = { // text in, cached, out, audio in, cached, out
  'gpt-realtime-2.1': [4, 0.4, 24, 32, 0.4, 64], 'gpt-realtime-2.1-mini': [0.6, 0.06, 2.4, 10, 0.3, 20],
};
const LONG = 272_000;
export const SEARCH = 0.01, LISTEN_MINUTE = 0.0045;
const M = 1e6;

// OpenAI sends null, not nothing, when a call failed before it did any work.
export function textCost(model, usage) {
  const u = usage || {}, detail = u.input_tokens_details || {}, [i, c, o] = TEXT[model] || TEXT['gpt-6.3-astra'];
  const all = u.input_tokens || 0, cached = detail.cached_tokens || 0, written = detail.cache_write_tokens || 0, long = all > LONG;
  return ((Math.max(0, all - cached - written) * i + cached * c + written * i * 1.25) * (long ? 2 : 1) + (u.output_tokens || 0) * o * (long ? 1.5 : 1)) / M;
}
/** For an answer that was stopped: OpenAI has read the input and thought about it. */
export const guess = (model, sent, got, seconds = 0) => textCost(model, { input_tokens: Math.ceil(sent * 0.7), output_tokens: got + 1500 + Math.round(seconds * 60) });
/** Sound that was received without a final bill: 48 bytes a millisecond, a token for every 50. */
export const soundCost = (model, bytes, words) => voiceCost(model, { input_token_details: { text_tokens: 400 + words }, output_token_details: { audio_tokens: Math.ceil(bytes / 2400) + 40, text_tokens: words } });
export function voiceCost(model, usage) {
  const u = usage || {}, [ti, tc, to, ai, ac, ao] = VOICE[model] || VOICE['gpt-realtime-2.1'];
  const inp = u.input_token_details || {}, out = u.output_token_details || {}, hit = inp.cached_tokens_details || {};
  const ct = hit.text_tokens || 0, ca = hit.audio_tokens || 0;
  return (((inp.text_tokens || 0) - ct) * ti + ct * tc + ((inp.audio_tokens || 0) - ca) * ai + ca * ac +
    (out.text_tokens || 0) * to + (out.audio_tokens || 0) * ao) / M;
}

export class Spend {
  #extra = 0;
  constructor({ store, day = 50, month = 500, now = Date.now }) { Object.assign(this, { store, day, month, now }); }
  // Days follow Hong Kong time, the same in every season.
  today() { return new Date(this.now() + 8 * 3_600_000).toISOString().slice(0, 10); }
  async totals() {
    const d = this.today(), doc = (await this.store.get('spend', d.slice(0, 7))) || {};
    return { today: doc.days?.[d] || 0, month: doc.total || 0, dayLimit: this.day, monthLimit: this.month, kinds: doc.kinds || {} };
  }
  async open() {
    const t = await this.totals();
    // Whatever could not be saved still counts while this server runs.
    if (t.today + this.#extra >= this.day) throw new Fail(402, 'day_limit');
    if (t.month + this.#extra >= this.month) throw new Fail(402, 'month_limit');
  }
  async add(kind, usd) {
    if (!(usd > 0)) return;
    const d = this.today(), id = d.slice(0, 7);
    try {
      await this.store.tx(async tx => {
        const doc = (await tx.get('spend', id)) || { total: 0, days: {}, kinds: {} };
        doc.total += usd;
        doc.days[d] = (doc.days[d] || 0) + usd;
        doc.kinds[kind] = (doc.kinds[kind] || 0) + usd;
        tx.set('spend', id, doc);
      });
    } catch (e) { this.#extra += usd; console.error('spend not saved', e.code || e.name); }
  }
}
