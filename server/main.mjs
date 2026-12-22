import { createHash } from 'node:crypto';
import { createApp } from './app.mjs';
import { firestore } from './store.mjs';

const { env } = process;
const need = name => { if (!env[name]) { console.error('Missing setting', name); process.exit(1); } return env[name]; };
const store = await firestore({ project: need('PROJECT'), database: need('DATABASE') });
const server = createApp({
  store, origin: need('APP_ORIGIN'), hosts: [need('HOST')],
  openaiKey: need('OPENAI_API_KEY').trim(), setupHash: env.SETUP_HASH || '', setupUntil: Number(env.SETUP_UNTIL) || 0,
  // Tells OpenAI that all requests come from one person, without saying who.
  who: createHash('sha256').update('cisa-ai|' + env.PROJECT).digest('hex').slice(0, 32),
  day: Number(env.DAY_USD) || 50, month: Number(env.MONTH_USD) || 500,
});
server.listen(Number(env.PORT) || 8080, () => console.log('ready'));
process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 8000).unref(); });
// One broken call must not end the others.
process.on('unhandledRejection', e => console.error('unhandled', e?.name, e?.code || ''));
