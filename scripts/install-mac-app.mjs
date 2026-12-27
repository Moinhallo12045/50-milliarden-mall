import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const APP_NAME = '50-Milliarden-Mall.app';
const APPLICATIONS_DIR = '/Applications';
const TARGET_APP_PATH = path.join(APPLICATIONS_DIR, APP_NAME);
const APP_BINARY_PREFIX = `${TARGET_APP_PATH}/Contents/MacOS/`;

const skipBuild = process.argv.includes('--no-build');

function readPackageVersion() {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  return pkg.version || '0.0.0';
}

function readWebhookConfigured() {
  if (process.env.VITE_FEEDBACK_WEBHOOK_URL?.trim()) return true;
  for (const envName of ['.env.local', '.env.production.local', '.env.production', '.env']) {
    const envPath = path.join(projectRoot, envName);
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, 'utf8');
    if (/^\s*VITE_FEEDBACK_WEBHOOK_URL\s*=\s*["']?https?:\/\/\S+["']?/m.test(raw)) {
      return true;
    }
  }
  return false;
}

function runCommand(cmd, args, options = {}) {
  const res = spawnSync(cmd, args, {
    cwd: projectRoot,
    stdio: 'inherit',
    ...options,
  });
  if (res.status !== 0) {
    throw new Error(`Befehl fehlgeschlagen (${cmd} ${args.join(' ')}) mit Exit-Code ${res.status}`);
  }
}

function pathExistsOrSymlink(targetPath) {
  try {
    fs.lstatSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function cleanupPath(targetPath) {
  if (pathExistsOrSymlink(targetPath)) {
    fs.rmSync(targetPath, { recursive: true, force: true });
  }
}

function findInstalledAppPids() {
  const res = spawnSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' });
  if (res.status !== 0 || !res.stdout) return [];
  const pids = [];
  for (const line of res.stdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const spaceIdx = trimmed.indexOf(' ');
    if (spaceIdx === -1) continue;
    const pid = Number.parseInt(trimmed.slice(0, spaceIdx), 10);
    const cmd = trimmed.slice(spaceIdx + 1).trim();
    if (Number.isInteger(pid) && pid > 0 && pid !== process.pid && cmd.startsWith(APP_BINARY_PREFIX)) {
      pids.push(pid);
    }
  }
  return pids;
}

function stopRunningApp() {
  if (findInstalledAppPids().length === 0) return;
  console.log('[install-mac] Laufende 50-Milliarden-Mall.app wird sauber beendet…');
  spawnSync('osascript', ['-e', 'tell application "50-Milliarden-Mall" to quit'], {
    stdio: 'ignore',
  });

  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (findInstalledAppPids().length === 0) return;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
  }

  // Fallback nur für exakt zugeordnete PIDs dieses Bundles
  for (const pid of findInstalledAppPids()) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // Prozess bereits beendet
    }
  }
}

function main() {
  if (process.platform !== 'darwin') {
    console.error('[install-mac] Dieses Script ist nur fuer macOS gedacht.');
    process.exit(1);
  }

  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const version = readPackageVersion();
  const hasWebhook = readWebhookConfigured();

  console.log(
    `[install-mac] Starte Installation von 50-Milliarden-Mall v${version} (macOS ${arch}, Feedback-Webhook: ${hasWebhook ? 'aktiv' : 'GitHub-Fallback'}).`,
  );

  if (!skipBuild) {
    if (arch === 'arm64') {
      runCommand('npm', ['run', 'dist:mac']);
    } else {
      runCommand('npm', ['run', 'build']);
      runCommand('npx', ['electron-builder', '--mac', '--x64'], {
        env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' },
      });
    }
  }

  const sourceDir = arch === 'arm64' ? 'mac-arm64' : 'mac';
  const sourceAppPath = path.join(projectRoot, 'release', sourceDir, APP_NAME);
  if (!fs.existsSync(sourceAppPath)) {
    throw new Error(
      `Gebautes App-Bundle nicht gefunden: ${sourceAppPath}. Bitte ohne --no-build ausfuehren.`,
    );
  }

  try {
    fs.accessSync(APPLICATIONS_DIR, fs.constants.W_OK);
  } catch {
    throw new Error(`Kein Schreibzugriff auf ${APPLICATIONS_DIR}.`);
  }

  stopRunningApp();

  // Nicht-vorhersagbares, isoliertes Arbeitsverzeichnis in /Applications (gleiches Dateisystem -> atomares rename)
  const workDir = fs.mkdtempSync(path.join(APPLICATIONS_DIR, '.mall50b-install-'));
  const stagingAppPath = path.join(workDir, APP_NAME);
  const backupAppPath = path.join(workDir, `backup-${APP_NAME}`);

  let movedOldToBackup = false;
  try {
    console.log(`[install-mac] Kopiere ${sourceAppPath} -> ${TARGET_APP_PATH} …`);
    runCommand('ditto', [sourceAppPath, stagingAppPath]);

    // Eventuelle Quarantaene-Attribute entfernen (best-effort)
    spawnSync('xattr', ['-dr', 'com.apple.quarantine', stagingAppPath], { stdio: 'ignore' });

    // Integritaet & Signatur vor dem Austausch verifizieren
    runCommand('codesign', ['--verify', '--deep', '--strict', stagingAppPath]);

    if (pathExistsOrSymlink(TARGET_APP_PATH)) {
      fs.renameSync(TARGET_APP_PATH, backupAppPath);
      movedOldToBackup = true;
    }
    fs.renameSync(stagingAppPath, TARGET_APP_PATH);

    // Nach dem Swap erneut verifizieren (schließt TOCTOU-Fenster)
    runCommand('codesign', ['--verify', '--deep', '--strict', TARGET_APP_PATH]);
  } catch (err) {
    // Atomarer Rollback bei Fehler
    if (movedOldToBackup && pathExistsOrSymlink(backupAppPath)) {
      cleanupPath(TARGET_APP_PATH);
      fs.renameSync(backupAppPath, TARGET_APP_PATH);
    }
    throw err;
  } finally {
    cleanupPath(workDir);
  }

  // Finder / LaunchServices ueber das neue Bundle informieren
  spawnSync('touch', [TARGET_APP_PATH], { stdio: 'ignore' });

  const installedVersion = execFileSync(
    'defaults',
    ['read', path.join(TARGET_APP_PATH, 'Contents', 'Info'), 'CFBundleShortVersionString'],
    { encoding: 'utf8' },
  ).trim();

  console.log(
    `[install-mac] Erfolgreich installiert: ${TARGET_APP_PATH} (Version ${installedVersion}, codesign OK).`,
  );
}

try {
  main();
} catch (err) {
  console.error(`[install-mac] Fehler: ${err?.message || err}`);
  process.exit(1);
}
