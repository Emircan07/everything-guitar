#!/usr/bin/env node
// Uygulamayı açar. İlk açılışta ve gereken paketler değişince Python ortamını kurar.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const data = join(homedir(), 'guitarApp-data');
const windows = process.platform === 'win32';
const python = join(data, 'venv', ...(windows ? ['Scripts', 'python.exe'] : ['bin', 'python']));
const marker = join(data, 'venv', 'kurulan.txt');
// basic-pitch TensorFlow ister ama burada gerekmez, bu yüzden bağımlılıkları olmadan kurulur.
const steps = [['-r', join(app, 'requirements.txt')], ['--no-deps', 'basic-pitch==0.4.0']];
const wanted = readFileSync(steps[0][1], 'utf8') + steps[1].join(' ');

const run = (command, args) => spawnSync(command, args, { cwd: app, stdio: 'inherit' }).status === 0;
const stop = text => { console.error('\n' + text); process.exit(1); };

function install() {
  if (!existsSync(python)) {
    const [command, ...version] = windows ? ['py', '-3.11'] : ['python3.11'];
    if (spawnSync(command, [...version, '--version']).status !== 0) {
      stop('Python 3.11 gerekli. Kurup yeniden dene' + (windows ? ':\n  winget install Python.Python.3.11' : '.'));
    }
    mkdirSync(data, { recursive: true });
    if (!run(command, [...version, '-m', 'venv', join(data, 'venv')])) stop('Python ortamı kurulamadı.');
  }
  console.log('Gereken paketler kuruluyor. İlk seferde birkaç dakika sürer.');
  for (const step of steps) {
    if (!run(python, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--timeout', '60', '--retries', '10', ...step])) {
      stop('Paketler kurulamadı. İnternetini kontrol edip yeniden dene, kaldığı yerden sürer.');
    }
  }
  writeFileSync(marker, wanted);
}

if (!existsSync(marker) || readFileSync(marker, 'utf8') !== wanted) install();
console.log('RiffCoach çalışıyor: http://127.0.0.1:8321\nKapatmak için Ctrl+C.');
process.on('SIGINT', () => {}); // Ctrl+C'de önce sunucu kapansın
run(python, ['-m', 'coach.server']);
