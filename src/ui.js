import * as THREE from 'three';
import ueLogoUrl from './assets/ue-logo.png';
import { CREDITS_TOKEN_STATS } from './creditsData.js';
import {
  FEEDBACK_COOLDOWN_MS,
  FEEDBACK_DESC_MAX,
  FEEDBACK_REPLY_COOLDOWN_MS,
  FEEDBACK_REPLY_MAX,
  collectAnonymousTechInfo,
  countUnreadFeedbackUpdates,
  fetchTrackedIssuesStatus,
  getConfiguredWebhookUrl,
  loadTrackedIssues,
  markTrackedIssuesSeen,
  openExternalGitHubUrl,
  replyToTrackedIssue,
  saveTrackedIssue,
  submitFeedback,
} from './feedback.js';
import { checkForAppUpdate } from './updates.js';
import {
  CASHBACK_UPGRADE_IDS,
  DEFAULT_BOT_NAMES,
  GOAL_AMOUNT,
  LOCKED_FIRST_BOT_NAME,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  SHOPS,
  SKILL_BRANCHES,
  SLOT_MAX_SPINS_PER_RUN,
  SLOT_MIN_BET,
  SPEEDRUN_LEGEND_SECONDS,
  SPEEDRUN_TARGET_SECONDS,
  TURBO_COOLDOWN,
  calculateKronkorken,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
  formatAmountNumber,
  formatInteger,
  formatTimer,
  getAutomationStats,
  getBillStyle,
  getBillValueMultiplier,
  getCheckoutMultiplier,
  getEffectiveAutomationLevel,
  getHighestUnlockedShop,
  getLogisticsCapacityMultiplier,
  getLogisticsSpeedMultiplier,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRunDuration,
  getShopSpendRate,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  isShopUnlocked,
} from './economy.js';

// Setze echtes ue-Logo als CSS-Mask-Währungssymbol
if (typeof document !== 'undefined') {
  document.documentElement.style.setProperty('--ue-logo-url', `url("${ueLogoUrl}")`);
}

let kkSvgUid = 0;

/**
 * Erstellt ein gestochen scharfes, gezacktes Kronkorken-SVG-Element mit dem markanten
 * 5-Farben-Sunset-Wellenmuster (Gelb -> Orange -> Rot -> Pink -> Lila auf Dunkelblau)!
 */
function createKronkorkenSVG(extraClass = '') {
  kkSvgUid += 1;
  const clipId = `kk-clip-${kkSvgUid}`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', `kk-svg ${extraClass}`.trim());
  svg.setAttribute('aria-hidden', 'true');

  // 18-Zacken-Kronkorken-Kontur berechnen
  const teeth = 18;
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 30 : 25.5;
    pts.push(`${(32 + Math.cos(a) * r).toFixed(1)},${(32 + Math.sin(a) * r).toFixed(1)}`);
  }

  const defs = document.createElementNS(ns, 'defs');
  const clip = document.createElementNS(ns, 'clipPath');
  clip.setAttribute('id', clipId);
  const clipCircle = document.createElementNS(ns, 'circle');
  clipCircle.setAttribute('cx', '32');
  clipCircle.setAttribute('cy', '32');
  clipCircle.setAttribute('r', '22');
  clip.appendChild(clipCircle);
  defs.appendChild(clip);
  svg.appendChild(defs);

  // Gezackter Metallrand (Messing-Gold)
  const cap = document.createElementNS(ns, 'polygon');
  cap.setAttribute('points', pts.join(' '));
  cap.setAttribute('fill', '#d4a843');
  cap.setAttribute('stroke', '#5c3f0e');
  cap.setAttribute('stroke-width', '2');
  svg.appendChild(cap);

  // Innere Fläche mit Sunset-Wellenmuster (geclippt auf r=22)
  const innerGroup = document.createElementNS(ns, 'g');
  innerGroup.setAttribute('clip-path', `url(#${clipId})`);

  const bg = document.createElementNS(ns, 'rect');
  bg.setAttribute('x', '8');
  bg.setAttribute('y', '8');
  bg.setAttribute('width', '48');
  bg.setAttribute('height', '48');
  bg.setAttribute('fill', '#1c1330');
  innerGroup.appendChild(bg);

  const waveBands = [
    ['#fde047', 17],
    ['#f97316', 23],
    ['#e11d48', 29],
    ['#db2777', 35],
    ['#7e22ce', 41],
  ];
  for (const [col, y] of waveBands) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute(
      'd',
      `M 8 ${y} Q 20 ${y - 4}, 32 ${y} T 56 ${y} L 56 ${y + 7} Q 44 ${y + 3}, 32 ${y + 7} T 8 ${y + 7} Z`,
    );
    path.setAttribute('fill', col);
    innerGroup.appendChild(path);
  }
  svg.appendChild(innerGroup);

  // Innerer geprägter Metallring + kleines Gold-Glanzlicht
  const innerRing = document.createElementNS(ns, 'circle');
  innerRing.setAttribute('cx', '32');
  innerRing.setAttribute('cy', '32');
  innerRing.setAttribute('r', '22');
  innerRing.setAttribute('fill', 'none');
  innerRing.setAttribute('stroke', '#fef08a');
  innerRing.setAttribute('stroke-width', '1.8');
  svg.appendChild(innerRing);

  return svg;
}

function createUESymbolSpan() {
  const span = document.createElement('span');
  span.className = 'ue-sym';
  span.setAttribute('aria-label', 'Huebenthaler');
  return span;
}

function setTextCached(el, text) {
  const next = String(text);
  const key = `T:${next}`;
  if (el.__hudCacheKey === key) return;
  el.__hudCacheKey = key;
  el.__moneyNodes = null;
  el.__kkTextNode = null;
  el.__goalPctNode = null;
  el.__nsTextNode = null;
  el.textContent = next;
}

function setWidthPctCached(el, pct) {
  const rounded = Math.max(0, Math.min(100, Math.round(pct * 5) / 5));
  if (el.__hudWidthPct === rounded) return;
  el.__hudWidthPct = rounded;
  el.style.width = `${rounded}%`;
}

function setMoney(el, amount, { prefix = '', suffix = '' } = {}) {
  const formatted = formatAmountNumber(amount);
  const key = `M:${prefix}|${formatted}|${suffix}`;
  if (el.__hudCacheKey === key) return;
  el.__hudCacheKey = key;
  el.__kkTextNode = null;

  // Wiederverwendbare Text-Nodes vermeiden DOM-Neubau & Layout-Thrashing in jedem Frame!
  if (el.__moneyNodes) {
    el.__moneyNodes.prefix.nodeValue = prefix;
    el.__moneyNodes.val.nodeValue = formatted;
    el.__moneyNodes.suffix.nodeValue = suffix;
    return;
  }

  el.textContent = '';
  const prefixNode = document.createTextNode(prefix);
  const valNode = document.createTextNode(formatted);
  const symNode = createUESymbolSpan();
  const suffixNode = document.createTextNode(suffix);
  el.append(prefixNode, valNode, symNode, suffixNode);
  el.__moneyNodes = { prefix: prefixNode, val: valNode, suffix: suffixNode };
}

function setKronkorken(el, amount, { prefix = '', suffix = '' } = {}) {
  const formatted = `${prefix}${formatInteger(amount)}${suffix}`;
  const key = `K:${formatted}`;
  if (el.__hudCacheKey === key) return;
  el.__hudCacheKey = key;
  el.__moneyNodes = null;

  if (el.__kkTextNode) {
    el.__kkTextNode.nodeValue = formatted;
    return;
  }

  el.textContent = '';
  const svg = createKronkorkenSVG();
  const textNode = document.createTextNode(formatted);
  el.append(svg, textNode);
  el.__kkTextNode = textNode;
}

export function createUIController({
  gameState,
  onStartRun,
  onReplayIntro,
  onSkipCutscene,
  onResume,
  onReturnToMainMenu,
  onCloseUpgrades,
  onBuyPermUpgrade,
  onBuyMaxPermUpgrade,
  onRespecKronkorken,
  onBotNameChange,
  onToggleMute,
  onVolumeChange,
  onSensitivityChange,
  onThemeChange,
  onFpsLimitChange,
  onToggleGraphics,
  onEarlyPrestige,
  onContinueEndless,
  onVictoryPrestige,
  onOpenTitlePrestige,
  onResetSave,
  onSpinSlotmachine,
  onCloseSlotmachine,
  onQuitApp,
}) {
  const el = {
    loadingScreen: document.getElementById('loading-screen'),
    loadingKkIcon: document.getElementById('loading-kk-icon'),
    loadingStatus: document.getElementById('loading-status'),
    loadingBarFill: document.getElementById('loading-bar-fill'),
    loadingTip: document.getElementById('loading-tip'),

    vignette: document.getElementById('police-vignette'),
    cutsceneOverlay: document.getElementById('cutscene-overlay'),
    cutsceneCaption: document.getElementById('cutscene-caption'),
    btnSkipCutscene: document.getElementById('btn-skip-cutscene'),
    hud: document.getElementById('hud'),
    runBadge: document.getElementById('hud-run-badge'),
    floorBadge: document.getElementById('hud-floor-badge'),
    botsBadge: document.getElementById('hud-bots-badge'),
    bestShop: document.getElementById('hud-best-shop'),
    autoBadge: document.getElementById('hud-auto-badge'),
    liveRate: document.getElementById('hud-live-rate'),
    timerCaptionText: document.getElementById('hud-timer-caption-text'),
    endlessTag: document.getElementById('hud-endless-tag'),
    timer: document.getElementById('hud-timer'),
    spentLabel: document.getElementById('hud-spent-label'),
    goalLabel: document.getElementById('hud-goal-label'),
    goalFill: document.getElementById('hud-goal-fill'),
    nextShopName: document.getElementById('hud-next-shop-name'),
    nextShopValue: document.getElementById('hud-next-shop-value'),
    nextShopFill: document.getElementById('hud-next-shop-fill'),
    buffGoldCase: document.getElementById('buff-goldcase'),
    buffTurbo: document.getElementById('buff-turbo'),
    eventArrow: document.getElementById('hud-event-arrow'),
    eventArrowIcon: document.getElementById('hud-event-arrow-icon'),
    eventArrowText: document.getElementById('hud-event-arrow-text'),
    bankingMode: document.getElementById('hud-banking-mode'),
    muteText: document.getElementById('hud-mute-text'),
    quickBuyRow: document.querySelector('.quick-buy-row'),
    qbCapacity: document.getElementById('qb-capacity'),
    qbSpeed: document.getElementById('qb-speed'),
    qbCheckout: document.getElementById('qb-checkout'),
    qbAutomation: document.getElementById('qb-automation'),
    qbPickup: document.getElementById('qb-pickup'),
    crosshair: document.getElementById('crosshair'),
    prompt: document.getElementById('hud-prompt'),
    promptText: document.getElementById('hud-prompt-text'),
    promptSub: document.getElementById('hud-prompt-sub'),
    promptBarWrap: document.getElementById('hud-prompt-bar-wrap'),
    promptBar: document.getElementById('hud-prompt-bar'),
    toastContainer: document.getElementById('toast-container'),
    billBadge: document.getElementById('hud-bill-badge'),
    carried: document.getElementById('hud-carried'),
    capacity: document.getElementById('hud-capacity'),
    carryFill: document.getElementById('hud-carry-fill'),
    pickupRateLine: document.getElementById('hud-pickup-rate-line'),
    turboWidget: document.getElementById('hud-turbo-widget'),
    turboStatus: document.getElementById('hud-turbo-status'),
    turboFill: document.getElementById('hud-turbo-fill'),
    cashback: document.getElementById('hud-cashback'),
    upgradeReady: document.getElementById('hud-upgrade-ready'),
    kronkorken: document.getElementById('hud-kronkorken'),
    kronkorkenPreview: document.getElementById('hud-kronkorken-preview'),

    // Hauptmenü
    overlayTitle: document.getElementById('overlay-title'),
    titlePbBanner: document.getElementById('title-pb-banner'),
    titleSaveSummary: document.getElementById('title-save-summary'),
    titleUpdateBanner: document.getElementById('title-update-banner'),
    titleUpdateTitle: document.getElementById('title-update-title'),
    titleUpdateSub: document.getElementById('title-update-sub'),
    btnTitleUpdateOpen: document.getElementById('btn-title-update-open'),
    btnTitleUpdateDismiss: document.getElementById('btn-title-update-dismiss'),
    titleTipBox: document.getElementById('title-tip-box'),
    titleTipText: document.getElementById('title-tip-text'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnTitlePrestige: document.getElementById('btn-title-prestige'),
    btnTitleSettings: document.getElementById('btn-title-settings'),
    btnTitleHowto: document.getElementById('btn-title-howto'),
    btnTitleIntro: document.getElementById('btn-title-intro'),
    btnTitleCredits: document.getElementById('btn-title-credits'),
    btnTitleFeedback: document.getElementById('btn-title-feedback'),
    btnTitleFeedbackBadge: document.getElementById('btn-title-feedback-badge'),
    btnPauseFeedbackBadge: document.getElementById('btn-pause-feedback-badge'),
    btnTitleReset: document.getElementById('btn-title-reset'),
    btnTitleQuit: document.getElementById('btn-title-quit'),

    // Credits & Token-Statistik Modal
    overlayCredits: document.getElementById('overlay-credits'),
    btnCloseCredits: document.getElementById('btn-close-credits'),
    creditsTokensInput: document.getElementById('credits-tokens-input'),
    creditsTokensOutput: document.getElementById('credits-tokens-output'),
    creditsTokensCache: document.getElementById('credits-tokens-cache'),
    creditsTokensTotal: document.getElementById('credits-tokens-total'),
    creditsTokensMeta: document.getElementById('credits-tokens-meta'),

    // Feedback & 2-Wege-Meldungen Modal
    overlayFeedback: document.getElementById('overlay-feedback'),
    btnCloseFeedback: document.getElementById('btn-close-feedback'),
    tabFeedbackNew: document.getElementById('tab-feedback-new'),
    tabFeedbackInbox: document.getElementById('tab-feedback-inbox'),
    feedbackInboxBadge: document.getElementById('feedback-inbox-badge'),
    feedbackPaneNew: document.getElementById('feedback-pane-new'),
    feedbackPaneInbox: document.getElementById('feedback-pane-inbox'),
    btnFeedbackRefresh: document.getElementById('btn-feedback-refresh'),
    feedbackInboxStatus: document.getElementById('feedback-inbox-status'),
    feedbackInboxList: document.getElementById('feedback-inbox-list'),
    feedbackModeNote: document.getElementById('feedback-mode-note'),
    feedbackForm: document.getElementById('feedback-form'),
    feedbackTitle: document.getElementById('feedback-title'),
    feedbackDesc: document.getElementById('feedback-desc'),
    feedbackCharCount: document.getElementById('feedback-char-count'),
    feedbackIncludeTech: document.getElementById('feedback-include-tech'),
    feedbackStatus: document.getElementById('feedback-status'),
    btnFeedbackSubmit: document.getElementById('btn-feedback-submit'),
    btnFeedbackGithubDirect: document.getElementById('btn-feedback-github-direct'),
    feedbackCatBtns: Array.from(document.querySelectorAll('.feedback-cat-btn')),

    // How-To-Play Modal
    overlayHowto: document.getElementById('overlay-howto'),
    howtoKkSlot: document.getElementById('howto-kk-slot'),
    btnCloseHowto: document.getElementById('btn-close-howto'),

    // Einstellungen & Bot-Namen Modal
    overlaySettings: document.getElementById('overlay-settings'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    settingVolume: document.getElementById('setting-volume'),
    settingVolumeVal: document.getElementById('setting-volume-val'),
    settingSens: document.getElementById('setting-sens'),
    settingSensVal: document.getElementById('setting-sens-val'),
    settingThemeVal: document.getElementById('setting-theme-val'),
    settingFpsVal: document.getElementById('setting-fps-val'),
    btnSettingsMute: document.getElementById('btn-settings-mute'),
    btnSettingsGraphics: document.getElementById('btn-settings-graphics'),
    settingsBotNamesList: document.getElementById('settings-bot-names-list'),

    // Vereinheitlichter 2D-Skilltree (Terminal im Run & Prestige-Auswertung)
    overlayPrestige: document.getElementById('overlay-prestige'),
    skilltreeModePill: document.getElementById('skilltree-mode-pill'),
    skilltreeModalTitle: document.getElementById('skilltree-modal-title'),
    skilltreeCashbackTotal: document.getElementById('skilltree-cashback-total'),
    prestigeStatsGrid: document.getElementById('prestige-stats-grid'),
    skilltreeShopsBox: document.getElementById('skilltree-shops-box'),
    upgShopsStrip: document.getElementById('upg-shops-strip'),
    skilltreeFooterTerminal: document.getElementById('skilltree-footer-terminal'),
    skilltreeFooterPrestige: document.getElementById('skilltree-footer-prestige'),
    btnCloseUpgrades: document.getElementById('btn-close-upgrades'),

    // Geheime Slotmachine Modal
    overlaySlot: document.getElementById('overlay-slotmachine'),
    slotCashbackValue: document.getElementById('slot-cashback-value'),
    slotReels: [
      document.getElementById('slot-reel-0'),
      document.getElementById('slot-reel-1'),
      document.getElementById('slot-reel-2'),
    ],
    slotResultBanner: document.getElementById('slot-result-banner'),
    slotBetPreview: document.getElementById('slot-bet-preview'),
    btnCloseSlot: document.getElementById('btn-close-slot'),
    btnSpinSlot: document.getElementById('btn-spin-slot'),

    // Pause Overlay
    overlayPause: document.getElementById('overlay-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseSettings: document.getElementById('btn-pause-settings'),
    btnPauseHowto: document.getElementById('btn-pause-howto'),
    btnPauseCredits: document.getElementById('btn-pause-credits'),
    btnPauseFeedback: document.getElementById('btn-pause-feedback'),
    btnEarlyPrestige: document.getElementById('btn-early-prestige'),
    btnPauseMainmenu: document.getElementById('btn-pause-mainmenu'),
    btnResetSave: document.getElementById('btn-reset-save'),
    floatingLayer: document.getElementById('floating-popups'),

    // Prestige / Skilltree Details
    prestigeRunPill: document.getElementById('prestige-run-pill'),
    prestigeKkTotal: document.getElementById('prestige-kk-total'),
    prestigeRunSpent: document.getElementById('prestige-run-spent'),
    prestigeKkEarned: document.getElementById('prestige-kk-earned'),
    prestigeBestRun: document.getElementById('prestige-best-run'),
    prestigeBotSpent: document.getElementById('prestige-bot-spent'),
    btnRespecKk: document.getElementById('btn-respec-kk'),
    skilltreeCore: document.getElementById('skilltree-core'),
    skilltreeSvg: document.getElementById('skilltree-svg'),
    skilltreeNodes: document.getElementById('skilltree-nodes'),
    inspTitle: document.getElementById('insp-title'),
    inspBranch: document.getElementById('insp-branch'),
    inspCurrency: document.getElementById('insp-currency'),
    inspLevel: document.getElementById('insp-level'),
    inspDesc: document.getElementById('insp-desc'),
    inspPreview: document.getElementById('insp-preview'),
    btnInspBuy: document.getElementById('btn-insp-buy'),
    btnInspBuyMax: document.getElementById('btn-insp-buy-max'),
    btnPrestigeMainmenu: document.getElementById('btn-prestige-mainmenu'),
    btnPrestigeReset: document.getElementById('btn-prestige-reset'),
    btnNextRun: document.getElementById('btn-next-run'),

    // Victory Overlay
    overlayVictory: document.getElementById('overlay-victory'),
    victoryPbBadge: document.getElementById('victory-pb-badge'),
    victorySpent: document.getElementById('victory-spent'),
    victoryTime: document.getElementById('victory-time'),
    victoryPb: document.getElementById('victory-pb'),
    victoryKk: document.getElementById('victory-kk'),
    btnVictoryEndless: document.getElementById('btn-victory-endless'),
    btnVictoryPrestige: document.getElementById('btn-victory-prestige'),
  };

  // Initialisiere statische Kronkorken-SVG-Embleme
  el.loadingKkIcon.appendChild(createKronkorkenSVG());
  el.skilltreeCore.appendChild(createKronkorkenSVG());
  el.howtoKkSlot.textContent = '';
  el.howtoKkSlot.appendChild(createKronkorkenSVG());

  // Zeige „Spiel beenden“-Button nur in der Desktop-App (Electron)
  if (window.desktopApp?.isElectron) {
    el.btnTitleQuit.classList.remove('hidden');
  }

  let resetConfirmArmed = false;
  let resetConfirmTimerId = null;
  let menuConfirmArmed = false;
  let menuConfirmTimerId = null;
  let selectedSkillId = 'capacity';
  let howtoOpen = false;
  let settingsOpen = false;
  let creditsOpen = false;
  let feedbackOpen = false;
  let feedbackCategory = 'bug';
  let feedbackSubmitting = false;
  let lastFeedbackSentAt = 0;
  let lastFallbackIssueUrl = '';
  let slotBetFraction = 0.25;
  let slotSpinning = false;
  let slotSpinIntervalId = null;
  let slotSpinTimeoutId = null;

  const systemDarkQuery =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  function applyTheme(mode = gameState.meta.theme || 'dark') {
    const resolved =
      mode === 'system' ? (systemDarkQuery?.matches ? 'dark' : 'light') : mode === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
  }

  if (systemDarkQuery) {
    systemDarkQuery.addEventListener('change', () => {
      if (gameState.meta.theme === 'system') applyTheme('system');
    });
  }
  applyTheme(gameState.meta.theme || 'dark');

  function syncPauseSubModalVisibility() {
    if (gameState.phase !== 'paused') return;
    const anySub = howtoOpen || settingsOpen || creditsOpen || feedbackOpen;
    el.overlayPause.classList.toggle('hidden', anySub);
  }

  function getOpenSubModal() {
    if (feedbackOpen) return 'feedback';
    if (creditsOpen) return 'credits';
    if (settingsOpen) return 'settings';
    if (howtoOpen) return 'howto';
    return null;
  }

  function closeSubModal(modalName = getOpenSubModal()) {
    if (modalName === 'feedback') closeFeedback();
    else if (modalName === 'credits') closeCredits();
    else if (modalName === 'settings') closeSettings();
    else if (modalName === 'howto') closeHowto();
  }

  function openCredits() {
    creditsOpen = true;
    el.creditsTokensInput.textContent = formatInteger(CREDITS_TOKEN_STATS.inputTokens);
    el.creditsTokensOutput.textContent = formatInteger(CREDITS_TOKEN_STATS.outputTokens);
    el.creditsTokensCache.textContent = formatInteger(CREDITS_TOKEN_STATS.cacheReadTokens);
    el.creditsTokensTotal.textContent = formatInteger(CREDITS_TOKEN_STATS.totalProcessedTokens);
    const versionTag = CREDITS_TOKEN_STATS.appVersion ? ` • v${CREDITS_TOKEN_STATS.appVersion}` : '';
    const dateTag = CREDITS_TOKEN_STATS.updatedAt ? ` (${CREDITS_TOKEN_STATS.updatedAt})` : '';
    el.creditsTokensMeta.textContent =
      `Direkte neue Tokens (Input + Output): ${formatInteger(CREDITS_TOKEN_STATS.totalBilledTokens)} • ` +
      `${CREDITS_TOKEN_STATS.agentTurns} KI-Schritte • ${CREDITS_TOKEN_STATS.subagentsUsed} Subagenten${versionTag}${dateTag}`;
    el.overlayCredits.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeCredits() {
    creditsOpen = false;
    el.overlayCredits.classList.add('hidden');
    syncPauseSubModalVisibility();
  }

  let feedbackActiveTab = 'new';
  let feedbackUnreadCount = 0;
  let feedbackInboxLoading = false;
  let lastReplySentAt = 0;
  let cachedRemoteIssues = [];

  function updateFeedbackBadges(unreadCount = feedbackUnreadCount) {
    feedbackUnreadCount = Math.max(0, Number(unreadCount) || 0);
    const trackedCount = loadTrackedIssues().length;
    const navText = feedbackUnreadCount > 0 ? `${feedbackUnreadCount} neu` : '';
    for (const badge of [el.btnTitleFeedbackBadge, el.btnPauseFeedbackBadge]) {
      if (!badge) continue;
      badge.textContent = navText;
      badge.classList.toggle('hidden', feedbackUnreadCount <= 0);
    }
    if (el.feedbackInboxBadge) {
      if (feedbackUnreadCount > 0) {
        el.feedbackInboxBadge.textContent = `${feedbackUnreadCount} neu`;
        el.feedbackInboxBadge.classList.remove('hidden');
      } else if (trackedCount > 0) {
        el.feedbackInboxBadge.textContent = String(trackedCount);
        el.feedbackInboxBadge.classList.remove('hidden');
      } else {
        el.feedbackInboxBadge.classList.add('hidden');
      }
    }
  }

  function formatFeedbackTime(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  function setInboxStatus(kind, message) {
    if (!el.feedbackInboxStatus) return;
    if (!message) {
      el.feedbackInboxStatus.classList.add('hidden');
      return;
    }
    el.feedbackInboxStatus.className = `feedback-status ${kind}`;
    el.feedbackInboxStatus.textContent = message;
    el.feedbackInboxStatus.classList.remove('hidden');
  }

  function renderFeedbackInbox(remoteIssues = cachedRemoteIssues) {
    if (!el.feedbackInboxList) return;
    const tracked = loadTrackedIssues();
    el.feedbackInboxList.textContent = '';

    if (tracked.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'feedback-empty-box';
      empty.textContent =
        'Du hast von diesem Gerät noch keine Meldungen abgeschickt. Sobald du ein Feedback sendest, siehst du hier Status und Antworten direkt im Spiel.';
      el.feedbackInboxList.appendChild(empty);
      return;
    }

    const remoteByNum = new Map((remoteIssues || []).map((r) => [Number(r.number), r]));
    const hasWebhook = Boolean(getConfiguredWebhookUrl());

    for (const entry of tracked) {
      const remote = remoteByNum.get(entry.number) || null;
      const state = remote?.state || entry.seenState || 'open';
      const title = remote?.title || entry.title;
      const url = remote?.url || entry.issueUrl;
      const comments = Array.isArray(remote?.comments) ? remote.comments : [];

      const card = document.createElement('div');
      card.className = 'feedback-issue-card';

      const head = document.createElement('div');
      head.className = 'feedback-issue-head';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'feedback-issue-title-group';

      const stateTag = document.createElement('span');
      stateTag.className = state === 'closed' ? 'tag tag-emerald' : 'tag tag-brass';
      stateTag.textContent = state === 'closed' ? '✅ Behoben' : '🟢 Offen';

      const numTag = document.createElement('span');
      numTag.className = 'tag tag-ivory';
      numTag.textContent = `#${entry.number}`;

      const titleEl = document.createElement('span');
      titleEl.className = 'feedback-issue-title';
      titleEl.textContent = title;

      titleGroup.append(stateTag, numTag, titleEl);

      const ghBtn = document.createElement('button');
      ghBtn.type = 'button';
      ghBtn.className = 'btn btn-ivory btn-sm';
      ghBtn.textContent = 'GitHub ↗';
      ghBtn.addEventListener('click', () => openExternalGitHubUrl(url));

      head.append(titleGroup, ghBtn);
      card.appendChild(head);

      const thread = document.createElement('div');
      thread.className = 'feedback-thread';

      if (comments.length === 0) {
        const waitNote = document.createElement('div');
        waitNote.className = 'feedback-reply-note';
        waitNote.textContent = remote
          ? 'Deine Meldung ist eingegangen – sobald eine Antwort vorliegt, erscheint sie hier.'
          : 'Lade aktuellen Status…';
        thread.appendChild(waitNote);
      } else {
        for (const msg of comments) {
          const msgBox = document.createElement('div');
          msgBox.className = `feedback-msg ${msg.role === 'player' ? 'role-player' : 'role-support'}`;

          const metaRow = document.createElement('div');
          metaRow.className = 'feedback-msg-meta';
          const who = document.createElement('span');
          who.textContent = msg.role === 'player' ? '👤 Du' : '🛠️ Support';
          const when = document.createElement('span');
          when.textContent = formatFeedbackTime(msg.createdAt);
          metaRow.append(who, when);

          const bodyEl = document.createElement('div');
          bodyEl.textContent = msg.body;

          msgBox.append(metaRow, bodyEl);
          thread.appendChild(msgBox);
        }
      }
      card.appendChild(thread);

      if (hasWebhook && entry.replyToken) {
        const replyForm = document.createElement('form');
        replyForm.className = 'feedback-reply-form';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'feedback-reply-input';
        input.maxLength = FEEDBACK_REPLY_MAX;
        input.placeholder = 'Rückfrage oder Ergänzung direkt im Spiel senden…';
        input.autocomplete = 'off';

        const sendBtn = document.createElement('button');
        sendBtn.type = 'submit';
        sendBtn.className = 'btn btn-emerald btn-sm';
        sendBtn.textContent = 'Antworten';

        replyForm.append(input, sendBtn);
        replyForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const now = Date.now();
          if (now - lastReplySentAt < FEEDBACK_REPLY_COOLDOWN_MS) {
            const waitSec = Math.ceil((FEEDBACK_REPLY_COOLDOWN_MS - (now - lastReplySentAt)) / 1000);
            setInboxStatus('err', `Bitte warte noch ${waitSec} Sekunden vor der nächsten Antwort.`);
            return;
          }
          sendBtn.disabled = true;
          input.disabled = true;
          setInboxStatus('info', `Sende Antwort zu Meldung #${entry.number}…`);
          const res = await replyToTrackedIssue({
            issueNumber: entry.number,
            replyToken: entry.replyToken,
            message: input.value,
          });
          sendBtn.disabled = false;
          input.disabled = false;
          if (!res.ok) {
            setInboxStatus('err', res.error || 'Antwort fehlgeschlagen.');
            return;
          }
          lastReplySentAt = Date.now();
          input.value = '';
          setInboxStatus('ok', `Antwort zu #${entry.number} wurde gesendet!`);
          showToast(`Antwort zu Meldung #${entry.number} gesendet!`, '#15803d');
          if (remote) {
            remote.comments.push(res.comment);
            renderFeedbackInbox(cachedRemoteIssues);
          } else {
            refreshFeedbackInbox({ markSeen: true });
          }
        });
        card.appendChild(replyForm);
      }

      el.feedbackInboxList.appendChild(card);
    }
  }

  async function refreshFeedbackInbox({ markSeen = true } = {}) {
    if (feedbackInboxLoading) return;
    const tracked = loadTrackedIssues();
    updateFeedbackBadges();
    renderFeedbackInbox(cachedRemoteIssues);
    if (tracked.length === 0) {
      setInboxStatus('', '');
      return;
    }

    feedbackInboxLoading = true;
    if (el.btnFeedbackRefresh) el.btnFeedbackRefresh.disabled = true;
    setInboxStatus('info', 'Prüfe Status & Antworten…');

    const res = await fetchTrackedIssuesStatus(tracked);
    feedbackInboxLoading = false;
    if (el.btnFeedbackRefresh) el.btnFeedbackRefresh.disabled = false;

    if (!res.ok) {
      setInboxStatus('err', res.error || 'Status konnte nicht geladen werden.');
      return;
    }

    cachedRemoteIssues = res.issues;
    if (markSeen) {
      markTrackedIssuesSeen(cachedRemoteIssues);
      updateFeedbackBadges(0);
    } else {
      updateFeedbackBadges(countUnreadFeedbackUpdates(tracked, cachedRemoteIssues));
    }
    setInboxStatus('', '');
    renderFeedbackInbox(cachedRemoteIssues);
  }

  function setFeedbackTab(tabName) {
    feedbackActiveTab = tabName === 'inbox' ? 'inbox' : 'new';
    const isInbox = feedbackActiveTab === 'inbox';
    el.tabFeedbackNew?.classList.toggle('active', !isInbox);
    el.tabFeedbackNew?.setAttribute('aria-selected', String(!isInbox));
    el.tabFeedbackInbox?.classList.toggle('active', isInbox);
    el.tabFeedbackInbox?.setAttribute('aria-selected', String(isInbox));
    el.feedbackPaneNew?.classList.toggle('hidden', isInbox);
    el.feedbackPaneInbox?.classList.toggle('hidden', !isInbox);
    if (isInbox) {
      refreshFeedbackInbox({ markSeen: true });
    } else {
      window.setTimeout(() => el.feedbackTitle?.focus(), 40);
    }
  }

  function setFeedbackStatus(kind, message, issueUrl = '', { showInboxShortcut = false } = {}) {
    el.feedbackStatus.className = `feedback-status ${kind}`;
    el.feedbackStatus.textContent = '';
    const line = document.createElement('span');
    line.textContent = message;
    el.feedbackStatus.appendChild(line);

    if (issueUrl || showInboxShortcut) {
      const row = document.createElement('div');
      row.className = 'feedback-status-actions';
      if (showInboxShortcut) {
        const inboxBtn = document.createElement('button');
        inboxBtn.type = 'button';
        inboxBtn.className = 'btn btn-emerald btn-sm';
        inboxBtn.textContent = '📬 In „Meine Meldungen“ ansehen';
        inboxBtn.addEventListener('click', () => setFeedbackTab('inbox'));
        row.appendChild(inboxBtn);
      }
      if (issueUrl) {
        const linkBtn = document.createElement('button');
        linkBtn.type = 'button';
        linkBtn.className = 'btn btn-ivory btn-sm feedback-issue-link';
        linkBtn.textContent = 'GitHub Issue im Browser öffnen ↗';
        linkBtn.addEventListener('click', () => {
          openExternalGitHubUrl(issueUrl);
        });
        row.appendChild(linkBtn);
      }
      el.feedbackStatus.appendChild(row);
    }
    el.feedbackStatus.classList.remove('hidden');
  }

  function syncFeedbackModeUI() {
    const hasWebhook = Boolean(getConfiguredWebhookUrl());
    el.feedbackModeNote.textContent = hasWebhook
      ? 'Dein Feedback wird direkt an das Entwicklerteam übermittelt – Antworten erscheinen unter „Meine Meldungen“.'
      : 'Beim Absenden öffnet sich dein vorausgefülltes GitHub Issue im Browser.';
    el.btnFeedbackSubmit.textContent = hasWebhook
      ? 'Feedback absenden'
      : 'GitHub Issue öffnen';
  }

  function openFeedback() {
    feedbackOpen = true;
    syncFeedbackModeUI();
    updateFeedbackBadges();
    el.feedbackStatus.classList.add('hidden');
    el.btnFeedbackGithubDirect.classList.add('hidden');
    lastFallbackIssueUrl = '';
    el.feedbackCharCount.textContent = `${el.feedbackDesc.value.length} / ${FEEDBACK_DESC_MAX}`;
    el.overlayFeedback.classList.remove('hidden');
    syncPauseSubModalVisibility();
    setFeedbackTab(feedbackUnreadCount > 0 ? 'inbox' : 'new');
  }

  function closeFeedback() {
    feedbackOpen = false;
    el.overlayFeedback.classList.add('hidden');
    syncPauseSubModalVisibility();
  }

  el.tabFeedbackNew?.addEventListener('click', () => setFeedbackTab('new'));
  el.tabFeedbackInbox?.addEventListener('click', () => setFeedbackTab('inbox'));
  el.btnFeedbackRefresh?.addEventListener('click', () => refreshFeedbackInbox({ markSeen: true }));

  // Stiller Hintergrund-Check auf Antworten für eigene Meldungen (nur wenn welche gespeichert sind)
  function runFeedbackUpdateCheck() {
    const tracked = loadTrackedIssues();
    updateFeedbackBadges(0);
    if (tracked.length === 0) return;
    fetchTrackedIssuesStatus(tracked)
      .then((res) => {
        if (!res?.ok) return;
        cachedRemoteIssues = res.issues;
        const unread = countUnreadFeedbackUpdates(tracked, cachedRemoteIssues);
        updateFeedbackBadges(unread);
      })
      .catch(() => {
        // Offline still ignorieren
      });
  }
  runFeedbackUpdateCheck();

  for (const catBtn of el.feedbackCatBtns) {
    catBtn.addEventListener('click', () => {
      feedbackCategory = catBtn.dataset.feedbackCat || 'bug';
      for (const b of el.feedbackCatBtns) {
        b.classList.toggle('active', b === catBtn);
      }
    });
  }

  el.feedbackDesc.addEventListener('input', () => {
    el.feedbackCharCount.textContent = `${el.feedbackDesc.value.length} / ${FEEDBACK_DESC_MAX}`;
  });

  el.btnFeedbackGithubDirect.addEventListener('click', () => {
    if (lastFallbackIssueUrl) {
      openExternalGitHubUrl(lastFallbackIssueUrl);
    }
  });

  el.feedbackForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (feedbackSubmitting) return;

    const hasWebhook = Boolean(getConfiguredWebhookUrl());
    const now = Date.now();
    if (hasWebhook && now - lastFeedbackSentAt < FEEDBACK_COOLDOWN_MS) {
      const waitSec = Math.ceil((FEEDBACK_COOLDOWN_MS - (now - lastFeedbackSentAt)) / 1000);
      setFeedbackStatus('err', `Bitte warte noch ${waitSec} Sekunden vor der nächsten Meldung.`);
      return;
    }

    feedbackSubmitting = true;
    el.btnFeedbackSubmit.disabled = true;
    el.btnFeedbackGithubDirect.classList.add('hidden');
    if (hasWebhook) {
      setFeedbackStatus('info', 'Feedback wird gesendet…');
    }

    const techInfo = collectAnonymousTechInfo({
      theme: gameState.meta.theme || 'dark',
      highQuality: gameState.meta.highQuality,
    });

    const result = await submitFeedback({
      category: feedbackCategory,
      title: el.feedbackTitle.value,
      description: el.feedbackDesc.value,
      includeTechInfo: Boolean(el.feedbackIncludeTech.checked),
      techInfo,
    });

    feedbackSubmitting = false;
    el.btnFeedbackSubmit.disabled = false;

    if (!result.ok) {
      lastFallbackIssueUrl = result.fallbackUrl || '';
      setFeedbackStatus('err', result.error || 'Senden fehlgeschlagen.');
      if (lastFallbackIssueUrl) {
        el.btnFeedbackGithubDirect.textContent = 'Trotzdem auf GitHub öffnen ↗';
        el.btnFeedbackGithubDirect.classList.remove('hidden');
      }
      return;
    }

    lastFeedbackSentAt = Date.now();
    if (result.mode === 'webhook') {
      const savedTitle = result.issueTitle || el.feedbackTitle.value.trim();
      if (result.issueNumber) {
        saveTrackedIssue({
          number: result.issueNumber,
          title: savedTitle,
          category: feedbackCategory,
          issueUrl: result.issueUrl,
          replyToken: result.replyToken,
        });
        updateFeedbackBadges();
      }
      el.feedbackTitle.value = '';
      el.feedbackDesc.value = '';
      el.feedbackCharCount.textContent = `0 / ${FEEDBACK_DESC_MAX}`;
      const numLabel = result.issueNumber ? ` (#${result.issueNumber})` : '';
      setFeedbackStatus(
        'ok',
        `Vielen Dank! Deine Meldung${numLabel} wurde gesendet – Status & Antworten erscheinen unter „Meine Meldungen“.`,
        result.issueUrl,
        { showInboxShortcut: Boolean(result.issueNumber) },
      );
      showToast(`Feedback${numLabel} erfolgreich gesendet!`, '#15803d');
    } else {
      lastFallbackIssueUrl = result.issueUrl;
      openExternalGitHubUrl(result.issueUrl);
      setFeedbackStatus(
        'ok',
        'Vorausgefülltes GitHub Issue vorbereitet! Falls dein Browser den Tab nicht automatisch geöffnet hat, nutze den Button unten:',
        result.issueUrl,
      );
    }
  });

  function showToast(message, borderColor = '#14422f') {
    const node = document.createElement('div');
    node.className = 'toast';
    node.style.borderLeftColor = borderColor;
    node.textContent = message;
    el.toastContainer.appendChild(node);
    window.setTimeout(() => {
      node.remove();
    }, 3400);
  }

  let titleTipsList = [];
  let titleTipIdx = 0;
  let titleTipIntervalId = null;

  function renderCurrentTitleTip() {
    if (!el.titleTipText || titleTipsList.length === 0) return;
    el.titleTipText.textContent = titleTipsList[titleTipIdx % titleTipsList.length];
  }

  function advanceTitleTip() {
    if (titleTipsList.length <= 1) return;
    titleTipIdx = (titleTipIdx + 1) % titleTipsList.length;
    renderCurrentTitleTip();
  }

  function setTitleTips(tips, initialIndex = 0) {
    titleTipsList = Array.isArray(tips) ? tips.filter(Boolean) : [];
    titleTipIdx = initialIndex >= 0 && initialIndex < titleTipsList.length ? initialIndex : 0;
    renderCurrentTitleTip();
    if (titleTipIntervalId) {
      window.clearInterval(titleTipIntervalId);
    }
    if (titleTipsList.length > 1) {
      titleTipIntervalId = window.setInterval(() => {
        if (gameState.phase === 'title') {
          advanceTitleTip();
        }
      }, 6500);
    }
  }

  el.titleTipBox?.addEventListener('click', () => advanceTitleTip());
  el.titleTipBox?.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      advanceTitleTip();
    }
  });

  // Schlanker, nicht-blockierender GitHub-Release-Check für das Hauptmenü (Desktop & Web)
  let pendingUpdateUrl = '';
  el.btnTitleUpdateOpen?.addEventListener('click', () => {
    if (!pendingUpdateUrl) return;
    openExternalGitHubUrl(pendingUpdateUrl);
  });
  el.btnTitleUpdateDismiss?.addEventListener('click', () => {
    el.titleUpdateBanner?.classList.add('hidden');
  });

  function runUpdateCheck() {
    if (!el.titleUpdateBanner) return;
    checkForAppUpdate()
      .then((res) => {
        if (!res?.hasUpdate || !res.releaseUrl) return;
        pendingUpdateUrl = res.releaseUrl;
        const isDesktop = Boolean(window.desktopApp?.isElectron);
        el.titleUpdateTitle.textContent = `🆕 Update v${res.displayLatest} verfügbar`;
        el.titleUpdateSub.textContent = isDesktop
          ? `Installiert: v${res.displayCurrent} · Neues Release auf GitHub`
          : `Geladen: v${res.displayCurrent} · Neues Release live auf GitHub`;
        el.btnTitleUpdateOpen.textContent = isDesktop ? 'Download ↗' : 'Release ↗';
        el.titleUpdateBanner.classList.remove('hidden');
      })
      .catch(() => {
        // Offline / Rate-Limit still ignorieren
      });
  }
  runUpdateCheck();

  function setLoadingProgress(pct, statusText, tipText = null) {
    el.loadingBarFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    if (statusText) el.loadingStatus.textContent = statusText;
    if (tipText) el.loadingTip.textContent = tipText;
  }

  function hideLoadingScreen() {
    el.loadingScreen.classList.add('fade-out');
    window.setTimeout(() => {
      el.loadingScreen.classList.add('hidden');
    }, 460);
  }

  function openHowto() {
    howtoOpen = true;
    el.overlayHowto.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeHowto() {
    howtoOpen = false;
    el.overlayHowto.classList.add('hidden');
    syncPauseSubModalVisibility();
  }

  function openSettings() {
    settingsOpen = true;
    renderSettingsModal();
    el.overlaySettings.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeSettings() {
    settingsOpen = false;
    el.overlaySettings.classList.add('hidden');
    syncPauseSubModalVisibility();
  }

  function disarmConfirmButtons() {
    if (resetConfirmTimerId) {
      window.clearTimeout(resetConfirmTimerId);
      resetConfirmTimerId = null;
    }
    resetConfirmArmed = false;
    el.btnResetSave.textContent = 'Spielstand zurücksetzen';
    el.btnPrestigeReset.textContent = 'Spielstand löschen';
    el.btnTitleReset.textContent = 'Spielstand löschen';

    if (menuConfirmTimerId) {
      window.clearTimeout(menuConfirmTimerId);
      menuConfirmTimerId = null;
    }
    menuConfirmArmed = false;
    el.btnPauseMainmenu.textContent = 'Zurück ins Hauptmenü';
  }

  function handleResetButtonClick(btn) {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      btn.textContent = 'Wirklich alles löschen? Nochmal klicken!';
      if (resetConfirmTimerId) window.clearTimeout(resetConfirmTimerId);
      resetConfirmTimerId = window.setTimeout(() => {
        resetConfirmTimerId = null;
        resetConfirmArmed = false;
        el.btnResetSave.textContent = 'Spielstand zurücksetzen';
        el.btnPrestigeReset.textContent = 'Spielstand löschen';
        el.btnTitleReset.textContent = 'Spielstand löschen';
      }, 4500);
      return;
    }
    disarmConfirmButtons();
    onResetSave();
  }

  function handlePauseMainmenuClick() {
    if (!menuConfirmArmed) {
      menuConfirmArmed = true;
      const runKk = calculateKronkorken(gameState.run?.runSpent ?? 0);
      el.btnPauseMainmenu.textContent =
        runKk > 0
          ? `Run abbrechen (+${formatInteger(runKk)} KK verfallen)? Nochmal klicken!`
          : 'Laufenden Run wirklich abbrechen? Nochmal klicken!';
      if (menuConfirmTimerId) window.clearTimeout(menuConfirmTimerId);
      menuConfirmTimerId = window.setTimeout(() => {
        menuConfirmTimerId = null;
        menuConfirmArmed = false;
        el.btnPauseMainmenu.textContent = 'Zurück ins Hauptmenü';
      }, 4500);
      return;
    }
    disarmConfirmButtons();
    onReturnToMainMenu();
  }

  function cancelSlotSpin() {
    if (slotSpinIntervalId) {
      window.clearInterval(slotSpinIntervalId);
      slotSpinIntervalId = null;
    }
    if (slotSpinTimeoutId) {
      window.clearTimeout(slotSpinTimeoutId);
      slotSpinTimeoutId = null;
    }
    slotSpinning = false;
    el.slotReels.forEach((r) => r.classList.remove('spinning'));
  }

  // Event-Bindings
  el.btnStartGame.addEventListener('click', onStartRun);
  el.btnTitleIntro.addEventListener('click', onReplayIntro);
  el.btnSkipCutscene.addEventListener('click', onSkipCutscene);
  el.btnTitlePrestige.addEventListener('click', onOpenTitlePrestige);
  el.btnTitleSettings.addEventListener('click', openSettings);
  el.btnPauseSettings.addEventListener('click', openSettings);
  el.btnCloseSettings.addEventListener('click', closeSettings);
  el.btnTitleHowto.addEventListener('click', openHowto);
  el.btnPauseHowto.addEventListener('click', openHowto);
  el.btnCloseHowto.addEventListener('click', closeHowto);
  el.btnTitleCredits.addEventListener('click', openCredits);
  el.btnPauseCredits.addEventListener('click', openCredits);
  el.btnCloseCredits.addEventListener('click', closeCredits);
  el.btnTitleFeedback.addEventListener('click', openFeedback);
  el.btnPauseFeedback.addEventListener('click', openFeedback);
  el.btnCloseFeedback.addEventListener('click', closeFeedback);
  el.btnTitleReset.addEventListener('click', () => handleResetButtonClick(el.btnTitleReset));
  el.btnTitleQuit.addEventListener('click', () => onQuitApp?.());
  el.btnCloseUpgrades.addEventListener('click', onCloseUpgrades);
  el.btnResume.addEventListener('click', onResume);
  el.btnPauseMainmenu.addEventListener('click', handlePauseMainmenuClick);
  el.btnPrestigeMainmenu.addEventListener('click', onReturnToMainMenu);
  el.btnEarlyPrestige.addEventListener('click', onEarlyPrestige);
  el.btnResetSave.addEventListener('click', () => handleResetButtonClick(el.btnResetSave));
  el.btnPrestigeReset.addEventListener('click', () => handleResetButtonClick(el.btnPrestigeReset));
  el.btnNextRun.addEventListener('click', onStartRun);
  el.btnRespecKk.addEventListener('click', () => {
    onRespecKronkorken();
    renderPrestigeModal();
  });
  el.btnInspBuy.addEventListener('click', () => {
    if (selectedSkillId) {
      onBuyPermUpgrade(selectedSkillId);
      renderPrestigeModal();
    }
  });
  el.btnInspBuyMax?.addEventListener('click', () => {
    if (selectedSkillId) {
      onBuyMaxPermUpgrade?.(selectedSkillId);
      renderPrestigeModal();
    }
  });
  el.btnVictoryEndless.addEventListener('click', onContinueEndless);
  el.btnVictoryPrestige.addEventListener('click', onVictoryPrestige);

  // Klick auf den abgedunkelten Overlay-Hintergrund schließt schließbare Menüs sauber
  el.overlayHowto.addEventListener('click', (e) => {
    if (e.target === el.overlayHowto) closeHowto();
  });
  el.overlaySettings.addEventListener('click', (e) => {
    if (e.target === el.overlaySettings) closeSettings();
  });
  el.overlayCredits.addEventListener('click', (e) => {
    if (e.target === el.overlayCredits) closeCredits();
  });
  el.overlayFeedback.addEventListener('click', (e) => {
    if (e.target === el.overlayFeedback) closeFeedback();
  });
  el.overlayPause.addEventListener('click', (e) => {
    if (e.target === el.overlayPause) onResume();
  });
  el.overlaySlot.addEventListener('click', (e) => {
    if (e.target === el.overlaySlot && !slotSpinning) {
      cancelSlotSpin();
      onCloseSlotmachine();
    }
  });
  el.overlayPrestige.addEventListener('click', (e) => {
    if (e.target !== el.overlayPrestige) return;
    if (gameState.phase === 'upgrades') {
      onCloseUpgrades();
    } else if (gameState.phase === 'prestige' && gameState.skilltreeContext === 'title') {
      onReturnToMainMenu();
    }
  });

  // Settings sliders & toggles
  el.settingVolume.addEventListener('input', () => {
    const pct = Number(el.settingVolume.value);
    el.settingVolumeVal.textContent = `${pct} %`;
    onVolumeChange(pct / 100);
    el.btnSettingsMute.textContent = gameState.meta.muted ? 'Sound: Aus' : 'Sound: An';
  });
  el.settingSens.addEventListener('input', () => {
    const pct = Number(el.settingSens.value);
    el.settingSensVal.textContent = `${pct} %`;
    onSensitivityChange(pct / 100);
  });
  el.btnSettingsMute.addEventListener('click', () => {
    onToggleMute();
    renderSettingsModal();
  });
  el.btnSettingsGraphics.addEventListener('click', () => {
    onToggleGraphics();
    renderSettingsModal();
  });

  for (const btn of document.querySelectorAll('.theme-opt-btn')) {
    btn.addEventListener('click', () => {
      const nextTheme = btn.dataset.themeOpt;
      onThemeChange?.(nextTheme);
      applyTheme(nextTheme);
      renderSettingsModal();
    });
  }

  for (const btn of document.querySelectorAll('.fps-opt-btn')) {
    btn.addEventListener('click', () => {
      const nextFps = Number(btn.dataset.fpsOpt);
      onFpsLimitChange?.(nextFps);
      renderSettingsModal();
    });
  }

  // Geheime Slotmachine Buttons
  el.btnCloseSlot.addEventListener('click', () => {
    cancelSlotSpin();
    onCloseSlotmachine();
  });
  for (const btn of document.querySelectorAll('.slot-bet-btn')) {
    btn.addEventListener('click', () => {
      slotBetFraction = Number(btn.dataset.frac) || 0.25;
      for (const b of document.querySelectorAll('.slot-bet-btn')) {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.classList.toggle('btn-brass', active);
        b.classList.toggle('btn-ivory', !active);
      }
      renderSlotmachineModal();
    });
  }
  el.btnSpinSlot.addEventListener('click', () => {
    if (slotSpinning) return;
    const res = onSpinSlotmachine(slotBetFraction);
    if (!res || !res.ok) {
      renderSlotmachineModal();
      return;
    }
    slotSpinning = true;
    el.btnSpinSlot.disabled = true;
    el.slotResultBanner.textContent = 'Walzen drehen sich…';
    const symbols = ['🪙', '🥤', '7️⃣', '🍋'];
    el.slotReels.forEach((r) => r.classList.add('spinning'));
    if (slotSpinIntervalId) window.clearInterval(slotSpinIntervalId);
    slotSpinIntervalId = window.setInterval(() => {
      el.slotReels.forEach((r) => {
        r.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      });
    }, 85);

    if (slotSpinTimeoutId) window.clearTimeout(slotSpinTimeoutId);
    slotSpinTimeoutId = window.setTimeout(() => {
      slotSpinTimeoutId = null;
      if (slotSpinIntervalId) {
        window.clearInterval(slotSpinIntervalId);
        slotSpinIntervalId = null;
      }
      el.slotReels.forEach((r, i) => {
        r.classList.remove('spinning');
        r.textContent = res.outcome.reels[i];
      });
      slotSpinning = false;
      el.slotResultBanner.textContent = '';
      if (res.outcome.cashbackMult === 0) {
        el.slotResultBanner.appendChild(
          document.createTextNode(`${res.outcome.label} – Einsatz (`),
        );
        el.slotResultBanner.appendChild(document.createTextNode(formatAmountNumber(res.bet)));
        el.slotResultBanner.appendChild(createUESymbolSpan());
        el.slotResultBanner.appendChild(document.createTextNode(') leider weg!'));
      } else {
        el.slotResultBanner.appendChild(
          document.createTextNode(`${res.outcome.label} +`),
        );
        el.slotResultBanner.appendChild(
          document.createTextNode(formatAmountNumber(res.cashbackWon)),
        );
        el.slotResultBanner.appendChild(createUESymbolSpan());
        if (res.kronkorkenWon > 0) {
          el.slotResultBanner.appendChild(document.createTextNode(`  •  +${res.kronkorkenWon} `));
          el.slotResultBanner.appendChild(createKronkorkenSVG());
        } else if (res.capReached) {
          el.slotResultBanner.appendChild(
            document.createTextNode('  •  (Kronkorken-Run-Limit erreicht)'),
          );
        }
      }
      renderSlotmachineModal();
    }, 680);
  });

  function renderSlotmachineModal() {
    const { meta, run } = gameState;
    setMoney(el.slotCashbackValue, meta.cashback);
    const spinsLeft = Math.max(0, SLOT_MAX_SPINS_PER_RUN - (run.slotSpins ?? 0));
    const bet = Math.max(SLOT_MIN_BET, Math.floor(meta.cashback * slotBetFraction));
    const canAfford = spinsLeft > 0 && meta.cashback >= SLOT_MIN_BET && !slotSpinning;
    setMoney(el.slotBetPreview, bet, {
      prefix: `Spins: ${spinsLeft}/${SLOT_MAX_SPINS_PER_RUN} • Einsatz: `,
    });
    el.btnSpinSlot.disabled = !canAfford;
    if (spinsLeft <= 0) {
      el.btnSpinSlot.textContent = 'Run-Limit erreicht (nächster Run!)';
    } else if (meta.cashback < SLOT_MIN_BET) {
      el.btnSpinSlot.textContent = `Mind. ${formatAmountNumber(SLOT_MIN_BET)} Cashback nötig`;
    } else {
      el.btnSpinSlot.textContent = 'Hebel ziehen!';
    }
  }

  function renderSettingsModal() {
    const { meta } = gameState;
    const volPct = Math.round((meta.volume ?? 0.75) * 100);
    const sensPct = Math.round((meta.mouseSensitivity ?? 1.0) * 100);
    el.settingVolume.value = String(volPct);
    el.settingVolumeVal.textContent = `${volPct} %`;
    el.settingSens.value = String(sensPct);
    el.settingSensVal.textContent = `${sensPct} %`;
    el.btnSettingsMute.textContent = meta.muted ? 'Sound: Aus' : 'Sound: An';
    el.btnSettingsGraphics.textContent = meta.highQuality
      ? 'Grafik: Hoch (Bloom & Schatten)'
      : 'Grafik: Leistung';

    const themeLabels = { dark: 'Dunkel', light: 'Hell', system: 'System' };
    const curTheme = meta.theme || 'dark';
    el.settingThemeVal.textContent = themeLabels[curTheme] ?? 'Dunkel';
    for (const btn of document.querySelectorAll('.theme-opt-btn')) {
      const active = btn.dataset.themeOpt === curTheme;
      btn.classList.toggle('btn-emerald', active);
      btn.classList.toggle('btn-ivory', !active);
    }

    const curFps = meta.fpsLimit === 30 || meta.fpsLimit === 0 ? meta.fpsLimit : 60;
    if (el.settingFpsVal) {
      el.settingFpsVal.textContent =
        curFps === 0 ? 'Unbegrenzt (Display-Hz)' : curFps === 30 ? '30 FPS (Akku-Sparmodus)' : '60 FPS (Empfohlen)';
    }
    for (const btn of document.querySelectorAll('.fps-opt-btn')) {
      const active = Number(btn.dataset.fpsOpt) === curFps;
      btn.classList.toggle('btn-emerald', active);
      btn.classList.toggle('btn-ivory', !active);
    }

    // Bot-Namen-Editor: Bot #1 ist IMMER gesperrt auf „Thomas“!
    const countToShow = Math.max(6, Math.min(DEFAULT_BOT_NAMES.length, (meta.permUpgrades.bots || 0) + 4));
    el.settingsBotNamesList.textContent = '';

    for (let i = 0; i < countToShow; i++) {
      const row = document.createElement('div');
      row.className = 'bot-name-row';

      const label = document.createElement('label');
      label.htmlFor = `bot-name-input-${i}`;
      label.textContent = i === 0 ? '🔒 #1' : `Bot #${i + 1}`;

      const input = document.createElement('input');
      input.id = `bot-name-input-${i}`;
      input.type = 'text';
      input.maxLength = 20;

      if (i === 0) {
        input.value = LOCKED_FIRST_BOT_NAME;
        input.disabled = true;
        input.title = 'Thomas ist der feste Teamleiter deiner Crew.';
      } else {
        input.value = meta.botNames[i] ?? DEFAULT_BOT_NAMES[i];
        input.placeholder = DEFAULT_BOT_NAMES[i];
        input.addEventListener('keydown', (ev) => {
          ev.stopPropagation();
          if (ev.key === 'Enter' || ev.key === 'Escape') input.blur();
        });
        input.addEventListener('change', () => {
          onBotNameChange(i, input.value);
          input.value = gameState.meta.botNames[i];
        });
      }

      row.append(label, input);
      el.settingsBotNamesList.appendChild(row);
    }
  }

  function getPermUpgradePreviewText(key) {
    const { meta, run } = gameState;
    const perm = meta.permUpgrades;
    const def = PERM_UPGRADES[key];
    const level = perm[key] ?? 0;
    const isMax = level >= def.maxLevel;

    if (key === 'autoInteract') {
      return isMax
        ? 'Aktiv: Automatisches Aufnehmen & Ausgeben'
        : 'Manuell [F] → Vollautomatisch im Zonen-Radius';
    }
    if (key === 'mobileBanking') {
      return isMax
        ? 'Aktiv: Skilltree ([Tab]/[U]) & [1]–[5] überall nutzbar'
        : 'Nur am Van-Terminal → Überall in der Mall nutzbar';
    }
    if (key === 'goldCaseDrops') {
      return isMax
        ? 'Aktiv: Goldkoffer alle 20–30 s (10 s lang 5× Tempo)'
        : 'Aus → Goldkoffer am Van (10 s lang 5× Ausgabetempo)';
    }
    if (key === 'turboSkill') {
      return isMax
        ? 'Aktiv: [Q] gibt 6 s lang 3× Kassier-Tempo (25 s CD)'
        : 'Aus → Aktive [Q]-Taste (6 s 3× Tempo, 25 s Cooldown)';
    }
    if (key === 'billSize') {
      const curStyle = getBillStyle(level);
      const curMult = getBillValueMultiplier(perm);
      if (isMax) {
        return `${curStyle.name} (×${formatInteger(curMult)} – MAX)`;
      }
      const nxtStyle = getBillStyle(level + 1);
      return `${curStyle.name} (×${formatInteger(curMult)}) → ${nxtStyle.name} (×${formatInteger(curMult * 2)})`;
    }
    if (key === 'policeDelay') {
      const curSec = getRunDuration(perm);
      return isMax
        ? `${curSec} Sek. Laufzeit (MAX)`
        : `${curSec} Sek. → ${curSec + POLICE_DELAY_PER_LEVEL} Sek.`;
    }
    if (key === 'capacity') {
      const cur = getMaxCapacity(perm);
      if (isMax) {
        return `Tragekapazität: ${formatAmountNumber(cur)} Huebenthaler (MAX)`;
      }
      const nxt = getMaxCapacity({ ...perm, capacity: level + 1 });
      return `Tragekapazität: ${formatAmountNumber(cur)} → ${formatAmountNumber(nxt)} Huebenthaler`;
    }
    if (key === 'speed') {
      const cur = getWalkSpeed(perm);
      const curFmt = cur.toFixed(1).replace('.', ',');
      if (isMax) return `${curFmt} m/s (MAX)`;
      const nxtFmt = getWalkSpeed({ ...perm, speed: level + 1 }).toFixed(1).replace('.', ',');
      return `${curFmt} m/s → ${nxtFmt} m/s`;
    }
    if (key === 'checkout') {
      const cur = getCheckoutMultiplier(perm);
      const curFmt = cur.toFixed(2).replace('.', ',');
      if (isMax) return `Kassier-Multiplikator: ×${curFmt} (MAX)`;
      const nxtFmt = getCheckoutMultiplier({ ...perm, checkout: level + 1 }).toFixed(2).replace('.', ',');
      return `Kassier-Multiplikator: ×${curFmt} → ×${nxtFmt}`;
    }
    if (key === 'pickup') {
      const cur = getPickupRate(perm);
      if (isMax) return `Aufhebe-Tempo: ${formatAmountNumber(cur)}/s (MAX)`;
      const nxt = getPickupRate({ ...perm, pickup: level + 1 });
      return `Aufhebe-Tempo: ${formatAmountNumber(cur)}/s → ${formatAmountNumber(nxt)}/s`;
    }
    if (key === 'automation') {
      const effLv = getEffectiveAutomationLevel(perm);
      const curStats = getAutomationStats(perm, run.runSpent);
      const shopRef = curStats.targetShop?.shortName || 'Top-Laden';
      if (isMax) {
        return `Vollautomatik (an ${shopRef}): ${formatAmountNumber(curStats.throughputPerSec)}/s (MAX)`;
      }
      const nxtStats = getAutomationStats({ ...perm, automation: level + 1 }, run.runSpent);
      if (effLv === 0) {
        return `Handarbeit → EG-Bänder-Einwurf (${formatAmountNumber(nxtStats.beltUnloadRate)}/s an ${nxtStats.targetShop.shortName})`;
      }
      if (effLv === 1) {
        return `EG-Bänder → + 1.-OG-Aufzug (${formatAmountNumber(nxtStats.autoUnloadRate)}/s an ${nxtStats.targetShop.shortName})`;
      }
      if (effLv === 2) {
        return `Teilautomatik → Vollautomatik ab Van (${formatAmountNumber(nxtStats.throughputPerSec)}/s an ${nxtStats.targetShop.shortName})`;
      }
      return `Vollautomatik (${shopRef}): ${formatAmountNumber(curStats.throughputPerSec)}/s → ${formatAmountNumber(nxtStats.throughputPerSec)}/s`;
    }
    if (key === 'bots') {
      const nextCount = level + 1;
      const curLabel = level === 1 ? '1 Bot' : `${level} Bots`;
      const nextLabel = nextCount === 1 ? '1 Bot' : `${nextCount} Bots`;
      return isMax
        ? `${level} aktive Bots (MAX)`
        : `${curLabel} → ${nextLabel} (nächster: ${meta.botNames[level] ?? `Bot ${nextCount}`})`;
    }
    if (key === 'logisticsSpeed') {
      const curFmt = getLogisticsSpeedMultiplier(perm).toFixed(2).replace('.', ',');
      if (isMax) return `×${curFmt} Tempo (MAX)`;
      const nxtFmt = getLogisticsSpeedMultiplier({ ...perm, logisticsSpeed: level + 1 }).toFixed(2).replace('.', ',');
      return `×${curFmt} Tempo → ×${nxtFmt} Tempo`;
    }
    if (key === 'logisticsCapacity') {
      const curFmt = getLogisticsCapacityMultiplier(perm).toFixed(2).replace('.', ',');
      if (isMax) return `×${curFmt} Kapa (MAX)`;
      const nxtFmt = getLogisticsCapacityMultiplier({ ...perm, logisticsCapacity: level + 1 }).toFixed(2).replace('.', ',');
      return `×${curFmt} Kapa → ×${nxtFmt} Kapa`;
    }
    return '';
  }

  function renderSkillInspector(skillId) {
    const { meta } = gameState;
    const def = PERM_UPGRADES[skillId];
    if (!def) return;
    selectedSkillId = skillId;

    const branch = SKILL_BRANCHES[def.branch];
    const isCashback = def.currency === 'cashback';
    const budget = isCashback ? meta.cashback : meta.kronkorken;
    const level = meta.permUpgrades[skillId] ?? 0;
    const isMax = level >= def.maxLevel;
    const unlocked = isPermUpgradeUnlocked(skillId, meta.permUpgrades);
    const cost = getPermUpgradeCost(skillId, level);
    const affordable = unlocked && !isMax && budget + 1e-6 >= cost;
    const maxInfo =
      unlocked && !isMax && def.maxLevel > 1
        ? calculateMaxAffordableUpgrade(skillId, level, budget)
        : { count: 0, totalCost: 0 };

    const hotkeySuffix = def.hotkey ? ` [${def.hotkey}]` : '';
    el.inspTitle.textContent = `${def.icon} ${def.name}${hotkeySuffix}`;
    el.inspBranch.textContent = branch.label;
    el.inspBranch.style.background = `color-mix(in srgb, ${branch.color} 15%, transparent)`;
    el.inspBranch.style.color = branch.color;

    if (el.inspCurrency) {
      el.inspCurrency.textContent = isCashback ? '🪙 Cashback' : '🍾 Kronkorken';
      el.inspCurrency.className = isCashback ? 'tag tag-brass' : 'tag tag-emerald';
    }

    el.inspLevel.textContent =
      def.maxLevel === 1
        ? level >= 1
          ? 'Freigeschaltet'
          : 'Lv. 0 / 1'
        : `Lv. ${level}${isMax ? ' MAX' : ''}`;
    el.inspDesc.textContent = def.effectLabel;

    if (!unlocked && def.parentId) {
      const parentName = PERM_UPGRADES[def.parentId].name;
      el.inspPreview.textContent = `🔒 Voraussetzung: Erst „${parentName}“ freischalten`;
    } else {
      el.inspPreview.textContent = getPermUpgradePreviewText(skillId);
    }

    el.btnInspBuy.disabled = !affordable;
    el.btnInspBuy.__hudCacheKey = null;
    el.btnInspBuy.__moneyNodes = null;
    el.btnInspBuy.__kkTextNode = null;
    el.btnInspBuy.textContent = '';
    if (isMax) {
      el.btnInspBuy.className = 'btn btn-ivory';
      el.btnInspBuy.textContent = def.maxLevel === 1 ? 'Aktiv ✓' : 'Maximum';
    } else if (!unlocked) {
      el.btnInspBuy.className = 'btn btn-ivory';
      el.btnInspBuy.textContent = 'Gesperrt';
    } else if (isCashback) {
      el.btnInspBuy.className = 'btn btn-brass';
      setMoney(el.btnInspBuy, cost, { prefix: '+1 Kaufen (', suffix: ')' });
    } else {
      el.btnInspBuy.className = 'btn btn-emerald kk-inline';
      el.btnInspBuy.appendChild(document.createTextNode(`Kaufen (${formatInteger(cost)} `));
      el.btnInspBuy.appendChild(createKronkorkenSVG());
      el.btnInspBuy.appendChild(document.createTextNode(')'));
    }

    if (el.btnInspBuyMax) {
      const showMax = def.maxLevel > 1 && !isMax && unlocked;
      el.btnInspBuyMax.classList.toggle('hidden', !showMax);
      el.btnInspBuyMax.disabled = !showMax || maxInfo.count <= 0;
      el.btnInspBuyMax.__hudCacheKey = null;
      el.btnInspBuyMax.__moneyNodes = null;
      el.btnInspBuyMax.__kkTextNode = null;
      if (showMax) {
        if (maxInfo.count <= 0) {
          el.btnInspBuyMax.textContent = 'MAX (+0)';
        } else if (isCashback) {
          setMoney(el.btnInspBuyMax, maxInfo.totalCost, {
            prefix: `MAX +${maxInfo.count} (`,
            suffix: ')',
          });
        } else {
          el.btnInspBuyMax.textContent = '';
          el.btnInspBuyMax.appendChild(
            document.createTextNode(`MAX +${maxInfo.count} (${formatInteger(maxInfo.totalCost)} `),
          );
          el.btnInspBuyMax.appendChild(createKronkorkenSVG());
          el.btnInspBuyMax.appendChild(document.createTextNode(')'));
        }
      }
    }

    for (const node of el.skilltreeNodes.querySelectorAll('.skill-node')) {
      node.classList.toggle('selected', node.dataset.skillId === skillId);
    }
  }

  function renderShopsProgressStrip() {
    if (!el.upgShopsStrip) return;
    const { meta, run } = gameState;
    el.upgShopsStrip.textContent = '';
    const buffs = gameState.getBuffs();
    for (const shop of SHOPS) {
      const unlocked = isShopUnlocked(shop, run.runSpent);
      const rate = getShopSpendRate(shop, meta.permUpgrades, buffs);
      const chip = document.createElement('div');
      chip.className = `shop-chip${unlocked ? ' unlocked' : ''}`;
      chip.style.setProperty('--shop-color', shop.color);

      const title = document.createElement('strong');
      title.textContent = `T${shop.tier} ${shop.shortName} (${shop.floorLabel})`;
      const sub = document.createElement('span');
      if (unlocked) {
        setMoney(sub, rate, { suffix: '/s' });
      } else {
        setMoney(sub, shop.unlockThreshold, { prefix: 'Ab ' });
      }
      chip.append(title, sub);
      el.upgShopsStrip.appendChild(chip);
    }
  }

  function renderPrestigeModal() {
    const { meta, run, phase } = gameState;
    const ctx = phase === 'upgrades' ? 'terminal' : (gameState.skilltreeContext || 'police');
    const isTerminalMode = ctx === 'terminal';
    const isTitleMode = ctx === 'title';
    const isVictoryMode = ctx === 'victory';
    const completedRunNo = Math.max(1, meta.runNumber - 1);

    if (el.skilltreeModePill) {
      if (isTerminalMode) {
        el.skilltreeModePill.textContent = 'UPGRADE-TERMINAL (TIMER PAUSIERT)';
        el.skilltreeModePill.className = 'tag tag-brass';
      } else if (isTitleMode) {
        el.skilltreeModePill.textContent = 'HAUPTMENÜ-WERKSTATT';
        el.skilltreeModePill.className = 'tag tag-emerald';
      } else if (isVictoryMode) {
        el.skilltreeModePill.textContent = '50 MILLIARDEN GESCHAFFT! 🏆';
        el.skilltreeModePill.className = 'tag tag-brass';
      } else {
        el.skilltreeModePill.textContent = 'POLIZEI IST EINGETROFFEN';
        el.skilltreeModePill.className = 'tag tag-crimson';
      }
    }
    if (el.skilltreeModalTitle) {
      el.skilltreeModalTitle.textContent = isTerminalMode
        ? 'Upgrade-Terminal & Skilltree'
        : isTitleMode
          ? 'Skilltree'
          : isVictoryMode
            ? 'Sieg-Auswertung & Skilltree'
            : 'Run-Abrechnung & Skilltree';
    }

    el.prestigeRunPill.textContent = isTerminalMode
      ? `RUN #${meta.runNumber} AKTIV`
      : isTitleMode
        ? `BEREIT FÜR RUN #${meta.runNumber}`
        : isVictoryMode
          ? `RUN #${completedRunNo} GEWONNEN`
          : `RUN #${completedRunNo} ABGESCHLOSSEN`;
    setMoney(el.skilltreeCashbackTotal, meta.cashback);
    setKronkorken(el.prestigeKkTotal, meta.kronkorken, { suffix: ' Kronkorken' });

    const showStats = !isTerminalMode && !isTitleMode;
    el.prestigeStatsGrid?.classList.toggle('hidden', !showStats);
    el.skilltreeShopsBox?.classList.toggle('hidden', !isTerminalMode);
    el.skilltreeFooterTerminal?.classList.toggle('hidden', !isTerminalMode);
    el.skilltreeFooterPrestige?.classList.toggle('hidden', isTerminalMode);

    if (isTerminalMode) {
      renderShopsProgressStrip();
    } else {
      if (showStats) {
        setMoney(el.prestigeRunSpent, run.runSpent);
        setKronkorken(el.prestigeKkEarned, run.lastKronkorkenEarned, { prefix: '+' });
        setMoney(el.prestigeBestRun, meta.bestRunSpent);
        setMoney(el.prestigeBotSpent, (run.botSpent ?? 0) + (run.automationSpent ?? 0));
      }
      el.btnNextRun.textContent = `Run #${meta.runNumber} starten`;
      el.btnPrestigeMainmenu.textContent = isTitleMode ? 'Zurück ins Hauptmenü' : 'Hauptmenü';
    }

    const invested = calculateTotalInvested(meta.permUpgrades);
    const hasInvested = invested.kronkorken > 0 || invested.cashback > 0;
    el.btnRespecKk.disabled = !hasInvested;
    if (!hasInvested) {
      el.btnRespecKk.textContent = '↺ Skilltree zurücksetzen';
    } else {
      const parts = [];
      if (invested.cashback > 0) parts.push(`+${formatAmountNumber(invested.cashback)} Cashback`);
      if (invested.kronkorken > 0) parts.push(`+${formatInteger(invested.kronkorken)} KK`);
      el.btnRespecKk.textContent = `↺ Zurücksetzen (${parts.join(' & ')})`;
    }

    // SVG Bezier-Linien mit einheitlicher Strichstärke (`non-scaling-stroke`)
    const ns = 'http://www.w3.org/2000/svg';
    el.skilltreeSvg.textContent = '';
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const pX = def.parentId ? PERM_UPGRADES[def.parentId].x : 50;
      const pY = def.parentId ? PERM_UPGRADES[def.parentId].y : 50;
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades);
      const owned = (meta.permUpgrades[id] ?? 0) > 0;
      const midX = (pX + def.x) / 2;
      const d = `M ${pX} ${pY} C ${midX} ${pY}, ${midX} ${def.y}, ${def.x} ${def.y}`;

      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute(
        'stroke',
        owned
          ? branch.color
          : unlocked
            ? 'var(--tree-line-unlocked)'
            : 'var(--tree-line-locked)',
      );
      path.setAttribute('stroke-width', owned ? '2.6' : '1.6');
      path.setAttribute('stroke-linecap', 'round');
      if (!unlocked) path.setAttribute('stroke-dasharray', '5 4');
      el.skilltreeSvg.appendChild(path);
    }

    // 14 Skilltree-Knoten (Cashback-Basis-Stats + Kronkorken-Perks) sicher über DOM-API
    el.skilltreeNodes.textContent = '';
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const isCashback = def.currency === 'cashback';
      const budget = isCashback ? meta.cashback : meta.kronkorken;
      const level = meta.permUpgrades[id] ?? 0;
      const isMax = level >= def.maxLevel;
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades);
      const cost = getPermUpgradeCost(id, level);
      const affordable = unlocked && !isMax && budget + 1e-6 >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.skillId = id;
      btn.className = `skill-node currency-${def.currency}${level > 0 ? ' owned' : ''}${affordable ? ' affordable' : ''}${unlocked ? '' : ' locked'}${id === selectedSkillId ? ' selected' : ''}`;
      btn.style.left = `${def.x}%`;
      btn.style.top = `${def.y}%`;
      btn.style.setProperty('--branch-color', branch.color);

      const topRow = document.createElement('div');
      topRow.className = 'skill-node-top';
      const iconSpan = document.createElement('span');
      iconSpan.textContent = def.icon;
      const nameSpan = document.createElement('span');
      nameSpan.textContent = def.shortName;
      topRow.append(iconSpan, nameSpan);
      if (def.hotkey) {
        const hk = document.createElement('span');
        hk.className = 'skill-node-kbd';
        hk.textContent = def.hotkey;
        topRow.appendChild(hk);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'skill-node-meta';
      const lvSpan = document.createElement('span');
      lvSpan.textContent = def.maxLevel === 1 ? (level >= 1 ? '✓' : '0/1') : `Lv.${level}`;
      const costSpan = document.createElement('span');
      costSpan.className = 'skill-node-cost';
      if (isMax) {
        costSpan.textContent = 'MAX';
      } else if (isCashback) {
        costSpan.appendChild(document.createTextNode(formatAmountNumber(cost)));
        costSpan.appendChild(createUESymbolSpan());
      } else {
        costSpan.appendChild(document.createTextNode(formatInteger(cost)));
        costSpan.appendChild(createKronkorkenSVG());
      }
      metaRow.append(lvSpan, costSpan);

      btn.append(topRow, metaRow);
      btn.addEventListener('mouseenter', () => renderSkillInspector(id));
      btn.addEventListener('focus', () => renderSkillInspector(id));
      // Einzelklick wählt immer nur aus (kein versehentlicher Sofortkauf beim Lesen!), Doppelklick kauft direkt!
      btn.addEventListener('click', () => {
        renderSkillInspector(id);
      });
      btn.addEventListener('dblclick', () => {
        renderSkillInspector(id);
        if (affordable) {
          onBuyPermUpgrade(id);
          renderPrestigeModal();
        }
      });
      el.skilltreeNodes.appendChild(btn);
    }

    renderSkillInspector(selectedSkillId);
  }

  function renderVictoryModal() {
    const { meta, run } = gameState;
    setMoney(el.victorySpent, run.runSpent);
    el.victoryTime.textContent = formatTimer(run.elapsed);
    el.victoryPb.textContent =
      meta.bestVictorySeconds !== null
        ? formatTimer(meta.bestVictorySeconds)
        : formatTimer(run.elapsed);
    setKronkorken(el.victoryKk, calculateKronkorken(run.runSpent), { prefix: '+' });

    const isSub30 = run.elapsed < SPEEDRUN_LEGEND_SECONDS;
    const isSub60 = run.elapsed < SPEEDRUN_TARGET_SECONDS;
    el.victoryPbBadge.classList.toggle('sub60', isSub60);
    if (isSub30) {
      el.victoryPbBadge.textContent = run.victoryIsNewPB
        ? `👑 NEUER PERSONAL BEST & SUB-30-LEGENDE! (${formatTimer(run.elapsed)})`
        : `👑 SUB-30-ENDGAME-LEGENDE GESCHAFFT! (${formatTimer(run.elapsed)})`;
    } else if (isSub60) {
      const delta30 = (run.elapsed - SPEEDRUN_LEGEND_SECONDS).toFixed(1).replace('.', ',');
      el.victoryPbBadge.textContent = run.victoryIsNewPB
        ? `🔥 NEUER PB & SUB-60 (${formatTimer(run.elapsed)}) – noch ${delta30} s bis Sub-30!`
        : `🔥 SUB-60 GESCHAFFT (${formatTimer(run.elapsed)}) – Endgame-Ziel: unter 00:30.0!`;
    } else {
      const delta = (run.elapsed - SPEEDRUN_TARGET_SECONDS).toFixed(1).replace('.', ',');
      el.victoryPbBadge.textContent = run.victoryIsNewPB
        ? `⭐ NEUER PERSONAL BEST (${formatTimer(run.elapsed)}) – noch ${delta} s bis Sub-60!`
        : `Speedrun-Ziel: Noch ${delta} s schneller für Sub-60 (Endgame: Sub-30)!`;
    }
  }

  function renderTitleSummary() {
    const { meta } = gameState;
    const hasProgress =
      meta.runNumber > 1 || meta.kronkorken > 0 || meta.cashback > 0 || meta.bestRunSpent > 0;
    el.titleSaveSummary.classList.toggle('hidden', !hasProgress);
    el.btnTitlePrestige.classList.toggle('hidden', !hasProgress);

    el.titlePbBanner.textContent = '';
    if (meta.bestVictorySeconds !== null) {
      const isSub30 = meta.bestVictorySeconds < SPEEDRUN_LEGEND_SECONDS;
      const isSub60 = meta.bestVictorySeconds < SPEEDRUN_TARGET_SECONDS;
      el.titlePbBanner.classList.toggle('sub60', isSub60);
      el.titlePbBanner.textContent = isSub30
        ? `👑 Personal Best (50 Mrd.): ${formatTimer(meta.bestVictorySeconds)} • SUB-30-LEGENDE!`
        : isSub60
          ? `🔥 Personal Best: ${formatTimer(meta.bestVictorySeconds)} (Sub-60) – nächstes Ziel: 00:30.0!`
          : `⏱️ Personal Best (50 Mrd.): ${formatTimer(meta.bestVictorySeconds)} – knackst du 01:00.0?`;
    } else {
      el.titlePbBanner.classList.remove('sub60');
      el.titlePbBanner.textContent =
        '⏱️ Ziel: 50 Mrd. Huebenthaler in einem Run • Endgame-Krone: Sub-30 (00:30.0)!';
    }

    if (hasProgress) {
      el.titleSaveSummary.textContent = '';
      el.titleSaveSummary.append(
        document.createTextNode(`Stand: Run #${meta.runNumber} • `),
        createKronkorkenSVG(),
        document.createTextNode(` ${formatInteger(meta.kronkorken)}`),
      );
      if (meta.cashback > 0) {
        el.titleSaveSummary.append(
          document.createTextNode(` • Cashback: ${formatAmountNumber(meta.cashback)}`),
          createUESymbolSpan(),
        );
      }
      el.titleSaveSummary.append(
        document.createTextNode(` • Rekord: ${formatAmountNumber(meta.bestRunSpent)}`),
        createUESymbolSpan(),
        document.createTextNode(meta.victories > 0 ? ` • Siege: ${meta.victories}` : ''),
      );
      el.btnStartGame.textContent = `Run #${meta.runNumber} starten`;
    } else {
      el.btnStartGame.textContent = 'In die Mall starten';
    }
  }

  function setCutsceneCaption(text) {
    el.cutsceneCaption.textContent = text;
  }

  let lastArrowVisible = false;
  let lastArrowAngle = null;
  let lastArrowText = '';

  function updateEventArrow(info) {
    if (!info || gameState.phase !== 'playing') {
      if (lastArrowVisible) {
        lastArrowVisible = false;
        el.eventArrow.classList.add('hidden');
      }
      return;
    }
    if (!lastArrowVisible) {
      lastArrowVisible = true;
      el.eventArrow.classList.remove('hidden');
    }
    const deg = Math.round(info.angleDeg);
    if (deg !== lastArrowAngle) {
      lastArrowAngle = deg;
      el.eventArrowIcon.style.transform = `rotate(${deg}deg)`;
    }
    const text = `${info.label} • ${Math.max(1, Math.round(info.dist))} m`;
    if (text !== lastArrowText) {
      lastArrowText = text;
      el.eventArrowText.textContent = text;
    }
  }

  function syncPhase() {
    const { phase, meta } = gameState;
    const isBusted = phase === 'busted';
    const inCutscene = phase === 'intro' || isBusted;
    const inSkilltree = phase === 'prestige' || phase === 'upgrades';
    const ctx = phase === 'upgrades' ? 'terminal' : (gameState.skilltreeContext || 'police');

    el.cutsceneOverlay.classList.toggle('hidden', !inCutscene);
    el.cutsceneOverlay.classList.toggle('police-raid', isBusted);
    el.hud.classList.toggle(
      'hidden',
      phase === 'title' || inCutscene || (phase === 'prestige' && ctx === 'title'),
    );
    el.overlayTitle.classList.toggle('hidden', phase !== 'title');
    el.overlaySlot.classList.toggle('hidden', phase !== 'slotmachine');
    el.overlayPause.classList.toggle('hidden', phase !== 'paused');
    el.overlayPrestige.classList.toggle('hidden', !inSkilltree);
    el.overlayVictory.classList.toggle('hidden', phase !== 'victory');

    // Warn-Vignette sofort aktualisieren (auch in statischen Menüs & bei Zugriff!)
    const showPoliceVignette =
      isBusted ||
      (phase === 'prestige' && ctx === 'police') ||
      (phase === 'playing' && !gameState.run?.endlessContinued && (gameState.run?.timeRemaining ?? 999) <= 15);
    el.vignette.classList.toggle('hidden', !showPoliceVignette);
    el.vignette.classList.toggle('intense', isBusted);

    if (phase !== 'slotmachine') {
      cancelSlotSpin();
    }
    disarmConfirmButtons();

    if (phase !== 'title' && phase !== 'paused') {
      closeHowto();
      closeSettings();
      closeCredits();
      closeFeedback();
    }

    el.muteText.textContent = meta.muted ? 'Ton Aus' : 'Ton An';

    if (phase === 'title') renderTitleSummary();
    if (inSkilltree) renderPrestigeModal();
    if (phase === 'slotmachine') renderSlotmachineModal();
    if (phase === 'victory') renderVictoryModal();
  }

  let viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  let viewportH = typeof window !== 'undefined' ? window.innerHeight : 720;
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      viewportW = window.innerWidth;
      viewportH = window.innerHeight;
    });
  }

  function updateHUD({ floor, activeZone, activeAction, liveSpendPerSec = 0, precomputedBuffs = null, precomputedAutoStats = null }) {
    const { meta, run, phase } = gameState;
    const maxCap = getMaxCapacity(meta.permUpgrades);
    const fillRatio = maxCap > 0 ? Math.min(1, run.carriedCash / maxCap) : 0;
    const buffs = precomputedBuffs || gameState.getBuffs();
    const hasAutoE = (meta.permUpgrades.autoInteract ?? 0) >= 1;
    const hasMobile = (meta.permUpgrades.mobileBanking ?? 0) >= 1;
    const hasTurbo = (meta.permUpgrades.turboSkill ?? 0) >= 1;

    // Vignette & Timer (im Endlos-Modus kein roter Countdown mehr!)
    const ctx = phase === 'upgrades' ? 'terminal' : (gameState.skilltreeContext || 'police');
    const urgent = phase === 'playing' && !run.endlessContinued && run.timeRemaining <= 15;
    const showVignette = urgent || (phase === 'prestige' && ctx === 'police');
    el.vignette.classList.toggle('hidden', !showVignette);
    if (el.timerCaptionText) {
      setTextCached(
        el.timerCaptionText,
        run.endlessContinued ? 'ENDLOS-MODUS • LAUFZEIT' : 'POLIZEI TRIFFT EIN IN',
      );
    }
    setTextCached(
      el.timer,
      run.endlessContinued ? `∞ ${formatTimer(run.elapsed)}` : formatTimer(run.timeRemaining),
    );
    el.timer.classList.toggle('danger', urgent);
    el.endlessTag.classList.toggle('hidden', !run.endlessContinued);

    // Live-Ausgaben/s
    setMoney(el.liveRate, liveSpendPerSec, { prefix: '⚡ ', suffix: '/s' });
    el.liveRate.classList.toggle('tag-brass', run.goldCaseTimer > 0 || run.turboActiveTimer > 0);
    el.liveRate.classList.toggle('tag-live', !(run.goldCaseTimer > 0 || run.turboActiveTimer > 0));

    // Aktive Boost-Banner
    el.buffGoldCase.classList.toggle('hidden', run.goldCaseTimer <= 0);
    if (run.goldCaseTimer > 0) {
      setTextCached(
        el.buffGoldCase,
        `💼 GOLDKOFFER 5× TEMPO • ${run.goldCaseTimer.toFixed(1).replace('.', ',')}s`,
      );
    }
    el.buffTurbo.classList.toggle('hidden', run.turboActiveTimer <= 0);
    if (run.turboActiveTimer > 0) {
      setTextCached(
        el.buffTurbo,
        `⚡ TURBO 3× KASSE • ${run.turboActiveTimer.toFixed(1).replace('.', ',')}s`,
      );
    }

    // Oben Links
    setTextCached(el.runBadge, `RUN #${meta.runNumber}`);
    setTextCached(el.floorBadge, floor === 2 ? 'OG (1. Stock)' : 'EG');
    const botCount = meta.permUpgrades.bots ?? 0;
    setTextCached(el.botsBadge, `${botCount} ${botCount === 1 ? 'Bot' : 'Bots'}`);

    const bestShop = getHighestUnlockedShop(run.runSpent);
    const bestRate = getShopSpendRate(bestShop, meta.permUpgrades, buffs);
    setMoney(el.bestShop, bestRate, {
      prefix: `Top-Laden: ${bestShop.shortName} (${bestShop.floorLabel} • `,
      suffix: '/s)',
    });

    const autoStats = precomputedAutoStats || getAutomationStats(meta.permUpgrades, run.runSpent, buffs);
    el.autoBadge.classList.toggle('active', autoStats.beltsActive);
    if (!autoStats.beltsActive) {
      setTextCached(el.autoBadge, `${autoStats.stageLabel} ([4] Maschinen)`);
    } else if (!autoStats.fullAutoActive) {
      setTextCached(el.autoBadge, `${autoStats.stageLabel} • Einwurf`);
    } else {
      setMoney(el.autoBadge, autoStats.throughputPerSec, {
        prefix: `${autoStats.stageLabel} • `,
        suffix: '/s',
      });
    }

    // Oben Mitte Fortschritt
    setMoney(el.spentLabel, run.runSpent);
    const rawGoalPct = (run.runSpent / GOAL_AMOUNT) * 100;
    const goalPct = Math.min(100, rawGoalPct);
    const visualGoalPct =
      run.runSpent <= 0
        ? 0
        : Math.max(goalPct, Math.min(99, (Math.log10(Math.max(1, run.runSpent)) / Math.log10(GOAL_AMOUNT)) * 100));
    if (run.endlessContinued) {
      setTextCached(el.goalLabel, `50 Mrd. geschafft! (${formatInteger(rawGoalPct)} %)`);
    } else {
      const pctText = goalPct >= 0.1 ? `${goalPct.toFixed(1).replace('.', ',')} %` : '<0,1 %';
      const goalKey = `G:${pctText}`;
      if (el.goalLabel.__hudCacheKey !== goalKey) {
        el.goalLabel.__hudCacheKey = goalKey;
        if (el.goalLabel.__goalPctNode) {
          el.goalLabel.__goalPctNode.nodeValue = ` (${pctText})`;
        } else {
          el.goalLabel.textContent = '';
          const pctNode = document.createTextNode(` (${pctText})`);
          el.goalLabel.append(
            document.createTextNode('Ziel: 50,00 Mrd.'),
            createUESymbolSpan(),
            pctNode,
          );
          el.goalLabel.__goalPctNode = pctNode;
        }
      }
    }
    setWidthPctCached(el.goalFill, visualGoalPct);

    const nextShop = getNextLockedShop(run.runSpent);
    if (nextShop) {
      const prevThreshold = bestShop.unlockThreshold;
      const span = Math.max(1, nextShop.unlockThreshold - prevThreshold);
      const pct = Math.max(0, Math.min(100, ((run.runSpent - prevThreshold) / span) * 100));
      setTextCached(el.nextShopName, `Nächster Laden: ${nextShop.name} (${nextShop.floorLabel})`);
      const nextText = `${formatAmountNumber(run.runSpent)} / ${formatAmountNumber(nextShop.unlockThreshold)}`;
      const nextKey = `NS:${nextText}`;
      if (el.nextShopValue.__hudCacheKey !== nextKey) {
        el.nextShopValue.__hudCacheKey = nextKey;
        if (el.nextShopValue.__nsTextNode) {
          el.nextShopValue.__nsTextNode.nodeValue = nextText;
        } else {
          el.nextShopValue.textContent = '';
          const tNode = document.createTextNode(nextText);
          el.nextShopValue.append(tNode, createUESymbolSpan());
          el.nextShopValue.__nsTextNode = tNode;
        }
      }
      setWidthPctCached(el.nextShopFill, pct);
    } else {
      setTextCached(el.nextShopName, 'Alle 7 Läden freigeschaltet!');
      el.nextShopValue.__nsTextNode = null;
      setTextCached(el.nextShopValue, 'Raumfahrt-Kiosk (OG) aktiv');
      setWidthPctCached(el.nextShopFill, 100);
    }

    // Oben Rechts: Banking & 5 Schnell-Kauf-Chips
    const inTerminal = activeZone?.type === 'terminal';
    const canUpgradeNow = hasMobile || inTerminal;
    el.bankingMode.classList.toggle('mobile', canUpgradeNow);
    setTextCached(
      el.bankingMode,
      hasMobile
        ? '📱 Mobile-Banking'
        : inTerminal
          ? '🖥️ Terminal aktiv'
          : '🖥️ Terminal am Van',
    );

    // Zeige die 5 Schnell-Kauf-Chips am Terminal oder mit Mobile-Banking
    if (el.quickBuyRow) {
      el.quickBuyRow.classList.toggle('hidden', !canUpgradeNow);
    }

    let anyAffordable = false;
    const chipMap = [
      ['capacity', el.qbCapacity],
      ['speed', el.qbSpeed],
      ['checkout', el.qbCheckout],
      ['automation', el.qbAutomation],
      ['pickup', el.qbPickup],
    ];
    for (const [id, chip] of chipMap) {
      const def = PERM_UPGRADES[id];
      const level = meta.permUpgrades[id] ?? 0;
      const isMax = level >= def.maxLevel;
      const cost = getPermUpgradeCost(id, level);
      const canBuy = !isMax && meta.cashback + 1e-6 >= cost;
      if (canBuy) anyAffordable = true;

      if (canUpgradeNow) {
        chip.classList.toggle('affordable', canBuy);
        chip.classList.toggle('maxed', isMax);
        const costEl = chip.__costEl || (chip.__costEl = chip.querySelector('.qb-cost'));
        if (isMax) {
          setTextCached(costEl, 'MAX');
        } else {
          setMoney(costEl, cost);
        }
      }
    }
    if (!anyAffordable) {
      for (const id of PERM_UPGRADE_IDS) {
        if (CASHBACK_UPGRADE_IDS.includes(id)) continue;
        const def = PERM_UPGRADES[id];
        const level = meta.permUpgrades[id] ?? 0;
        if (level >= def.maxLevel || !isPermUpgradeUnlocked(id, meta.permUpgrades)) continue;
        if (meta.kronkorken >= getPermUpgradeCost(id, level)) {
          anyAffordable = true;
          break;
        }
      }
    }

    // Unten Links: Bargeld & Aufhebe-Rate
    setTextCached(el.billBadge, getBillStyle(meta.permUpgrades.billSize).name);
    setMoney(el.carried, run.carriedCash);
    setMoney(el.capacity, maxCap);
    setWidthPctCached(el.carryFill, fillRatio * 100);
    const pickupRate = getPickupRate(meta.permUpgrades);
    setMoney(el.pickupRateLine, pickupRate, { prefix: 'Aufhebe-Tempo: ', suffix: '/s' });

    // Unten Mitte: [Q] Turbo
    el.turboWidget.classList.toggle('hidden', !hasTurbo);
    if (hasTurbo) {
      if (run.turboActiveTimer > 0) {
        setTextCached(el.turboStatus, `AKTIV ${run.turboActiveTimer.toFixed(1).replace('.', ',')}s`);
        el.turboStatus.className = 'turbo-status active';
        setWidthPctCached(el.turboFill, (run.turboActiveTimer / 6) * 100);
      } else if (run.turboCooldown > 0) {
        setTextCached(el.turboStatus, `LÄDT ${run.turboCooldown.toFixed(1).replace('.', ',')}s`);
        el.turboStatus.className = 'turbo-status cooldown';
        setWidthPctCached(el.turboFill, Math.max(0, 100 - (run.turboCooldown / TURBO_COOLDOWN) * 100));
      } else {
        setTextCached(el.turboStatus, 'BEREIT [Q]');
        el.turboStatus.className = 'turbo-status';
        setWidthPctCached(el.turboFill, 100);
      }
    }

    // Unten Rechts: Dauerhaftes Cashback & Kronkorken
    setMoney(el.cashback, meta.cashback);
    el.upgradeReady.classList.toggle('hidden', !anyAffordable);
    setTextCached(el.upgradeReady, hasMobile ? 'Skilltree bereit! [U]' : 'Ab zum Terminal!');
    setKronkorken(el.kronkorken, meta.kronkorken);
    const runKk = calculateKronkorken(run.runSpent);
    setTextCached(
      el.kronkorkenPreview,
      runKk > 0 ? `+${formatInteger(runKk)} im Run` : '+0 (ab 1.000)',
    );

    // Mitte: Kontext-Prompt
    el.crosshair.classList.toggle('active', Boolean(activeAction));
    if (!activeZone || phase !== 'playing') {
      el.prompt.classList.add('hidden');
      return anyAffordable;
    }

    el.prompt.classList.remove('hidden');
    if (activeZone.type === 'pickup') {
      el.prompt.classList.remove('locked');
      if (run.carriedCash >= maxCap - 0.01) {
        setTextCached(el.promptText, 'Hände voll! Ab zum Laden!');
        setMoney(el.promptSub, maxCap, { suffix: ' bereit zum Ausgeben' });
        el.promptBarWrap.classList.add('hidden');
      } else {
        setTextCached(
          el.promptText,
          hasAutoE
            ? '🧲 Geld-Staubsauger nimmt automatisch auf…'
            : activeAction === 'pickup'
              ? 'Nehme Huebenthaler auf…'
              : '[F] gedrückt halten – Huebenthaler aufnehmen',
        );
        setMoney(el.promptSub, pickupRate, { prefix: 'Tempo: ', suffix: '/Sek.' });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, fillRatio * 100);
      }
    } else if (activeZone.type === 'terminal') {
      el.prompt.classList.remove('locked');
      setTextCached(el.promptText, '🖥️ [F] / [Tab] / [U] – Skilltree öffnen');
      setMoney(el.promptSub, meta.cashback, {
        prefix: anyAffordable ? 'Cashback bereit: ' : 'Cashback: ',
        suffix: ' • Schnell-Kauf [1]–[5]',
      });
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'slotmachine') {
      el.prompt.classList.remove('locked');
      setTextCached(el.promptText, '🪙 [F] – Geheimer Huebenthaler-Automat');
      setTextCached(el.promptSub, 'Cashback-Einsatz • Chance auf Gewinne & Bonus-Kronkorken');
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'belt') {
      if (!autoStats.beltsActive) {
        el.prompt.classList.add('hidden');
        return anyAffordable;
      }
      el.prompt.classList.remove('locked');
      if (run.carriedCash <= 0.01) {
        setTextCached(el.promptText, '📦 Band-Einwurf bereit');
        setTextCached(
          el.promptSub,
          `Mit Bargeld hier stehen bleiben → liefert automatisch an ${autoStats.targetShop.name}`,
        );
        el.promptBarWrap.classList.add('hidden');
      } else {
        setTextCached(el.promptText, `⚡ Band-Einwurf lädt ab → ${autoStats.targetShop.name}`);
        setMoney(el.promptSub, autoStats.beltUnloadRate, { prefix: 'Tempo: ', suffix: '/Sek. • +10 % Cashback' });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, fillRatio * 100);
      }
    } else if (activeZone.type === 'elevator') {
      if (!autoStats.elevatorActive) {
        el.prompt.classList.add('locked');
        setTextCached(el.promptText, 'Geld-Aufzug (1. Stock) noch inaktiv');
        setTextCached(
          el.promptSub,
          hasMobile
            ? 'Kaufe „Maschinen & Logistik“ Lv. 2 mit [4] oder [U]'
            : 'Am Terminal beim Van „Maschinen & Logistik“ Lv. 2 kaufen',
        );
        el.promptBarWrap.classList.add('hidden');
      } else if (run.carriedCash <= 0.01) {
        el.prompt.classList.remove('locked');
        setTextCached(el.promptText, 'Geld-Aufzug bereit');
        setTextCached(
          el.promptSub,
          `Mit Bargeld hier stehen bleiben → liefert automatisch an ${autoStats.targetShop.name}`,
        );
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.remove('locked');
        setTextCached(el.promptText, `⚡ Automatisches Abladen → ${autoStats.targetShop.name}`);
        setMoney(el.promptSub, autoStats.autoUnloadRate, { prefix: 'Tempo: ', suffix: '/Sek. • +10 % Cashback' });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, fillRatio * 100);
      }
    } else if (activeZone.type === 'shop') {
      const { shop } = activeZone;
      const unlocked = isShopUnlocked(shop, run.runSpent);
      if (!unlocked) {
        el.prompt.classList.add('locked');
        setTextCached(el.promptText, `Gesperrt: ${shop.name}`);
        const missing = Math.max(0, shop.unlockThreshold - run.runSpent);
        setMoney(el.promptSub, missing, { prefix: 'Noch ', suffix: ' Run-Ausgaben nötig' });
        el.promptBarWrap.classList.add('hidden');
      } else if (run.carriedCash <= 0.01) {
        el.prompt.classList.remove('locked');
        setTextCached(el.promptText, `${shop.name} – Kein Bargeld!`);
        setTextCached(el.promptSub, 'Zurück zum Geldtransporter am Eingang');
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.remove('locked');
        const rate = getShopSpendRate(shop, meta.permUpgrades, buffs);
        setTextCached(
          el.promptText,
          hasAutoE
            ? `🧲 Auto-Kauf bei ${shop.name}…`
            : activeAction === 'spend'
              ? `Gibst Huebenthaler aus bei ${shop.name}…`
              : `[F] gedrückt halten – Ausgeben bei ${shop.name}`,
        );
        setMoney(el.promptSub, rate, { prefix: 'Tempo: ', suffix: '/Sek. • +10 % Cashback' });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, fillRatio * 100);
      }
    }
    return anyAffordable;
  }

  // Pooled 3D-to-2D projected floating +Huebenthaler & NPC/Thomas speech bubbles
  const MAX_FLOATS = 32;
  const floats = [];
  for (let i = 0; i < MAX_FLOATS; i++) {
    const node = document.createElement('div');
    node.className = 'float-tag hidden';
    el.floatingLayer.appendChild(node);
    floats.push({
      node,
      active: false,
      age: 0,
      life: 1.2,
      worldPos: new THREE.Vector3(),
      riseSpeed: 1.2,
    });
  }
  let floatCursor = 0;
  const projVec = new THREE.Vector3();

  function spawnFloatingText(worldPos, text, colorHex = null, isSpeech = false, appendUE = false) {
    const item = floats[floatCursor];
    floatCursor = (floatCursor + 1) % MAX_FLOATS;
    item.active = true;
    item.age = 0;
    item.life = isSpeech ? 2.4 : 1.15;
    item.riseSpeed = isSpeech ? 0.3 : 1.35;
    item.worldPos.copy(worldPos);
    item.node.textContent = text;
    if (appendUE) {
      item.node.appendChild(createUESymbolSpan());
    }
    // null -> nutzt kontraststarke Theme-CSS-Farbe (--bubble-ink / --emerald) statt unlesbarem Weiß-auf-Hell!
    item.node.style.color = colorHex || '';
    item.node.className = isSpeech ? 'float-tag speech' : 'float-tag';
  }

  function updateFloatingTexts(dt, camera) {
    const width = viewportW;
    const height = viewportH;
    const hideAll = gameState.phase === 'title' || gameState.phase === 'intro';

    for (let i = 0; i < MAX_FLOATS; i++) {
      const item = floats[i];
      if (!item.active) continue;
      item.age += dt;
      if (item.age >= item.life || hideAll) {
        item.active = false;
        item.node.classList.add('hidden');
        continue;
      }

      item.worldPos.y += item.riseSpeed * dt;
      projVec.copy(item.worldPos).project(camera);

      if (projVec.z > 1) {
        item.node.classList.add('hidden');
        continue;
      }

      const sx = (projVec.x * 0.5 + 0.5) * width;
      const sy = (-projVec.y * 0.5 + 0.5) * height;
      const t = item.age / item.life;
      const opacity = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
      const scale = t < 0.12 ? 0.75 + (t / 0.12) * 0.35 : 1.0;

      item.node.classList.remove('hidden');
      item.node.style.opacity = opacity.toFixed(2);
      item.node.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
    }
  }

  function clearFloatingTexts() {
    for (const item of floats) {
      item.active = false;
      item.node.classList.add('hidden');
    }
  }

  return {
    syncPhase,
    updateHUD,
    showToast,
    setLoadingProgress,
    setTitleTips,
    hideLoadingScreen,
    setCutsceneCaption,
    updateEventArrow,
    applyTheme,
    getOpenSubModal,
    closeSubModal,
    openHowto,
    closeHowto,
    isHowtoOpen: () => howtoOpen,
    openSettings,
    closeSettings,
    isSettingsOpen: () => settingsOpen,
    openCredits,
    closeCredits,
    isCreditsOpen: () => creditsOpen,
    openFeedback,
    closeFeedback,
    isFeedbackOpen: () => feedbackOpen,
    renderPrestigeModal,
    renderSlotmachineModal,
    renderSettingsModal,
    spawnFloatingText,
    updateFloatingTexts,
    clearFloatingTexts,
  };
}
