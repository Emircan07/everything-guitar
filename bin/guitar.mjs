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

// Pencere yazıları bilgisayarın dilinde: Türkçe değilse İngilizce.
const say = (turkish, english) => (/^tr\b/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? turkish : english);
const run = (command, args) => spawnSync(command, args, { cwd: app, stdio: 'inherit' }).status === 0;
const stop = text => { console.error('\n' + text); process.exit(1); };

function install() {
  if (!existsSync(python)) {
    const [command, ...version] = windows ? ['py', '-3.11'] : ['python3.11'];
    if (spawnSync(command, [...version, '--version']).status !== 0) {
      stop(say('Python 3.11 gerekli. Kurup yeniden dene', 'Python 3.11 is required. Install it and try again') + (windows ? ':\n  winget install Python.Python.3.11' : '.'));
    }
    mkdirSync(data, { recursive: true });
    if (!run(command, [...version, '-m', 'venv', join(data, 'venv')])) stop(say('Python ortamı kurulamadı.', 'Could not create the Python environment.'));
  }
  console.log(say('Gereken paketler kuruluyor. İlk seferde birkaç dakika sürer.', 'Installing the required packages. The first time takes a few minutes.'));
  for (const step of steps) {
    if (!run(python, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--timeout', '60', '--retries', '10', ...step])) {
      stop(say('Paketler kurulamadı. İnternetini kontrol edip yeniden dene, kaldığı yerden sürer.', 'Could not install the packages. Check your internet and try again, it continues where it stopped.'));
    }
  }
  writeFileSync(marker, wanted);
}

if (!existsSync(marker) || readFileSync(marker, 'utf8') !== wanted) install();
console.log(say('Everything Guitar çalışıyor: http://127.0.0.1:8321\nKapatmak için Ctrl+C.', 'Everything Guitar is running: http://127.0.0.1:8321\nPress Ctrl+C to stop.'));
process.on('SIGINT', () => {}); // Ctrl+C'de önce sunucu kapansın
run(python, ['-m', 'coach.server']);
