#!/usr/bin/env node
/**
 * Erzeugt eine übersichtliche, ansprechende GitHub-Release-Beschreibung
 * direkt aus dem passenden Abschnitt in `CHANGELOG.md` + Web-Link, Download-Tabelle
 * und SHA-256-Prüfsummen-Hinweis.
 *
 * Aufruf:
 *   node scripts/build-release-notes.mjs v3.7.3 [v3.7.2]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REPO = 'Moinhallo12045/50-milliarden-mall';
const WEB_URL = 'https://moinhallo12045.github.io/50-milliarden-mall/';

function formatDisplayVersion(rawTag) {
  const cleaned = String(rawTag || '').trim().replace(/^v/i, '');
  const [core, suffix = ''] = cleaned.split(/(?=[-+])/);
  if (!/^\d+(?:\.\d+){1,3}$/.test(core)) return cleaned;
  const parts = core.split('.').map((p) => Number.parseInt(p, 10));
  while (parts.length > 2 && parts[parts.length - 1] === 0) {
    parts.pop();
  }
  return `${parts.join('.')}${suffix}`;
}

function extractChangelogSection(changelogText, rawTag) {
  const fullVer = String(rawTag || '').trim().replace(/^v/i, '');
  const shortVer = formatDisplayVersion(fullVer);
  const candidates = new Set([fullVer, shortVer]);

  const lines = changelogText.split(/\r?\n/);
  let collecting = false;
  const collected = [];

  for (const line of lines) {
    const headerMatch = /^##\s+([0-9]+(?:\.[0-9]+)*)(?:\s+[–-]\s+.*)?$/.exec(line.trim());
    if (headerMatch) {
      if (collecting) break;
      if (candidates.has(headerMatch[1])) {
        collecting = true;
        continue;
      }
    } else if (collecting) {
      collected.push(line);
    }
  }

  return collected.join('\n').trim();
}

export function buildReleaseNotes({ tag, prevTag = '', includeChecksums = true } = {}) {
  const cleanTag = tag.startsWith('v') ? tag : `v${tag}`;
  const fullVer = cleanTag.replace(/^v/i, '');
  const displayVer = formatDisplayVersion(fullVer);

  const changelogPath = path.join(ROOT, 'CHANGELOG.md');
  const changelogText = fs.existsSync(changelogPath)
    ? fs.readFileSync(changelogPath, 'utf8')
    : '';
  const section = extractChangelogSection(changelogText, cleanTag);
  if (!section) {
    console.warn(`[build-release-notes] Warnung: Kein CHANGELOG-Abschnitt für ${cleanTag} gefunden.`);
  }

  const dl = (file) => `[${file}](https://github.com/${REPO}/releases/download/${cleanTag}/${file})`;

  const blocks = [
    `> [!TIP]`,
    `> **🌐 Direkt im Browser spielen (ohne Installation – PC, Mac, Smartphone & Tablet):**`,
    `> **[▶️ Jetzt die Web-Version starten](${WEB_URL})** (${WEB_URL})`,
    `> *Automatische Geräte-Weiche mit Maus/Tastatur am PC & Mac sowie Touch-Steuerung auf Smartphones & Tablets!*`,
    ``,
    `## ✨ Was ist neu in Version ${displayVer}?`,
    ``,
    section || `- Wartungs- und Qualitäts-Release **${cleanTag}**.`,
    ``,
    `> [!IMPORTANT]`,
    `> **⚠️ Warnung beim ersten Start (macOS & Windows):** Die Desktop-Apps sind nicht notarisiert bzw. nicht von einem Zertifikat signiert. Betriebssysteme zeigen deshalb eine Sicherheitswarnung, die Apps sind aber nicht beschädigt.`,
    `>`,
    `> - **🍎 macOS** („App nicht geöffnet“ / „Apple konnte nicht überprüfen …“): auf **Fertig** klicken (**nicht** „In den Papierkorb legen“), dann *Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen*. Oder im Terminal: \`xattr -dr com.apple.quarantine /Applications/50-Milliarden-Mall.app\``,
    `> - **🪟 Windows** (SmartScreen „Der Computer wurde durch Windows geschützt“): *Weitere Informationen → Trotzdem ausführen*.`,
    `> - **🐧 Linux:** keine Systemwarnung, die AppImage muss nur ausführbar gemacht werden.`,
    `>`,
    `> **Du möchtest das Risiko nicht eingehen?** Dann nutze einfach die **[Web-Version](${WEB_URL})**. Sie läuft ohne Installation direkt im Browser.`,
    ``,
    `## 💻 Welche Version passt zu deinem Gerät? (Web & Desktop)`,
    ``,
    `| Gerät / Plattform | Empfohlene Option | Alternative | Für wen geeignet? |`,
    `| --- | --- | --- | --- |`,
    `| **🌐 Browser (PC, Mac, Handy & Tablet)** | **[Web-Version öffnen ↗](${WEB_URL})** | – | **Kein Download nötig** · einzige Option für **iOS / Android** (Smartphones & Tablets mit Touch-HUD) |`,
    `| **🍎 macOS · Apple Silicon (M1–M4)** | ${dl(`50-Milliarden-Mall-${fullVer}-mac-arm64.dmg`)} | ${dl(`50-Milliarden-Mall-${fullVer}-mac-arm64.zip`)} | Alle modernen Macs ab Ende 2020 (\`arm64\`) · \`.dmg\` einfach in *Programme* ziehen |`,
    `| **🍎 macOS · Intel** | ${dl(`50-Milliarden-Mall-${fullVer}-mac-x64.dmg`)} | ${dl(`50-Milliarden-Mall-${fullVer}-mac-x64.zip`)} | Ältere Macs mit Intel-Prozessor (\`x64\`) |`,
    `| **🪟 Windows (64-Bit · Win 10 / 11)** | ${dl(`50-Milliarden-Mall-${fullVer}-win-x64-Setup.exe`)} | ${dl(`50-Milliarden-Mall-${fullVer}-win-x64-Portable.exe`)} | \`Setup.exe\` = klassischer Installer · \`Portable.exe\` = direkt starten ohne Installation |`,
    `| **🐧 Linux (64-Bit · x86_64)** | ${dl(`50-Milliarden-Mall-${fullVer}-linux-x86_64.AppImage`)} | ${dl(`50-Milliarden-Mall-${fullVer}-linux-amd64.deb`)} | \`.AppImage\` für fast alle Distros · \`.deb\` für Ubuntu, Debian & Linux Mint |`,
    ``,
    `> **Unsicher beim Mac-Chip?** Klicke oben links auf ** → Über diesen Mac**: Steht dort **Apple M1 / M2 / M3 / M4**, wähle **Apple Silicon (\`arm64\`)** – steht dort **Intel**, wähle **Intel (\`x64\`)**.`,
    ``,
    `<details>`,
    `<summary>💡 Installations-Hinweise (macOS Gatekeeper, Windows SmartScreen, Linux &amp; SHA-256)</summary>`,
    ``,
    `- **macOS:** Die App ist ad-hoc signiert (ohne kostenpflichtige Apple-Notarisierung). Falls Gatekeeper beim ersten Start warnt, **Rechtsklick auf die App → Öffnen** wählen (oder unter *Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen*).`,
    `- **Windows:** Falls SmartScreen nachfragt, auf *„Weitere Informationen“ → „Trotzdem ausführen“* klicken.`,
    `- **Linux (AppImage):** Datei ausführbar machen (\`chmod +x 50-Milliarden-Mall-${fullVer}-linux-x86_64.AppImage\`) und per Doppelklick oder Terminal starten.`,
  ];

  if (includeChecksums) {
    blocks.push(
      `- **SHA-256-Prüfsummen:** ${dl('SHA256SUMS-macos.txt')} · ${dl('SHA256SUMS-windows.txt')} · ${dl('SHA256SUMS-linux.txt')}`,
    );
  }

  blocks.push(`</details>`, ``);

  if (prevTag) {
    blocks.push(
      `---`,
      `🔗 **Vollständiger Commit-Vergleich:** https://github.com/${REPO}/compare/${prevTag}...${cleanTag}`,
    );
  }

  return `${blocks.join('\n').trim()}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2];
  const prevTag = process.argv[3] || '';
  const noChecksums = process.argv.includes('--no-checksums');
  if (!tag) {
    console.error('Usage: node scripts/build-release-notes.mjs <tag> [prevTag] [--no-checksums]');
    process.exit(1);
  }
  const resolvedPrev = prevTag === '--no-checksums' ? '' : prevTag;
  process.stdout.write(buildReleaseNotes({ tag, prevTag: resolvedPrev, includeChecksums: !noChecksums }));
}
