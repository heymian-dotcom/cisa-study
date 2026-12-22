// The installer against stand-ins for gcloud, docker and curl.
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const setup = path.resolve(import.meta.dirname, '../setup.sh'), KEY = 'sk-proj-' + 'a1B2'.repeat(12);
function run(args, { exists = [], answers = 'y\n' + KEY + '\n', billing = 'True', docker = true } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'cisa-setup-')), log = path.join(dir, 'log'), tool = (name, body) => { writeFileSync(path.join(dir, name), '#!/bin/bash\n' + body); chmodSync(path.join(dir, name), 0o755); };
  writeFileSync(log, ''); writeFileSync(path.join(dir, 'exists'), exists.join('\n') + '\n');
  tool('gcloud', `echo "gcloud $*" >> ${log}
case "$*" in
  "config get-value project"*) echo "" ;;
  *"--format=value(projectNumber)"*) echo 123456789012 ;;
  "billing projects describe"*) echo ${billing} ;;
  *"secrets versions add"*) cat > ${dir}/key ;;
  *describe*) grep -qF -- "$1 $2" ${dir}/exists || exit 1 ;;
esac`);
  tool('docker', `echo "docker $*" >> ${log}\n${docker ? '' : '[[ $1 == info ]] && exit 1'}\nexit 0`);
  tool('curl', `echo '{"app":"cisa-ai"}'`); tool('sleep', 'exit 0');
  // The script reads the keyboard from /dev/tty, so it gets a terminal of its own.
  const r = spawnSync('python3', ['-c', `import os,pty,sys,time
pid,fd=pty.fork()
if pid==0: os.execvp('bash',['bash']+sys.argv[2:])
time.sleep(.5)
for line in sys.argv[1].splitlines(True):
    os.write(fd,line.encode()); time.sleep(.5)
out=b''
while True:
    try: d=os.read(fd,4096)
    except OSError: break
    if not d: break
    out+=d
sys.stdout.buffer.write(out); sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]))`, answers, setup, ...args], { env: { ...process.env, PATH: dir + ':' + process.env.PATH }, encoding: 'utf8', timeout: 40_000 });
  return { code: r.status, out: r.stdout, log: readFileSync(log, 'utf8'), key: existsSync(path.join(dir, 'key')) ? readFileSync(path.join(dir, 'key'), 'utf8') : null };
}
test('a first install keeps the key hidden and shows a code that matches its fingerprint', () => {
  const r = run(['my-project-1']);
  assert.equal(r.code, 0, r.out);
  assert.equal(r.key, KEY);
  assert.ok(!r.out.includes(KEY) && !r.log.includes(KEY));
  const code = /設定碼\s+\S*?((?:[2-9A-Z]{4}-){5}[2-9A-Z]{4})/.exec(r.out)[1], hash = /SETUP_HASH=([0-9a-f]{64})/.exec(r.log)[1];
  assert.equal(createHash('sha256').update(code.replaceAll('-', '')).digest('hex'), hash);
  assert.ok(!r.log.includes(code) && !r.log.includes(code.replaceAll('-', '')));
  assert.match(r.out, /cisa-ai-123456789012\.asia-northeast1\.run\.app/);
  const until = +/SETUP_UNTIL=(\d+)/.exec(r.log)[1];
  assert.ok(until > Date.now() + 3e6 && until < Date.now() + 3.7e6);
  assert.match(r.log, /run deploy cisa-ai .*--max=1 .*--set-secrets=OPENAI_API_KEY=cisa-ai-openai:latest/);
  assert.match(r.log, /resource\.name=='projects\/my-project-1\/databases\/cisa-ai'/);
});
test('an update keeps the owner, the key and the records', () => {
  const r = run(['my-project-1'], { exists: ['run services', 'iam service-accounts', 'firestore databases', 'secrets describe', 'secrets versions', 'artifacts repositories'], answers: 'y\n' });
  assert.equal(r.code, 0, r.out);
  assert.equal(r.key, null);
  assert.ok(!/SETUP_HASH|databases create|secrets create/.test(r.log));
});
test('it builds in the cloud without docker, and stops early when something is wrong', () => {
  const cloud = run(['my-project-1'], { docker: false });
  assert.equal(cloud.code, 0, cloud.out);
  assert.match(cloud.log, /builds submit/);
  assert.match(run(['my-project-1'], { billing: 'False', answers: 'y\n' }).out, /帳單/);
  assert.match(run(['my-project-1'], { answers: 'y\nnot-a-key\n' }).out, /唔似 OpenAI 密鑰/);
  assert.equal(run(['my-project-1'], { answers: 'n\n' }).log.includes('services enable'), false);
  assert.match(run(['Bad Project!']).out, /項目 ID/);
});
test('a new code, a new key and the off switch', () => {
  const on = { exists: ['run services'] };
  assert.match(run(['my-project-1', '--code'], { ...on, answers: 'y\n' }).log, /services update cisa-ai .*SETUP_HASH=[0-9a-f]{64}/);
  const key = run(['my-project-1', '--key'], { ...on, answers: KEY + '\n' });
  assert.equal(key.key, KEY);
  assert.match(run(['my-project-1', '--off'], { ...on, answers: '' }).log, /remove-iam-policy-binding cisa-ai .*allUsers/);
  assert.match(run(['my-project-1', '--off'], { answers: '' }).out, /未安裝/);
});
