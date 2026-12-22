// The installer against stand-ins for gcloud, docker and curl.
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const setup = path.resolve(import.meta.dirname, '../setup.sh'), KEY = 'sk-proj-' + 'a1B2'.repeat(12);
// A small Google Cloud: it remembers what exists, and can be told to fail.
function run(args, { exists = [], answers = 'y\n' + KEY + '\n', billing = 'True', docker = true, owner = false, fail = [], up = 200, dir = mkdtempSync(path.join(tmpdir(), 'cisa-setup-')) } = {}) {
  const log = path.join(dir, 'log'), tool = (name, body) => { writeFileSync(path.join(dir, name), '#!/bin/bash\n' + body); chmodSync(path.join(dir, name), 0o755); };
  writeFileSync(log, ''); if (!existsSync(path.join(dir, 'exists'))) writeFileSync(path.join(dir, 'exists'), exists.join('\n') + '\n');
  writeFileSync(path.join(dir, 'fail'), fail.map(f => f.join('\t')).join('\n') + '\n');
  tool('gcloud', `echo "gcloud $*" >> ${log}
while IFS=$'\\t' read -r what times text; do
  [[ -n $what && "$*" == *"$what"* ]] || continue
  n=$(cat "${dir}/n-$(echo "$what" | tr -c 'a-z\\n' _)" 2>/dev/null || echo 0); echo $((n + 1)) > "${dir}/n-$(echo "$what" | tr -c 'a-z\\n' _)"
  if (( n < times )); then echo "$text" >&2; exit 1; fi
done < ${dir}/fail
case "$*" in
  "config get-value project"*) echo "" ;;
  *"--format=value(projectNumber)"*) echo 123456789012 ;;
  "billing projects describe"*) echo ${billing} ;;
  *"secrets versions add"*) cat > ${dir}/key; echo "secrets versions" >> ${dir}/exists ;;
  *describe*) grep -qF -- "$1 $2" ${dir}/exists || { echo "ERROR: NOT_FOUND: $1 $2" >&2; exit 1; } ;;
  "run deploy"*) echo "run services" >> ${dir}/exists ;;
  *create*) echo "$1 $2" >> ${dir}/exists; [[ $1 == secrets ]] && echo "secrets describe" >> ${dir}/exists ;;
esac
exit 0`);
  tool('docker', `echo "docker $*" >> ${log}\n${docker === true ? '' : `[[ $1 == ${docker || 'info'} ]] && exit 1`}\nexit 0`);
  tool('curl', `for a in "$@"; do [[ $a == -o ]] && next=1 && continue; [[ -n $next ]] && out=$a && next=; url=$a; done
# Google answers some addresses ending in z by itself.
[[ $url == *z ]] && { echo gone > "$out"; echo 404; exit 0; }
echo '{"app":"cisa-ai","version":1,"owner":${owner}}' > "$out"; echo ${up}`); tool('sleep', 'exit 0');
  // The script reads the keyboard from /dev/tty, so it gets a terminal of its own.
  const r = spawnSync('python3', ['-c', `import os,pty,sys,time
pid,fd=pty.fork()
if pid==0: os.execvp('bash',['bash']+sys.argv[2:])
time.sleep(.3)
for line in sys.argv[1].splitlines(True):
    os.write(fd,line.encode()); time.sleep(.3)
out=b''
while True:
    try: d=os.read(fd,4096)
    except OSError: break
    if not d: break
    out+=d
sys.stdout.buffer.write(out); sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]))`, answers, setup, ...args], { env: { ...process.env, PATH: dir + ':' + process.env.PATH }, encoding: 'utf8', timeout: 40_000 });
  return { dir, code: r.status, out: r.stdout, log: readFileSync(log, 'utf8'), key: existsSync(path.join(dir, 'key')) ? readFileSync(path.join(dir, 'key'), 'utf8') : null };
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
  assert.match(r.log, /run deploy cisa-ai .*--no-invoker-iam-check .*--max=1 .*HOST=cisa-ai-123456789012\.asia-northeast1\.run\.app.*--set-secrets=OPENAI_API_KEY=cisa-ai-openai:latest/);
  assert.match(r.log, /resource\.name=='projects\/my-project-1\/databases\/cisa-ai'/);
});
const ALL = ['run services', 'iam service-accounts', 'firestore databases', 'secrets describe', 'secrets versions', 'artifacts repositories'];
const CODE = /設定碼\s+\S*?((?:[2-9A-Z]{4}-){5}[2-9A-Z]{4})/;
test('an update keeps the owner, the key and the records', () => {
  const r = run(['my-project-1'], { exists: ALL, answers: 'y\n', owner: true });
  assert.equal(r.code, 0, r.out);
  assert.equal(r.key, null);
  assert.ok(!/SETUP_HASH|databases create|secrets create/.test(r.log));
  assert.match(r.out, /--code[\s\S]*--key[\s\S]*--off/, 'the commands for later are on screen');
});
test('a run that broke at any step goes on next time, and always ends with a code', () => {
  for (const what of ['services enable', 'service-accounts create', 'databases create', 'add-iam-policy-binding', 'secrets create', 'repositories create', 'run deploy', 'run services update']) {
    const broken = run(['my-project-1'], { fail: [[what, 99, 'ERROR: UNAVAILABLE']] });
    assert.notEqual(broken.code, 0, what);
    assert.match(broken.out, /停咗/, what); assert.match(broken.out, /再執行一次/, what);
    const key = existsSync(path.join(broken.dir, 'key')), next = run(['my-project-1'], { dir: broken.dir, answers: key ? 'y\n' : 'y\n' + KEY + '\n' });
    assert.equal(next.code, 0, what + next.out);
    assert.match(next.out, CODE, what);
  }
});
test('short delays inside Google Cloud are waited out', () => {
  const r = run(['my-project-1'], { fail: [['service-accounts create', 2, 'API has not been used in project'], ['secrets add-iam', 3, 'does not exist'], ['run deploy', 1, 'permission not yet active']] });
  assert.equal(r.code, 0, r.out); assert.match(r.out, CODE);
});
test('a fault while looking is never taken for "not installed"', () => {
  const r = run(['my-project-1'], { exists: ALL, owner: true, fail: [['run services describe', 99, 'ERROR: connection reset']] });
  assert.notEqual(r.code, 0); assert.match(r.out, /讀唔到現況/); assert.ok(!/SETUP_HASH|run deploy/.test(r.log));
});
test('it builds in the cloud when docker is missing or fails, and stops early when something is wrong', () => {
  for (const docker of [false, 'build', 'push']) {
    const cloud = run(['my-project-1'], { docker });
    assert.equal(cloud.code, 0, cloud.out);
    assert.match(cloud.log, /builds submit .*--config=/);
  }
  assert.match(run(['my-project-1'], { billing: 'False', answers: 'y\n' }).out, /帳單/);
  assert.match(run(['my-project-1'], { answers: 'y\nnot-a-key\n' }).out, /唔似 OpenAI 密鑰/);
  assert.equal(run(['my-project-1'], { answers: 'n\n' }).log.includes('services enable'), false);
  assert.match(run(['Bad Project!']).out, /項目 ID/);
  const shut = run(['my-project-1'], { up: 403 });
  assert.notEqual(shut.code, 0); assert.match(shut.out, /唔俾外面連入去/);
});
test('a new code, a new key and the off switch', () => {
  const on = { exists: ['run services'] }, code = run(['my-project-1', '--code'], { ...on, owner: true, answers: 'y\n' });
  assert.match(code.log, /services update cisa-ai .*--scaling=auto --min=0 --max=1 .*SETUP_HASH=[0-9a-f]{64}/); assert.match(code.out, CODE);
  assert.equal(run(['my-project-1', '--key'], { ...on, answers: KEY + '\n' }).key, KEY);
  const off = run(['my-project-1', '--off'], { ...on, answers: '' });
  assert.match(off.log, /services update cisa-ai .*--scaling=0/); assert.match(off.out, /已停用/);
  const stuck = run(['my-project-1', '--off'], { ...on, answers: '', fail: [['--scaling=0', 9, 'ERROR: denied']] });
  assert.notEqual(stuck.code, 0); assert.match(stuck.out, /仲開緊/); assert.ok(!stuck.out.includes('已停用'));
  assert.match(run(['my-project-1', '--off'], { answers: '' }).out, /未安裝/);
});
