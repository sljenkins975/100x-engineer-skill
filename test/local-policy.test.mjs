import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { load } from '../lib/config.mjs';
import { commandEnv, runRow } from '../lib/verify.mjs';
import { measure } from '../lib/mutate.mjs';
import { spawnShell } from '../lib/proc.mjs';

const cli = fileURLToPath(new URL('../bin/100x.mjs', import.meta.url));
for (const name of ['review-call','review-run','review-verify','helper','night','watchdog','morning','eval','upstream','install','browsers']) {
  test('deny unattended ' + name, () => {
    const r = spawnSync(process.execPath, [cli, name], { input: 'yes\n', encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /local policy/i);
  });
}
test('strip credentials and injected shell settings', () => {
  const env = commandEnv();
  for (const key of Object.keys(env)) assert.ok(['PATH','HOME','LANG','SystemRoot','ComSpec'].includes(key));
  assert.ok(env.PATH.includes(path.dirname(process.execPath)));
});
test('project settings cannot enable publishing or external reviews', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'policy-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, '.100x'));
  fs.writeFileSync(path.join(cwd, '.100x/config.json'), JSON.stringify({
    review: { enabled: true, command: 'echo review' }, deploy: { preview: 'auto', previewCommand: 'echo upload' }
  }));
  const { local, effective } = load({ cwd });
  assert.equal(local.review.enabled, true);
  assert.equal(effective.review.enabled, false);
  assert.equal(effective.review.command, null);
  assert.equal(effective.deploy.preview, 'off');
  assert.equal(effective.deploy.previewCommand, null);
});
test('no unattended shell, ledger or mutation execution', async () => {
  const row = { command: 'echo check' };
  assert.throws(() => runRow('.', row), /interactive approval/);
  await assert.rejects(measure('.', row), /interactive approval/);
  assert.throws(() => spawnShell(row.command), /interactive approval/);
});
