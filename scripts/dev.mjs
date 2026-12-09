import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const isWindows = process.platform === 'win32';
const pythonPath = isWindows
  ? path.join(rootDir, 'ai-service', '.venv', 'Scripts', 'python.exe')
  : path.join(rootDir, 'ai-service', '.venv', 'bin', 'python');

const viteCli = path.join(rootDir, 'client', 'node_modules', 'vite', 'bin', 'vite.js');

const services = [
  {
    name: 'ai-service',
    command: pythonPath,
    args: ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'],
    cwd: path.join(rootDir, 'ai-service'),
  },
  {
    name: 'server',
    command: process.execPath,
    args: ['--watch', 'src/index.js'],
    cwd: path.join(rootDir, 'server'),
  },
  {
    name: 'client',
    command: process.execPath,
    args: [viteCli, '--host', '--port', '5173'],
    cwd: path.join(rootDir, 'client'),
  },
];

const children = [];
let shuttingDown = false;

function prefixStream(stream, label) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.trim()) {
        console.log(`[${label}] ${line}`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.trim()) {
      console.log(`[${label}] ${buffer}`);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      if (isWindows && child.pid) {
        spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  setTimeout(() => process.exit(exitCode), 300);
}

for (const svc of services) {
  const child = spawn(svc.command, svc.args, {
    cwd: svc.cwd,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });

  prefixStream(child.stdout, svc.name);
  prefixStream(child.stderr, svc.name);

  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`[${svc.name}] exited with code ${code}`);
      shutdown(code || 1);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
