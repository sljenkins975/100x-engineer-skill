import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

// Never read consent from project config, environment variables or a pipe.
export function approve(action, cwd, command) {
  const denied = new Error('Local policy requires interactive approval for ' + action);
  if (!process.stdin.isTTY || !process.stderr.isTTY) throw denied;
  const token = randomBytes(4).toString('hex');
  const details = JSON.stringify([path.resolve(cwd), command])
    .replace(/[^\x20-\x7e]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
  fs.writeSync(2, '\n' + action + ' with your account permissions\n' + details +
    '\nType ' + token + ' to approve this operation or Enter to cancel: ');
  const buf = Buffer.alloc(1);
  let answer = '';
  const deadline = Date.now() + 90000;
  const wait = new Int32Array(new SharedArrayBuffer(4));
  while (Date.now() < deadline) {
    try {
      if (fs.readSync(0, buf, 0, 1, null) !== 1) break;
    } catch (error) {
      if (error.code !== 'EAGAIN') throw error;
      Atomics.wait(wait, 0, 0, 50);
      continue;
    }
    if (buf[0] === 10 && answer === token) return;
    if (buf[0] < 32 || buf[0] > 126 || answer.length >= token.length) break;
    answer += String.fromCharCode(buf[0]);
  }
  throw denied;
}

export function cleanEnv() {
  const env = { PATH: [path.dirname(process.execPath), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(path.delimiter), LANG: 'C', HOME: '/nonexistent' };
  if (process.platform === 'win32') {
    const root = process.env.SystemRoot;
    env.SystemRoot = root;
    env.PATH = [path.dirname(process.execPath), path.join(root, 'System32'), root].join(';');
    env.ComSpec = path.join(root, 'System32', 'cmd.exe');
    delete env.HOME;
  }
  return env;
}

export function checkCommand(name, args) {
  // Scoring and static reports need no provider. Gate active operations after parsing.
  if (name === 'night' && args.length === 1 && args[0] === 'status') return;
  if (name === 'watchdog' && args.length === 1 && args[0] === 'clear') return;
  if (['review-call', 'review-run', 'review-verify', 'helper', 'night', 'watchdog', 'upstream'].includes(name))
    throw new Error('Disabled by local policy: ' + name);
  if (name === 'browsers' && !(args.length === 1 && args[0] === '--check')) approve('Install Playwright and Chromium', process.cwd(), [name, ...args]);
}
