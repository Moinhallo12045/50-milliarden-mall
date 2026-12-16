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
const STAGING_APP_PATH = path.join(APPLICATIONS_DIR, `.${APP_NAME}.staging`);
const BACKUP_APP_PATH = path.join(APPLICATIONS_DIR, `.${APP_NAME}.backup`);

const skipBuild = process.argv.includes('--no-build');

function readPackageVersion() {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
  return pkg.version || '0.0.0';
}

function readWebhookConfigured() {
  if (process.env.VITE_FEEDBACK_WEBHOOK_URL?.trim()) return true;
  for (const envName of ['.env.local', '.env.production.local', '.env']) {
    const envPath = path.join(projectRoot, envName);
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, 'utf8');
    if (/^\s*VITE_FEEDBACK_WEBHOOK_URL\s*=\s*https?:\/\/\S+/m.test(raw)) {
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

function isInstalledAppRunning() {
  const res = spawnSync('pgrep', ['-f', `${TARGET_APP_PATH}/Contents/MacOS/`], {
    stdio: 'ignore',
  });
  return res.status === 0;
}

function stopRunningApp() {
  if (!isInstalledAppRunning()) return;
  console.log('[install-mac] Laufende 50-Milliarden-Mall.app wird sauber beendet…');
  spawnSync('osascript', ['-e', 'tell application "50-Milliarden-Mall" to quit'], {
    stdio: 'ignore',
  });

  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (!isInstalledAppRunning()) return;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
  }

  // Fallback, falls App haengt
  spawnSync('pkill', ['-f', `${TARGET_APP_PATH}/Contents/MacOS/`], { stdio: 'ignore' });
}

function cleanupPath(targetPath) {
  if (fs.existsSync(targetPath)) {
    fs.rmSync(targetPath, { recursive: true, force: true });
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
  cleanupPath(STAGING_APP_PATH);
  cleanupPath(BACKUP_APP_PATH);

  console.log(`[install-mac] Kopiere ${sourceAppPath} -> ${TARGET_APP_PATH} …`);
  runCommand('ditto', [sourceAppPath, STAGING_APP_PATH]);

  // Eventuelle Quarantaene-Attribute entfernen (best-effort)
  spawnSync('xattr', ['-dr', 'com.apple.quarantine', STAGING_APP_PATH], { stdio: 'ignore' });

  // Integritaet & Ad-hoc-Signatur vor dem Austausch verifizieren
  runCommand('codesign', ['--verify', '--deep', '--strict', STAGING_APP_PATH]);

  let movedOldToBackup = false;
  try {
    if (fs.existsSync(TARGET_APP_PATH)) {
      fs.renameSync(TARGET_APP_PATH, BACKUP_APP_PATH);
      movedOldToBackup = true;
    }
    fs.renameSync(STAGING_APP_PATH, TARGET_APP_PATH);
    cleanupPath(BACKUP_APP_PATH);
  } catch (err) {
    // Atomarer Rollback bei Fehler
    if (movedOldToBackup && !fs.existsSync(TARGET_APP_PATH) && fs.existsSync(BACKUP_APP_PATH)) {
      fs.renameSync(BACKUP_APP_PATH, TARGET_APP_PATH);
    }
    cleanupPath(STAGING_APP_PATH);
    throw err;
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
