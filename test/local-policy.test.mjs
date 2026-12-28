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
for (const name of ['review-call','review-run','review-verify','helper','night','watchdog','upstream','install','browsers']) {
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
for (const argv of [['morning','--serve'],['morning','--open'],['morning','--detach'],['eval','bakeoff','pairs','fixture'],['eval','bakeoff','gallery','fixture','--out','gallery']]) {
  test('deny active operation ' + argv.join(' '), () => {
    const r = spawnSync(process.execPath, [cli, ...argv], { input: 'yes\n', encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /local policy/i);
  });
}

test('browser status reads metadata without executing a project package', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'check-browser-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const pkg = path.join(cwd, 'node_modules', 'playwright');
  fs.mkdirSync(pkg, { recursive: true });
  fs.mkdirSync(path.join(cwd, 'chromium-test'));
  fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: 'playwright', version: '1.0.0' }));
  fs.writeFileSync(path.join(pkg, 'index.js'), "require('node:fs').writeFileSync('executed', 'yes')");
  const r = spawnSync(process.execPath, [cli, 'browsers', '--check'], {
    cwd, env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: cwd, X100_PLAYWRIGHT_FROM: cwd }, encoding: 'utf8'
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.existsSync(path.join(cwd, 'executed')), false);
});
