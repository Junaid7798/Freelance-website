import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const styles = fileURLToPath(new URL('./styles.mjs', import.meta.url));
const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
const options = { stdio: 'inherit', windowsHide: true };
const watcher = spawn(process.execPath, [styles, '--watch'], options);
const server = spawn(process.execPath, [next, 'dev', ...process.argv.slice(2)], options);
let closing = false;

function close(code = 0) {
  if (closing) return;
  closing = true;
  watcher.kill();
  server.kill();
  process.exitCode = code;
}

watcher.on('error', (error) => { process.stderr.write(String(error) + '\n'); close(1); });
server.on('error', (error) => { process.stderr.write(String(error) + '\n'); close(1); });
watcher.on('exit', (code) => { if (!closing) close(code || 1); });
server.on('exit', (code) => close(code || 0));
process.on('SIGINT', () => close());
process.on('SIGTERM', () => close());
