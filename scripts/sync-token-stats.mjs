import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const creditsPath = path.join(projectRoot, 'src', 'creditsData.js');
const pkgPath = path.join(projectRoot, 'package.json');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Ursprüngliche Root-Antigravity-Conversation-ID dieses Projekts (strikt UUID-geprüft)
const LEGACY_ROOT_CONVERSATION_ID = '81d21456-5c90-4af9-9eb3-d8f8a584f7a2';
const PROJECT_MARKER = '50-milliarden-mall';

function getBrainRoot() {
  if (process.env.ANTIGRAVITY_BRAIN_DIR) {
    return process.env.ANTIGRAVITY_BRAIN_DIR;
  }
  return path.join(os.homedir(), '.gemini', 'antigravity', 'brain');
}

function discoverProjectRootConversations(brainRoot) {
  const roots = new Set();
  if (process.env.ANTIGRAVITY_ROOT_CONVERSATION_ID && UUID_RE.test(process.env.ANTIGRAVITY_ROOT_CONVERSATION_ID)) {
    roots.add(process.env.ANTIGRAVITY_ROOT_CONVERSATION_ID);
  }
  if (UUID_RE.test(LEGACY_ROOT_CONVERSATION_ID)) {
    const legacyLog = path.join(brainRoot, LEGACY_ROOT_CONVERSATION_ID, '.system_generated', 'logs', 'transcript.jsonl');
    if (fs.existsSync(legacyLog)) {
      roots.add(LEGACY_ROOT_CONVERSATION_ID);
    }
  }
  if (!fs.existsSync(brainRoot)) return [...roots];
  for (const entry of fs.readdirSync(brainRoot)) {
    if (!UUID_RE.test(entry)) continue;
    const logFile = path.join(brainRoot, entry, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(logFile)) continue;
    try {
      const content = fs.readFileSync(logFile, 'utf8');
      if (content.includes(PROJECT_MARKER)) {
        roots.add(entry);
      }
    } catch {
      // Unlesbare Datei ignorieren
    }
  }
  return [...roots];
}

function walkTokensAndSubagents(obj, stats, discoveredIds) {
  if (!obj || typeof obj !== 'object') return;

  if (Array.isArray(obj)) {
    for (const item of obj) {
      walkTokensAndSubagents(item, stats, discoveredIds);
    }
    return;
  }

  // Entdecke automatisch alle gestarteten Subagent-Conversation-IDs aus den Logs
  if (typeof obj.conversationId === 'string' && UUID_RE.test(obj.conversationId)) {
    discoveredIds.add(obj.conversationId);
  }
  if (typeof obj.conversation_id === 'string' && UUID_RE.test(obj.conversation_id)) {
    discoveredIds.add(obj.conversation_id);
  }

  // Suche auch in Textfeldern (z. B. invoke_subagent Tool-Output JSON) nach Subagent-IDs
  for (const val of Object.values(obj)) {
    if (typeof val === 'string' && val.includes('conversationId')) {
      const matches = val.matchAll(
        /"conversationId"\s*:\s*"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"/gi,
      );
      for (const m of matches) {
        discoveredIds.add(m[1]);
      }
    }
  }

  if (
    'input_tokens' in obj ||
    'output_tokens' in obj ||
    'cache_read_tokens' in obj
  ) {
    stats.inputTokens += Number(obj.input_tokens) || 0;
    stats.outputTokens += Number(obj.output_tokens) || 0;
    stats.cacheReadTokens += Number(obj.cache_read_tokens) || 0;
    stats.agentTurns += 1;
    return;
  }

  for (const val of Object.values(obj)) {
    walkTokensAndSubagents(val, stats, discoveredIds);
  }
}

function readExistingTotalProcessed() {
  try {
    const content = fs.readFileSync(creditsPath, 'utf8');
    const match = content.match(/totalProcessedTokens:\s*(\d+)/);
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

function readAppVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    return pkg.version || '3.15.1';
  } catch {
    return '3.15.1';
  }
}

function readExistingAppVersion() {
  try {
    const content = fs.readFileSync(creditsPath, 'utf8');
    const match = content.match(/appVersion:\s*['"]([^'"]+)['"]/);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

function syncTokenStats() {
  if (process.env.CI === 'true') {
    console.log('[sync-tokens] CI-Umgebung – behalte committed creditsData.js.');
    return;
  }
  const brainRoot = getBrainRoot();
  const rootIds = discoverProjectRootConversations(brainRoot);

  if (rootIds.length === 0) {
    console.log('[sync-tokens] Keine lokalen Antigravity-Logs gefunden (CI-Umgebung) – behalte committed creditsData.js.');
    return;
  }

  const visited = new Set();
  const subagentIds = new Set();
  const queue = [...rootIds];
  const stats = {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    agentTurns: 0,
  };

  while (queue.length > 0) {
    const cid = queue.shift();
    if (visited.has(cid)) continue;
    visited.add(cid);

    const logFile = path.join(brainRoot, cid, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(logFile)) continue;

    const discovered = new Set();
    const lines = fs.readFileSync(logFile, 'utf8').split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        walkTokensAndSubagents(parsed, stats, discovered);
      } catch {
        // Unvollständige Zeile am Stream-Ende sicher überspringen
      }
    }

    for (const nextId of discovered) {
      if (nextId !== cid) {
        subagentIds.add(nextId);
      }
      if (!visited.has(nextId)) {
        const subLog = path.join(brainRoot, nextId, '.system_generated', 'logs', 'transcript.jsonl');
        if (fs.existsSync(subLog)) {
          queue.push(nextId);
        }
      }
    }
  }

  const totalBilledTokens = stats.inputTokens + stats.outputTokens;
  const totalProcessedTokens = totalBilledTokens + stats.cacheReadTokens;
  const subagentsUsed = subagentIds.size;
  const appVersion = readAppVersion();
  const existingTotal = readExistingTotalProcessed();
  const existingVersion = readExistingAppVersion();

  if (totalProcessedTokens < existingTotal) {
    if (existingVersion && existingVersion !== appVersion && fs.existsSync(creditsPath)) {
      const currentContent = fs.readFileSync(creditsPath, 'utf8');
      const nextContent = currentContent.replace(
        /appVersion:\s*['"][^'"]+['"]/,
        `appVersion: ${JSON.stringify(appVersion)}`,
      );
      fs.writeFileSync(creditsPath, nextContent, 'utf8');
      console.log(`[sync-tokens] Version auf ${appVersion} aktualisiert (Token-Stand unverändert).`);
    } else {
      console.log(
        `[sync-tokens] Lokaler Stand (${totalProcessedTokens}) kleiner als bisheriger (${existingTotal}) – übersprungen.`,
      );
    }
    return;
  }

  const updatedAt = new Date().toISOString().slice(0, 10);
  const output = `/**
 * Echte kumulative Token-Statistik aus den Antigravity-Session-Logs
 * (automatisch synchronisiert über \`npm run sync:tokens\` bzw. \`prebuild\`).
 */
export const CREDITS_TOKEN_STATS = {
  inputTokens: ${stats.inputTokens},
  outputTokens: ${stats.outputTokens},
  cacheReadTokens: ${stats.cacheReadTokens},
  totalBilledTokens: ${totalBilledTokens},
  totalProcessedTokens: ${totalProcessedTokens},
  agentTurns: ${stats.agentTurns},
  subagentsUsed: ${subagentsUsed},
  appVersion: ${JSON.stringify(appVersion)},
  updatedAt: ${JSON.stringify(updatedAt)},
};
`;

  fs.writeFileSync(creditsPath, output, 'utf8');
  console.log(
    `[sync-tokens] Aktualisiert: ${totalProcessedTokens.toLocaleString('de-DE')} Gesamt-Tokens (${totalBilledTokens.toLocaleString('de-DE')} direkt, ${stats.agentTurns} Schritte, ${subagentsUsed} Subagenten, Stand ${updatedAt}).`,
  );
}

syncTokenStats();
