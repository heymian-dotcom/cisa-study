import { createApp } from './app.mjs';
import { firestore } from './store.mjs';

const { env } = process;
const need = name => { if (!env[name]) { console.error('Missing setting', name); process.exit(1); } return env[name]; };
const store = await firestore({ project: need('PROJECT'), database: need('DATABASE') });
const server = createApp({
  store, origin: need('APP_ORIGIN'), hosts: [new RegExp('^' + need('SERVICE').replace(/[^a-z0-9-]/g, '') + '-[a-z0-9.-]+\\.run\\.app$')],
  openaiKey: need('OPENAI_API_KEY').trim(), setupHash: env.SETUP_HASH || '', setupUntil: Number(env.SETUP_UNTIL) || 0,
  day: Number(env.DAY_USD) || 50, month: Number(env.MONTH_USD) || 500,
});
server.listen(Number(env.PORT) || 8080, () => console.log('ready'));
process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 8000).unref(); });
