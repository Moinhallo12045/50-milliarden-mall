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
  getAppVersion,
  getConfiguredWebhookUrl,
  loadTrackedIssues,
  markTrackedIssuesSeen,
  openExternalGitHubUrl,
  replyToTrackedIssue,
  saveTrackedIssue,
  submitFeedback,
} from './feedback.js';
import { checkForAppUpdate, formatDisplayVersion } from './updates.js';
import {
  BILL_TIERS,
  BOT_ROLES,
  BOT_ROLE_IDS,
  DEFAULT_BOT_NAMES,
  DEFAULT_BOT_ROLES,
  GOAL_AMOUNT,
  LOCKED_FIRST_BOT_NAME,
  MALL_PHANTOM_DELAY_BONUS,
  MALL_RELICS,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  SECRET_DEAL_MIN_CASHBACK,
  SECRET_DEAL_MIN_RUN_SPENT,
  SHOPS,
  SHOP_AUTO_STAGE_DEFS,
  SKILLTREE_STAGE,
  SKILL_BRANCHES,
  SLOT_MAX_SPINS_PER_RUN,
  SLOT_MIN_BET,
  SPEEDRUN_LEGEND_SECONDS,
  SPEEDRUN_TARGET_SECONDS,
  TRAFFIC_JAM_DELAY_PER_LEVEL,
  calculateKronkorken,
  calculateMaxAffordableUpgrade,
  calculateTotalInvested,
  computeCollectionProgress,
  formatAmountNumber,
  formatInteger,
  formatTimer,
  getAutomationStats,
  getBillStyle,
  getBillValueMultiplier,
  getBotEfficiencyMultiplier,
  getCashbackRate,
  getCheckoutMultiplier,
  getEffectiveCarryCapacity,
  getEscalatorSpeed,
  getGoldCaseConfig,
  getHighestUnlockedShop,
  getLogisticsCapacityMultiplier,
  getLogisticsSpeedMultiplier,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getPickupRate,
  getRequiredParentLevel,
  getRunDuration,
  getFunnelFeederShare,
  getFunnelUnloadRate,
  getShopAutoStageCost,
  getShopAutoStageMaxLevel,
  getShopBufferCapacity,
  getShopBuyMachineRate,
  getShopById,
  getShopFullAutoRate,
  getShopSpendRate,
  getSkillParentIds,
  getSprintMultiplier,
  getThomasBreakDuration,
  getTotalBotCount,
  getTurboConfig,
  getWalkSpeed,
  hasCrewControl,
  isPermUpgradeUnlocked,
  isPermUpgradeVisible,
  isShopAutoStageUnlocked,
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
  el.style.transform = `scaleX(${(rounded / 100).toFixed(4)})`;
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
  onBuyShopAutoStage,
  onRespecKronkorken,
  onBotNameChange,
  onBotRoleChange,
  onAllBotRolesChange,
  onToggleMute,
  onVolumeChange,
  onSensitivityChange,
  onThemeChange,
  onFpsLimitChange,
  onInputModeChange,
  onGraphicsQualityChange,
  onToggleGraphics,
  onTouchMove,
  onTouchLook,
  onTouchWorldTap,
  onTouchPromptTap,
  onTouchTurbo,
  onTouchSkilltree,
  onTouchPause,
  onTouchFullscreen,
  onEarlyPrestige,
  onContinueEndless,
  onVictoryPrestige,
  onOpenTitlePrestige,
  onResetSave,
  onSelectSlot,
  onWipeSlot,
  onSpinSlotmachine,
  onCloseSlotmachine,
  onSignSecretDeal,
  onCloseSecretDeal,
  onCloseCollection,
  onCloseEventModal,
  onCloseRelicDoc,
  onCloseFirstRunIntro,
  onCloseSkilltreeTour,
  onModalStateChange,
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
    buffFlashSale: document.getElementById('buff-flashsale'),
    buffSpeziHype: document.getElementById('buff-spezihype'),
    eventArrow: document.getElementById('hud-event-arrow'),
    eventArrowIcon: document.getElementById('hud-event-arrow-icon'),
    eventArrowText: document.getElementById('hud-event-arrow-text'),
    bankingMode: document.getElementById('hud-banking-mode'),
    muteText: document.getElementById('hud-mute-text'),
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
    cashbackLabel: document.getElementById('hud-cashback-label'),
    cashback: document.getElementById('hud-cashback'),
    upgradeReady: document.getElementById('hud-upgrade-ready'),
    kronkorken: document.getElementById('hud-kronkorken'),
    kronkorkenPreview: document.getElementById('hud-kronkorken-preview'),

    // Hauptmenü
    overlayTitle: document.getElementById('overlay-title'),
    titlePbBanner: document.getElementById('title-pb-banner'),
    titleVersionBadge: document.getElementById('title-version-badge'),
    titleSlotsBar: document.getElementById('title-slots-bar'),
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
    btnTitleCollection: document.getElementById('btn-title-collection'),
    btnTitleCollectionBadge: document.getElementById('btn-title-collection-badge'),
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
    feedbackInboxPager: document.getElementById('feedback-inbox-pager'),
    btnInboxPrev: document.getElementById('btn-inbox-prev'),
    btnInboxNext: document.getElementById('btn-inbox-next'),
    feedbackInboxPageLabel: document.getElementById('feedback-inbox-page-label'),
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
    tabSettingsGeneral: document.getElementById('tab-settings-general'),
    tabSettingsCrew: document.getElementById('tab-settings-crew'),
    settingsPaneGeneral: document.getElementById('settings-pane-general'),
    settingsPaneCrew: document.getElementById('settings-pane-crew'),
    settingVolume: document.getElementById('setting-volume'),
    settingVolumeVal: document.getElementById('setting-volume-val'),
    settingSens: document.getElementById('setting-sens'),
    settingSensVal: document.getElementById('setting-sens-val'),
    settingInputVal: document.getElementById('setting-input-val'),
    settingThemeVal: document.getElementById('setting-theme-val'),
    settingFpsVal: document.getElementById('setting-fps-val'),
    settingGraphicsVal: document.getElementById('setting-graphics-val'),
    btnSettingsMute: document.getElementById('btn-settings-mute'),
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
    btnPauseCrew: document.getElementById('btn-pause-crew'),
    btnPauseCollection: document.getElementById('btn-pause-collection'),
    btnPauseCollectionBadge: document.getElementById('btn-pause-collection-badge'),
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
    tabViewSkilltree: document.getElementById('tab-view-skilltree'),
    tabViewLogistics: document.getElementById('tab-view-logistics'),
    tabViewCrew: document.getElementById('tab-view-crew'),
    skilltreeLegend: document.getElementById('skilltree-legend'),
    skilltreeKkLockChip: document.getElementById('skilltree-kk-lock-chip'),
    shopLogisticsPane: document.getElementById('shop-logistics-pane'),
    btnLogFloorEg: document.getElementById('btn-log-floor-eg'),
    btnLogFloorOg: document.getElementById('btn-log-floor-og'),
    shopLogisticsGrid: document.getElementById('shop-logistics-grid'),
    terminalCrewPane: document.getElementById('terminal-crew-pane'),
    terminalCrewLocked: document.getElementById('terminal-crew-locked'),
    terminalCrewUnlocked: document.getElementById('terminal-crew-unlocked'),
    btnJumpCrewControl: document.getElementById('btn-jump-crew-control'),
    terminalCrewCountPill: document.getElementById('terminal-crew-count-pill'),
    terminalCrewGrid: document.getElementById('terminal-crew-grid'),
    terminalCrewPager: document.getElementById('terminal-crew-pager'),
    btnTermCrewPrev: document.getElementById('btn-term-crew-prev'),
    btnTermCrewNext: document.getElementById('btn-term-crew-next'),
    terminalCrewPageLabel: document.getElementById('terminal-crew-page-label'),
    terminalCrewAllBtns: Array.from(document.querySelectorAll('.terminal-crew-all-btn')),
    btnSkilltreeCollection: document.getElementById('btn-skilltree-collection'),
    btnSkilltreeTour: document.getElementById('btn-skilltree-tour'),
    skilltreeTourCard: document.getElementById('skilltree-tour-card'),
    skilltreeTourStep: document.getElementById('skilltree-tour-step'),
    skilltreeTourTitle: document.getElementById('skilltree-tour-title'),
    skilltreeTourText: document.getElementById('skilltree-tour-text'),
    skilltreeTourDots: Array.from(document.querySelectorAll('#skilltree-tour-dots .guide-dot')),
    btnSkilltreeTourSkip: document.getElementById('btn-skilltree-tour-skip'),
    btnSkilltreeTourPrev: document.getElementById('btn-skilltree-tour-prev'),
    btnSkilltreeTourNext: document.getElementById('btn-skilltree-tour-next'),
    skilltreeBalancePair: document.querySelector('#overlay-prestige .balance-pair'),
    skilltreeSectionHeading: document.querySelector('#overlay-prestige .section-heading'),
    skilltreeBoard: document.getElementById('skilltree-board'),
    skilltreeInspector: document.getElementById('skilltree-inspector'),
    skilltreeStage: document.getElementById('skilltree-stage'),
    skilltreeCore: document.getElementById('skilltree-core'),
    skilltreeSvg: document.getElementById('skilltree-svg'),
    skilltreeNodes: document.getElementById('skilltree-nodes'),
    btnTreeZoomIn: document.getElementById('btn-tree-zoom-in'),
    btnTreeZoomOut: document.getElementById('btn-tree-zoom-out'),
    btnTreeZoomLabel: document.getElementById('btn-tree-zoom-label'),
    treeFocusBtns: Array.from(document.querySelectorAll('.tree-pill')),
    inspTitle: document.getElementById('insp-title'),
    inspBranch: document.getElementById('insp-branch'),
    inspTier: document.getElementById('insp-tier'),
    inspCurrency: document.getElementById('insp-currency'),
    inspLevel: document.getElementById('insp-level'),
    inspDesc: document.getElementById('insp-desc'),
    inspPreview: document.getElementById('insp-preview'),
    btnInspBuy: document.getElementById('btn-insp-buy'),
    btnInspBuyMax: document.getElementById('btn-insp-buy-max'),
    btnPrestigeMainmenu: document.getElementById('btn-prestige-mainmenu'),
    btnPrestigeReset: document.getElementById('btn-prestige-reset'),
    btnNextRun: document.getElementById('btn-next-run'),

    // Trophäen- & Sammel-Buch Modal
    overlayCollection: document.getElementById('overlay-collection'),
    btnCloseCollection: document.getElementById('btn-close-collection'),
    colTabBtns: Array.from(document.querySelectorAll('.col-tab-btn')),
    colPaneOverview: document.getElementById('col-pane-overview'),
    colPaneRelics: document.getElementById('col-pane-relics'),
    colPaneMilestones: document.getElementById('col-pane-milestones'),
    collectionPctPill: document.getElementById('collection-pct-pill'),
    collectionProgressFill: document.getElementById('collection-progress-fill'),
    colEndingsCount: document.getElementById('col-endings-count'),
    colEndingsList: document.getElementById('col-endings-list'),
    colRelicsCount: document.getElementById('col-relics-count'),
    colRelicsList: document.getElementById('col-relics-list'),
    colShopsCount: document.getElementById('col-shops-count'),
    colShopsChips: document.getElementById('col-shops-chips'),
    colBillsCount: document.getElementById('col-bills-count'),
    colBillsChips: document.getElementById('col-bills-chips'),
    colMilestonesCount: document.getElementById('col-milestones-count'),
    colMilestonesList: document.getElementById('col-milestones-list'),

    // Geheimer Mall-Kaufvertrag & 2. Ending
    overlaySecretDeal: document.getElementById('overlay-secret-deal'),
    secretDealRelicPill: document.getElementById('secret-deal-relic-pill'),
    secretDealStory: document.getElementById('secret-deal-story'),
    secretDealReqBox: document.getElementById('secret-deal-req-box'),
    btnCloseSecretDeal: document.getElementById('btn-close-secret-deal'),
    btnSignSecretDeal: document.getElementById('btn-sign-secret-deal'),
    overlaySecretEnding: document.getElementById('overlay-secret-ending'),
    secretEndingSpent: document.getElementById('secret-ending-spent'),
    secretEndingTime: document.getElementById('secret-ending-time'),
    btnSecretEndingEndless: document.getElementById('btn-secret-ending-endless'),
    btnSecretEndingPrestige: document.getElementById('btn-secret-ending-prestige'),

    // Victory Overlay
    overlayVictory: document.getElementById('overlay-victory'),
    victoryPbBadge: document.getElementById('victory-pb-badge'),
    victorySpent: document.getElementById('victory-spent'),
    victoryTime: document.getElementById('victory-time'),
    victoryPb: document.getElementById('victory-pb'),
    victoryKk: document.getElementById('victory-kk'),
    btnVictoryEndless: document.getElementById('btn-victory-endless'),
    btnVictoryPrestige: document.getElementById('btn-victory-prestige'),

    // Erst-Event-Pause-Modal
    overlayEventModal: document.getElementById('overlay-event-modal'),
    eventModalBox: document.getElementById('event-modal-box'),
    eventModalIcon: document.getElementById('event-modal-icon'),
    eventModalKicker: document.getElementById('event-modal-kicker'),
    eventModalTitle: document.getElementById('event-modal-title'),
    eventModalText: document.getElementById('event-modal-text'),
    eventModalCards: document.getElementById('event-modal-cards'),
    eventModalFootNote: document.getElementById('event-modal-foot-note'),
    btnEventModalAction: document.getElementById('btn-event-modal-action'),
    btnCloseEventModal: document.getElementById('btn-close-event-modal'),

    // Erststart-Briefing (Run #1)
    overlayFirstRunIntro: document.getElementById('overlay-first-run-intro'),
    firstRunIcon: document.getElementById('first-run-icon'),
    firstRunStepPill: document.getElementById('first-run-step-pill'),
    firstRunTitle: document.getElementById('first-run-title'),
    firstRunStepGoal: document.getElementById('first-run-step-goal'),
    firstRunStepControls: document.getElementById('first-run-step-controls'),
    firstRunControlsDesktop: document.getElementById('first-run-controls-desktop'),
    firstRunControlsTouch: document.getElementById('first-run-controls-touch'),
    firstRunDots: Array.from(document.querySelectorAll('#first-run-dots .guide-dot')),
    btnFirstRunSkip: document.getElementById('btn-first-run-skip'),
    btnFirstRunPrev: document.getElementById('btn-first-run-prev'),
    btnFirstRunNext: document.getElementById('btn-first-run-next'),

    // Lesbare Mall-Akte Dokument-Modal
    overlayRelicDoc: document.getElementById('overlay-relic-doc'),
    relicDocCode: document.getElementById('relic-doc-code'),
    relicDocFloor: document.getElementById('relic-doc-floor'),
    relicDocProgress: document.getElementById('relic-doc-progress'),
    relicDocStamp: document.getElementById('relic-doc-stamp'),
    relicDocTitle: document.getElementById('relic-doc-title'),
    relicDocSender: document.getElementById('relic-doc-sender'),
    relicDocSubject: document.getElementById('relic-doc-subject'),
    relicDocBody: document.getElementById('relic-doc-body'),
    relicDocBonus: document.getElementById('relic-doc-bonus'),
    relicDocFootNote: document.getElementById('relic-doc-foot-note'),
    btnCloseRelicDoc: document.getElementById('btn-close-relic-doc'),

    // Crew-Aufgaben-Panel
    overlayCrewRoles: document.getElementById('overlay-crew-roles'),
    crewRolesCountPill: document.getElementById('crew-roles-count-pill'),
    crewRolesGrid: document.getElementById('crew-roles-grid'),
    crewRolesPager: document.getElementById('crew-roles-pager'),
    btnCrewPrev: document.getElementById('btn-crew-prev'),
    btnCrewNext: document.getElementById('btn-crew-next'),
    crewRolesPageLabel: document.getElementById('crew-roles-page-label'),
    btnCloseCrewRoles: document.getElementById('btn-close-crew-roles'),
    crewAllRoleBtns: Array.from(document.querySelectorAll('.crew-all-role-btn')),

    // Touch-Controls & Phone-Querformat-Overlay
    touchControls: document.getElementById('touch-controls'),
    touchLookPad: document.getElementById('touch-look-pad'),
    touchJoystickBase: document.getElementById('touch-joystick-base'),
    touchJoystickKnob: document.getElementById('touch-joystick-knob'),
    btnTouchFullscreen: document.getElementById('btn-touch-fullscreen'),
    btnTouchPause: document.getElementById('btn-touch-pause'),
    btnTouchCollection: document.getElementById('btn-touch-collection'),
    btnTouchSkilltree: document.getElementById('btn-touch-skilltree'),
    btnTouchTurbo: document.getElementById('btn-touch-turbo'),
    hudBottomRightCard: document.querySelector('.hud-bottom-right'),
    overlayRotatePhone: document.getElementById('overlay-rotate-phone'),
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
  let armedWipeSlot = -1;
  let armedWipeSlotTimerId = null;
  let menuConfirmArmed = false;
  let menuConfirmTimerId = null;
  let selectedSkillId = 'capacity';
  let clickedSkillId = null;
  let lastSkillNodeBuyAt = 0;
  let justBoughtSkillId = null;
  let justBoughtTimerId = null;
  let workshopView = 'skilltree'; // 'skilltree' | 'logistics'
  let logisticsFloor = 1; // 1 (EG) | 2 (OG)
  let howtoOpen = false;
  let settingsOpen = false;
  let settingsTab = 'general';
  let creditsOpen = false;
  let feedbackOpen = false;
  let feedbackInboxPage = 0;
  let collectionOpen = false;
  let collectionTab = 'overview';
  let crewRolesOpen = false;
  let crewRolesPage = 0;
  let eventModalOpen = false;
  let eventModalActionHandler = null;
  let relicDocOpen = false;
  let relicDocFromCollection = false;
  let firstRunIntroOpen = false;
  let firstRunIntroStep = 0;
  let skilltreeTourOpen = false;
  let skilltreeTourStep = 0;
  let tourHighlightEl = null;
  let touchModeActive = false;
  let needsLandscapeLock = false;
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
    if (gameState.phase === 'paused') {
      const anySub =
        howtoOpen ||
        settingsOpen ||
        creditsOpen ||
        feedbackOpen ||
        collectionOpen ||
        crewRolesOpen ||
        eventModalOpen ||
        relicDocOpen ||
        firstRunIntroOpen ||
        skilltreeTourOpen;
      el.overlayPause.classList.toggle('hidden', anySub);
    }
    onModalStateChange?.();
  }

  function getOpenSubModal() {
    if (firstRunIntroOpen) return 'firstRunIntro';
    if (skilltreeTourOpen) return 'skilltreeTour';
    if (relicDocOpen) return 'relicDoc';
    if (eventModalOpen) return 'event';
    if (crewRolesOpen) return 'crewRoles';
    if (collectionOpen) return 'collection';
    if (feedbackOpen) return 'feedback';
    if (creditsOpen) return 'credits';
    if (settingsOpen) return 'settings';
    if (howtoOpen) return 'howto';
    return null;
  }

  function closeSubModal(modalName = getOpenSubModal()) {
    if (modalName === 'firstRunIntro') closeFirstRunIntro();
    else if (modalName === 'skilltreeTour') closeSkilltreeTour();
    else if (modalName === 'relicDoc') closeRelicDoc();
    else if (modalName === 'event') closeEventModal();
    else if (modalName === 'crewRoles') closeCrewRoles();
    else if (modalName === 'collection') closeCollection();
    else if (modalName === 'feedback') closeFeedback();
    else if (modalName === 'credits') closeCredits();
    else if (modalName === 'settings') closeSettings();
    else if (modalName === 'howto') closeHowto();
  }

  function setSettingsTab(tab) {
    settingsTab = tab === 'crew' ? 'crew' : 'general';
    el.tabSettingsGeneral?.classList.toggle('active', settingsTab === 'general');
    el.tabSettingsCrew?.classList.toggle('active', settingsTab === 'crew');
    el.tabSettingsGeneral?.setAttribute('aria-selected', settingsTab === 'general' ? 'true' : 'false');
    el.tabSettingsCrew?.setAttribute('aria-selected', settingsTab === 'crew' ? 'true' : 'false');
    el.settingsPaneGeneral?.classList.toggle('hidden', settingsTab !== 'general');
    el.settingsPaneCrew?.classList.toggle('hidden', settingsTab !== 'crew');
  }

  function setCollectionTab(tab) {
    collectionTab = tab === 'relics' || tab === 'milestones' ? tab : 'overview';
    el.colTabBtns?.forEach((btn) => {
      const active = btn.dataset.colTab === collectionTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    el.colPaneOverview?.classList.toggle('hidden', collectionTab !== 'overview');
    el.colPaneRelics?.classList.toggle('hidden', collectionTab !== 'relics');
    el.colPaneMilestones?.classList.toggle('hidden', collectionTab !== 'milestones');
  }

  function renderCrewRolesModal() {
    if (!el.crewRolesGrid) return;
    const { meta } = gameState;
    const activeCount = getTotalBotCount(meta.permUpgrades);
    const controlUnlocked = hasCrewControl(meta.permUpgrades);
    if (el.crewRolesCountPill) {
      el.crewRolesCountPill.textContent = controlUnlocked
        ? `${activeCount} / ${DEFAULT_BOT_NAMES.length} aktiv`
        : '🔒 Crew-Kontrolle nötig';
    }

    el.crewAllRoleBtns?.forEach((btn) => {
      btn.disabled = !controlUnlocked;
    });

    if (!controlUnlocked) {
      el.crewRolesGrid.textContent = '';
      const lockBox = document.createElement('div');
      lockBox.className = 'crew-locked-banner';
      lockBox.style.gridColumn = '1 / -1';
      lockBox.innerHTML =
        '<div class="crew-locked-icon">📋🔒</div>' +
        '<h3>Crew-Kontrolle im Skilltree freischalten</h3>' +
        '<p class="muted-text">Ohne den Knoten <strong>📋 Crew-Kontrolle</strong> (hinter <em>Thomas &amp; Starter-Crew</em>) laufen alle Bots als Allrounder. Nach dem Freischalten steuerst du deine Crew direkt im Terminal – ohne pausieren zu müssen!</p>';
      el.crewRolesGrid.appendChild(lockBox);
      if (el.crewRolesPager) el.crewRolesPager.classList.add('hidden');
      return;
    }

    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(DEFAULT_BOT_NAMES.length / perPage));
    crewRolesPage = Math.max(0, Math.min(totalPages - 1, crewRolesPage));
    const startIdx = crewRolesPage * perPage;
    const endIdx = Math.min(DEFAULT_BOT_NAMES.length, startIdx + perPage);

    el.crewRolesGrid.textContent = '';
    for (let i = startIdx; i < endIdx; i++) {
      const unlocked = i < activeCount;
      const botName = i === 0 ? LOCKED_FIRST_BOT_NAME : (meta.botNames[i] ?? DEFAULT_BOT_NAMES[i]);
      const currentRole = meta.botRoles?.[i] ?? DEFAULT_BOT_ROLES[i] ?? 'allrounder';

      const card = document.createElement('div');
      card.className = `crew-role-card${unlocked ? '' : ' locked'}`;

      const head = document.createElement('div');
      head.className = 'crew-role-head';
      const nameEl = document.createElement('span');
      nameEl.className = 'crew-role-name';
      nameEl.textContent = i === 0 ? `🥤 #1 ${botName}` : `🤖 #${i + 1} ${botName}`;
      const tagEl = document.createElement('span');
      tagEl.className = 'crew-role-tag';
      tagEl.textContent = unlocked
        ? i === 0
          ? 'Aktiv (macht Spezi-Pausen)'
          : 'Aktiv'
        : 'Noch im Skilltree freischalten';
      head.append(nameEl, tagEl);

      const pills = document.createElement('div');
      pills.className = 'crew-role-pills';
      for (const roleId of BOT_ROLE_IDS) {
        const def = BOT_ROLES[roleId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `crew-role-pill${currentRole === roleId ? ' active' : ''}`;
        btn.textContent = `${def.icon} ${def.shortLabel}`;
        btn.title = def.desc;
        btn.addEventListener('click', () => {
          onBotRoleChange?.(i, roleId);
          renderCrewRolesModal();
          renderTerminalCrewPane();
        });
        pills.appendChild(btn);
      }

      card.append(head, pills);
      el.crewRolesGrid.appendChild(card);
    }

    if (el.crewRolesPager) {
      el.crewRolesPager.classList.toggle('hidden', totalPages <= 1);
      if (el.crewRolesPageLabel) {
        el.crewRolesPageLabel.textContent = `Seite ${crewRolesPage + 1} / ${totalPages}`;
      }
      if (el.btnCrewPrev) el.btnCrewPrev.disabled = crewRolesPage <= 0;
      if (el.btnCrewNext) el.btnCrewNext.disabled = crewRolesPage >= totalPages - 1;
    }
  }

  function openCrewRoles() {
    crewRolesOpen = true;
    renderCrewRolesModal();
    el.overlayCrewRoles?.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeCrewRoles() {
    if (!crewRolesOpen) return;
    crewRolesOpen = false;
    el.overlayCrewRoles?.classList.add('hidden');
    syncPauseSubModalVisibility();
  }

  function syncFullscreenButton({ supported = false, active = false } = {}) {
    if (!el.btnTouchFullscreen) return;
    el.btnTouchFullscreen.classList.toggle('hidden', !supported);
    el.btnTouchFullscreen.textContent = active ? '🗗' : '⛶';
    el.btnTouchFullscreen.setAttribute(
      'aria-label',
      active ? 'Vollbild verlassen' : 'Vollbild aktivieren',
    );
  }

  function syncDeviceProfile(profile) {
    if (!profile) return;
    touchModeActive = Boolean(profile.useTouchControls);
    needsLandscapeLock = Boolean(profile.needsLandscape);
    document.body.classList.toggle('touch-active', touchModeActive);
    document.body.classList.toggle('device-phone', profile.deviceType === 'phone');
    document.body.classList.toggle('device-tablet', profile.deviceType === 'tablet');
    el.overlayRotatePhone?.classList.toggle('hidden', !needsLandscapeLock);
    updateTouchControlsVisibility();
  }

  let lastTouchControlsVisible = null;

  function updateTouchControlsVisibility() {
    if (!el.touchControls) return;
    const show =
      touchModeActive &&
      !needsLandscapeLock &&
      gameState.phase === 'playing' &&
      !getOpenSubModal();
    if (show === lastTouchControlsVisible) return;
    lastTouchControlsVisible = show;
    el.touchControls.classList.toggle('hidden', !show);
    el.touchLookPad?.classList.toggle('hidden', !show);
    if (!show) {
      resetTouchJoystickVisual();
    }
  }

  function resetTouchJoystickVisual() {
    if (el.touchJoystickKnob) {
      el.touchJoystickKnob.style.transform = 'translate(0px, 0px)';
    }
  }

  function openEventModal(
    eventDef,
    {
      customTitle = null,
      customText = null,
      footNote = null,
      actionLabel = null,
      onAction = null,
      closeLabel = null,
    } = {},
  ) {
    if (!eventDef || !el.overlayEventModal) return;
    eventModalOpen = true;
    eventModalActionHandler = typeof onAction === 'function' ? onAction : null;
    if (el.eventModalIcon) el.eventModalIcon.textContent = eventDef.icon || '✨';
    if (el.eventModalKicker) {
      el.eventModalKicker.textContent = eventDef.kicker || 'NEUES EVENT';
      el.eventModalKicker.className = `tag ${eventDef.accent === 'emerald' ? 'tag-emerald' : 'tag-brass'}`;
    }
    if (el.eventModalTitle) el.eventModalTitle.textContent = customTitle || eventDef.title;
    if (el.eventModalText) el.eventModalText.textContent = customText || eventDef.text;

    const cards = Array.isArray(eventDef.cards) ? eventDef.cards : [];
    const hasCards = cards.length > 0;
    el.eventModalBox?.classList.toggle('event-modal-wide', hasCards);
    if (el.eventModalCards) {
      el.eventModalCards.textContent = '';
      if (hasCards) {
        for (const card of cards) {
          const cardEl = document.createElement('div');
          cardEl.className = 'guide-goal-card';
          if (card.num) {
            const numEl = document.createElement('span');
            numEl.className = 'guide-goal-num';
            numEl.textContent = String(card.num);
            cardEl.appendChild(numEl);
          }
          const strongEl = document.createElement('strong');
          strongEl.textContent = card.title || '';
          const descEl = document.createElement('span');
          descEl.textContent = card.text || '';
          cardEl.append(strongEl, descEl);
          el.eventModalCards.appendChild(cardEl);
        }
        el.eventModalCards.classList.remove('hidden');
      } else {
        el.eventModalCards.classList.add('hidden');
      }
    }

    if (el.eventModalFootNote) {
      el.eventModalFootNote.textContent =
        footNote ||
        (gameState.phase === 'playing'
          ? 'Der Timer ist pausiert, bis du fortfährst.'
          : 'Einmalige Erklärung beim ersten Freischalten.');
    }

    if (el.btnEventModalAction) {
      if (actionLabel && eventModalActionHandler) {
        el.btnEventModalAction.textContent = actionLabel;
        el.btnEventModalAction.classList.remove('hidden');
      } else {
        el.btnEventModalAction.textContent = '';
        el.btnEventModalAction.classList.add('hidden');
      }
    }

    if (el.btnCloseEventModal) {
      const label =
        closeLabel || (gameState.phase === 'playing' ? 'Verstanden & Weiter' : 'Verstanden');
      el.btnCloseEventModal.textContent = '';
      el.btnCloseEventModal.append(document.createTextNode(`${label} `));
      const kbd = document.createElement('kbd');
      kbd.textContent = 'Leertaste';
      el.btnCloseEventModal.appendChild(kbd);
    }

    el.overlayEventModal.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeEventModal() {
    if (!eventModalOpen) return;
    eventModalOpen = false;
    eventModalActionHandler = null;
    el.overlayEventModal?.classList.add('hidden');
    el.btnEventModalAction?.classList.add('hidden');
    syncPauseSubModalVisibility();
    onCloseEventModal?.();
  }

  function clearTourHighlight() {
    if (tourHighlightEl) {
      tourHighlightEl.classList.remove('tour-highlight');
      tourHighlightEl = null;
    }
  }

  function setTourHighlight(targetEl) {
    clearTourHighlight();
    if (targetEl) {
      tourHighlightEl = targetEl;
      tourHighlightEl.classList.add('tour-highlight');
    }
  }

  const SKILLTREE_TOUR_STEPS = [
    {
      title: 'Deine zwei Währungen',
      text: 'Gold ist Cashback – damit kaufst du Upgrades im Run und nach dem Run. Smaragd sind Kronkorken für dauerhafte Perks und Respec nach dem Run.',
      getTarget: () => el.skilltreeBalancePair,
    },
    {
      title: 'Der Skilltree-Campus',
      text: 'Vier Äste bündeln alle Upgrades: Komfort, Kasse, Automation & Crew sowie Kraft. Ziehe zum Verschieben, zoome per Mausrad – gestrichelte Linien zeigen Synergien.',
      getTarget: () => el.skilltreeBoard,
      onEnter: () => {
        setWorkshopView('skilltree');
        focusTreeFit({ smooth: true });
      },
    },
    {
      title: 'Auswählen & Kaufen',
      text: 'Der 1. Klick wählt einen Knoten aus, der 2. Klick oder die Buttons rechts kaufen (+1 / MAX). Hier siehst du Wirkung, Stufe und den nächsten Effekt.',
      getTarget: () => el.skilltreeInspector,
      onEnter: () => {
        setWorkshopView('skilltree');
        focusTreeCenter({ smooth: true });
      },
    },
    {
      title: 'Logistik, Crew & Trophäen',
      text: 'Oben wechselst du zwischen Skilltree, Laden-Logistik (Bänder, Puffer, Maschinen), Crew-Kontrolle und Trophäen. Über „❓ Führung“ startest du diesen Rundgang jederzeit neu.',
      getTarget: () => el.skilltreeSectionHeading,
    },
  ];

  function renderFirstRunIntroStep() {
    const isControls = firstRunIntroStep >= 1;
    if (el.firstRunIcon) el.firstRunIcon.textContent = isControls ? '⌨️' : '🎯';
    if (el.firstRunStepPill) el.firstRunStepPill.textContent = `Schritt ${isControls ? 2 : 1} / 2`;
    if (el.firstRunTitle) {
      el.firstRunTitle.textContent = isControls
        ? 'Steuerung auf einen Blick'
        : '50 Milliarden vor der Polizei ausgeben!';
    }
    el.firstRunStepGoal?.classList.toggle('hidden', isControls);
    el.firstRunStepControls?.classList.toggle('hidden', !isControls);
    el.firstRunControlsDesktop?.classList.toggle('hidden', touchModeActive);
    el.firstRunControlsTouch?.classList.toggle('hidden', !touchModeActive);
    el.btnFirstRunPrev?.classList.toggle('hidden', !isControls);
    el.firstRunDots?.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === firstRunIntroStep);
    });
    if (el.btnFirstRunNext) {
      el.btnFirstRunNext.textContent = '';
      el.btnFirstRunNext.append(
        document.createTextNode(isControls ? 'Los geht’s! ' : 'Weiter zur Steuerung '),
      );
      const kbd = document.createElement('kbd');
      kbd.textContent = 'Leertaste';
      el.btnFirstRunNext.appendChild(kbd);
    }
  }

  function openFirstRunIntro() {
    if (!el.overlayFirstRunIntro) return;
    firstRunIntroOpen = true;
    firstRunIntroStep = 0;
    renderFirstRunIntroStep();
    el.overlayFirstRunIntro.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeFirstRunIntro() {
    if (!firstRunIntroOpen) return;
    firstRunIntroOpen = false;
    el.overlayFirstRunIntro?.classList.add('hidden');
    syncPauseSubModalVisibility();
    onCloseFirstRunIntro?.();
  }

  function renderSkilltreeTourStep() {
    const stepIdx = Math.max(0, Math.min(SKILLTREE_TOUR_STEPS.length - 1, skilltreeTourStep));
    skilltreeTourStep = stepIdx;
    const def = SKILLTREE_TOUR_STEPS[stepIdx];
    def.onEnter?.();
    if (el.skilltreeTourCard) {
      el.skilltreeTourCard.setAttribute('data-tour-step', String(stepIdx));
    }
    if (el.skilltreeTourStep) {
      el.skilltreeTourStep.textContent = `Schritt ${stepIdx + 1} / ${SKILLTREE_TOUR_STEPS.length}`;
    }
    if (el.skilltreeTourTitle) el.skilltreeTourTitle.textContent = def.title;
    if (el.skilltreeTourText) el.skilltreeTourText.textContent = def.text;
    el.skilltreeTourDots?.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === stepIdx);
    });
    if (el.btnSkilltreeTourPrev) {
      el.btnSkilltreeTourPrev.disabled = stepIdx === 0;
    }
    if (el.btnSkilltreeTourNext) {
      el.btnSkilltreeTourNext.textContent =
        stepIdx >= SKILLTREE_TOUR_STEPS.length - 1 ? 'Fertig' : 'Weiter';
    }
    setTourHighlight(def.getTarget?.() || null);
  }

  function openSkilltreeTour({ force = false } = {}) {
    if (!el.skilltreeTourCard) return;
    const inSkilltree = gameState.phase === 'upgrades' || gameState.phase === 'prestige';
    if (!inSkilltree) return;
    if (!force && gameState.hasSeenEvent?.('skilltreeTour')) return;
    skilltreeTourOpen = true;
    skilltreeTourStep = 0;
    setWorkshopView('skilltree');
    el.skilltreeTourCard.classList.remove('hidden');
    renderSkilltreeTourStep();
    onModalStateChange?.();
  }

  function closeSkilltreeTour() {
    if (!skilltreeTourOpen && !tourHighlightEl) return;
    skilltreeTourOpen = false;
    el.skilltreeTourCard?.classList.add('hidden');
    clearTourHighlight();
    onCloseSkilltreeTour?.();
    onModalStateChange?.();
  }

  function advanceSubModal(modalName = getOpenSubModal()) {
    if (modalName === 'firstRunIntro') {
      if (firstRunIntroStep < 1) {
        firstRunIntroStep += 1;
        renderFirstRunIntroStep();
      } else {
        closeFirstRunIntro();
      }
      return;
    }
    if (modalName === 'skilltreeTour') {
      if (skilltreeTourStep < SKILLTREE_TOUR_STEPS.length - 1) {
        skilltreeTourStep += 1;
        renderSkilltreeTourStep();
      } else {
        closeSkilltreeTour();
      }
      return;
    }
    closeSubModal(modalName);
  }

  function openRelicDoc(relic, { fromCollection = false, isFirstFind = false } = {}) {
    if (!relic || !el.overlayRelicDoc) return;
    relicDocOpen = true;
    relicDocFromCollection = Boolean(fromCollection);
    const totalFound = gameState.meta.foundRelics.length;
    if (el.relicDocCode) el.relicDocCode.textContent = relic.docCode || `AKTE-00${relic.number}`;
    if (el.relicDocFloor) el.relicDocFloor.textContent = relic.floorLabel || 'EG';
    if (el.relicDocProgress) {
      el.relicDocProgress.textContent = `${totalFound} / ${MALL_RELICS.length} Akten`;
    }
    if (el.relicDocStamp) el.relicDocStamp.textContent = relic.stamp || 'VERTRAULICH';
    if (el.relicDocTitle) el.relicDocTitle.textContent = `#${relic.number} · ${relic.title}`;
    if (el.relicDocSender) el.relicDocSender.textContent = relic.sender || 'Mall-Direktion';
    if (el.relicDocSubject) el.relicDocSubject.textContent = relic.subject || relic.title;
    if (el.relicDocBody) {
      el.relicDocBody.textContent = '';
      const paragraphs = Array.isArray(relic.body) && relic.body.length > 0 ? relic.body : [relic.lore];
      for (const line of paragraphs) {
        const p = document.createElement('p');
        p.textContent = line;
        el.relicDocBody.appendChild(p);
      }
    }
    if (el.relicDocBonus) {
      if (isFirstFind && totalFound === 1) {
        el.relicDocBonus.textContent =
          '📄 Erste Mall-Akte entdeckt! Jede gefundene Akte verleiht dauerhaft +5 % Ausgabetempo und +3 Kronkorken.';
      } else if (isFirstFind && totalFound >= MALL_RELICS.length) {
        el.relicDocBonus.textContent =
          '🏛️ Alle 5 Mall-Akten vollständig! (+5 % Ausgabetempo & +3 Kronkorken)';
      } else if (isFirstFind) {
        el.relicDocBonus.textContent =
          `✓ Dauerhafter Bonus freigeschaltet: +5 % Ausgabetempo & +3 Kronkorken (${totalFound}/${MALL_RELICS.length})`;
      } else {
        el.relicDocBonus.textContent = '✓ Dauerhaft aktiv: +5 % Ausgabetempo in allen Läden';
      }
    }
    if (el.relicDocFootNote) {
      el.relicDocFootNote.textContent = fromCollection
        ? 'Aus dem Trophäen- & Geheimnisse-Buch geöffnet.'
        : 'Der Timer ist pausiert. Jederzeit nachlesbar im Trophäen-Buch ([C]).';
    }
    el.overlayRelicDoc.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeRelicDoc() {
    if (!relicDocOpen) return;
    const wasFromCollection = relicDocFromCollection;
    relicDocOpen = false;
    relicDocFromCollection = false;
    el.overlayRelicDoc?.classList.add('hidden');
    syncPauseSubModalVisibility();
    onCloseRelicDoc?.({ fromCollection: wasFromCollection });
  }

  function updateCollectionBadges() {
    const progress = computeCollectionProgress(gameState.meta);
    const pctText = `${progress.counts.percent} %`;
    if (el.btnTitleCollectionBadge) el.btnTitleCollectionBadge.textContent = pctText;
    if (el.btnPauseCollectionBadge) el.btnPauseCollectionBadge.textContent = pctText;
    if (el.btnSkilltreeCollection) {
      el.btnSkilltreeCollection.textContent = `📖 Trophäen (${pctText})`;
    }
    return progress;
  }

  function renderCollectionModal() {
    const progress = updateCollectionBadges();
    const { counts } = progress;
    if (el.collectionPctPill) el.collectionPctPill.textContent = `${counts.percent} % KOMPLETT`;
    if (el.collectionProgressFill) el.collectionProgressFill.style.width = `${counts.percent}%`;
    if (el.colEndingsCount) el.colEndingsCount.textContent = `${counts.endingsDone}/${counts.endingsTotal}`;
    if (el.colRelicsCount) el.colRelicsCount.textContent = `${counts.relicsDone}/${counts.relicsTotal}`;
    if (el.colShopsCount) el.colShopsCount.textContent = `${counts.shopsDone}/${counts.shopsTotal}`;
    if (el.colBillsCount) el.colBillsCount.textContent = `${counts.billsDone}/${counts.billsTotal}`;
    if (el.colMilestonesCount) {
      el.colMilestonesCount.textContent = `${counts.milestonesDone}/${counts.milestonesTotal}`;
    }

    if (el.colEndingsList) {
      el.colEndingsList.textContent = '';
      for (const ending of progress.endings) {
        const isHiddenSecret = Boolean(ending.secret && !ending.done);
        const item = document.createElement('div');
        item.className = `collection-item${ending.done ? ' done' : ''}${isHiddenSecret ? ' secret-locked' : ''}`;
        const head = document.createElement('div');
        head.className = 'collection-item-head';
        const t = document.createElement('span');
        t.textContent = `${ending.icon} ${ending.title}`;
        const st = document.createElement('span');
        st.textContent = ending.done ? '✓ Erreicht' : isHiddenSecret ? '???' : 'Offen';
        head.append(t, st);
        const desc = document.createElement('div');
        desc.className = 'collection-item-desc';
        desc.textContent = ending.done ? ending.desc : (ending.hint || ending.desc);
        item.append(head, desc);
        el.colEndingsList.appendChild(item);
      }
    }

    if (el.colRelicsList) {
      el.colRelicsList.textContent = '';
      for (const relic of MALL_RELICS) {
        const found = progress.foundRelics.includes(relic.id);
        const item = document.createElement(found ? 'button' : 'div');
        if (found) item.type = 'button';
        item.className = `collection-item${found ? ' done clickable' : ' secret-locked'}`;
        const head = document.createElement('div');
        head.className = 'collection-item-head';
        const t = document.createElement('span');
        t.textContent = found
          ? `📄 #${relic.number} ${relic.title} (${relic.floorLabel})`
          : `❓ Akte #${relic.number} — ???`;
        const st = document.createElement('span');
        if (found) {
          st.className = 'relic-read-tag';
          st.textContent = '📖 Lesen';
        } else {
          st.textContent = 'Unentdeckt';
        }
        head.append(t, st);
        const desc = document.createElement('div');
        desc.className = 'collection-item-desc';
        desc.textContent = found
          ? `${relic.subject || relic.title} • +5 % Kasse ✓`
          : 'Unentdecktes Geheimnis in der Mall.';
        item.append(head, desc);
        if (found) {
          item.addEventListener('click', () => {
            openRelicDoc(relic, { fromCollection: true, isFirstFind: false });
          });
        }
        el.colRelicsList.appendChild(item);
      }
    }

    if (el.colShopsChips) {
      el.colShopsChips.textContent = '';
      for (const shop of SHOPS.filter((s) => s.unlockThreshold > 0)) {
        const done = progress.discoveredShops.includes(shop.id);
        const chip = document.createElement('span');
        chip.className = `collection-chip${done ? ' done' : ''}`;
        chip.textContent = `${done ? '✓ ' : ''}${shop.shortName} (${shop.floorLabel})`;
        el.colShopsChips.appendChild(chip);
      }
    }

    if (el.colBillsChips) {
      el.colBillsChips.textContent = '';
      BILL_TIERS.forEach((tier, idx) => {
        if (idx === 0) return;
        const done = idx <= progress.highestBillTier;
        const chip = document.createElement('span');
        chip.className = `collection-chip${done ? ' done' : ''}`;
        if (done) {
          const dot = document.createElement('span');
          dot.className = 'bill-swatch-dot';
          dot.style.backgroundColor = tier.color;
          dot.style.borderColor = tier.bandColor;
          chip.appendChild(dot);
          chip.appendChild(document.createTextNode(tier.name));
        } else {
          chip.textContent = tier.name;
        }
        el.colBillsChips.appendChild(chip);
      });
    }

    if (el.colMilestonesList) {
      el.colMilestonesList.textContent = '';
      for (const ms of progress.milestones) {
        const isHiddenSecret = Boolean(ms.secret && !ms.done);
        const item = document.createElement('div');
        item.className = `collection-item${ms.done ? ' done' : ''}${isHiddenSecret ? ' secret-locked' : ''}`;
        const head = document.createElement('div');
        head.className = 'collection-item-head';
        const t = document.createElement('span');
        t.textContent = `${ms.icon} ${ms.title}`;
        const st = document.createElement('span');
        st.textContent = ms.done ? '✓' : isHiddenSecret ? '???' : '○';
        head.append(t, st);
        const desc = document.createElement('div');
        desc.className = 'collection-item-desc';
        desc.textContent = ms.done ? ms.desc : (ms.hint || ms.desc);
        item.append(head, desc);
        el.colMilestonesList.appendChild(item);
      }
    }
  }

  function openCollection() {
    if (skilltreeTourOpen) closeSkilltreeTour();
    collectionOpen = true;
    renderCollectionModal();
    el.overlayCollection?.classList.remove('hidden');
    syncPauseSubModalVisibility();
  }

  function closeCollection() {
    if (!collectionOpen) return;
    collectionOpen = false;
    el.overlayCollection?.classList.add('hidden');
    syncPauseSubModalVisibility();
    onCloseCollection?.();
  }

  function renderSecretDealModal() {
    const check = gameState.canSignSecretDeal();
    const { meta, run } = gameState;
    if (el.secretDealRelicPill) {
      el.secretDealRelicPill.textContent = `${check.foundCount} / ${check.requiredRelics} Akten`;
      el.secretDealRelicPill.className = check.relicsReady ? 'tag tag-emerald' : 'tag tag-ivory';
    }
    if (el.secretDealStory) {
      el.secretDealStory.textContent = check.relicsReady
        ? 'Alle 5 Beweisstücke liegen auf dem Tisch! Der Transporter-Crash war ein Insider-Deal der Mall-Direktion – mit deiner Unterschrift übernimmst du offiziell die gesamte 50-Milliarden-Mall (inkl. Spezi-Jahresabo für den Polizeichef).'
        : `Du hast bislang ${check.foundCount} von ${check.requiredRelics} versteckten Mall-Akten gefunden. Halte in Erd- und Obergeschoss Ausschau nach den übrigen Dokumenten!`;
    }
    if (el.secretDealReqBox) {
      el.secretDealReqBox.textContent = '';
      const line1 = document.createElement('div');
      line1.textContent = `${check.relicsReady ? '✅' : '🔒'} Beweis-Akten: ${check.foundCount} / ${check.requiredRelics} gesammelt`;
      const line2 = document.createElement('div');
      const curSpent = formatAmountNumber(run?.runSpent ?? 0);
      const curCb = formatAmountNumber(meta.cashback ?? 0);
      line2.textContent = `${check.fundsReady ? '✅' : '🔒'} Notar-Anzahlung: ${formatAmountNumber(SECRET_DEAL_MIN_RUN_SPENT)} HT Run-Umsatz (aktuell: ${curSpent}) ODER ${formatAmountNumber(SECRET_DEAL_MIN_CASHBACK)} HT Cashback (aktuell: ${curCb})`;
      const line3 = document.createElement('div');
      line3.textContent = '👑 Belohnung: 2. Geheimes Ending + dauerhaft +25 % Ausgabetempo in allen Runs!';
      el.secretDealReqBox.append(line1, line2, line3);
    }
    if (el.btnSignSecretDeal) {
      el.btnSignSecretDeal.disabled = !check.ok;
      el.btnSignSecretDeal.textContent = check.ok
        ? '✍️ Vertrag unterschreiben & Mall übernehmen!'
        : !check.relicsReady
          ? `Noch ${check.requiredRelics - check.foundCount} Akten fehlen`
          : 'Notar-Anzahlung noch nicht erreicht';
    }
  }

  function renderSecretEndingModal() {
    const { run } = gameState;
    if (el.secretEndingSpent) setMoney(el.secretEndingSpent, run?.runSpent ?? 0);
    if (el.secretEndingTime) el.secretEndingTime.textContent = formatTimer(run?.elapsed ?? 0);
  }

  function openCredits() {
    creditsOpen = true;
    el.creditsTokensInput.textContent = formatInteger(CREDITS_TOKEN_STATS.inputTokens);
    el.creditsTokensOutput.textContent = formatInteger(CREDITS_TOKEN_STATS.outputTokens);
    el.creditsTokensCache.textContent = formatInteger(CREDITS_TOKEN_STATS.cacheReadTokens);
    el.creditsTokensTotal.textContent = formatInteger(CREDITS_TOKEN_STATS.totalProcessedTokens);
    const currentDisplayVer = formatDisplayVersion(getAppVersion());
    const versionTag = currentDisplayVer ? ` • v${currentDisplayVer}` : '';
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
      el.feedbackInboxPager?.classList.add('hidden');
      return;
    }

    const remoteByNum = new Map((remoteIssues || []).map((r) => [Number(r.number), r]));
    const hasWebhook = Boolean(getConfiguredWebhookUrl());

    const perPage = window.innerHeight <= 760 ? 1 : 2;
    const totalPages = Math.max(1, Math.ceil(tracked.length / perPage));
    feedbackInboxPage = Math.max(0, Math.min(totalPages - 1, feedbackInboxPage));
    const pageSlice = tracked.slice(feedbackInboxPage * perPage, feedbackInboxPage * perPage + perPage);

    if (el.feedbackInboxPager) {
      el.feedbackInboxPager.classList.toggle('hidden', totalPages <= 1);
      if (el.feedbackInboxPageLabel) {
        el.feedbackInboxPageLabel.textContent = `Seite ${feedbackInboxPage + 1} / ${totalPages} (${tracked.length} Meldungen)`;
      }
      if (el.btnInboxPrev) el.btnInboxPrev.disabled = feedbackInboxPage <= 0;
      if (el.btnInboxNext) el.btnInboxNext.disabled = feedbackInboxPage >= totalPages - 1;
    }

    for (const entry of pageSlice) {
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
      graphicsQuality: gameState.meta.graphicsQuality,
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
    el.btnResetSave.textContent = 'Slot zurücksetzen';
    el.btnPrestigeReset.textContent = 'Slot löschen';
    el.btnTitleReset.textContent = 'Aktiven Slot löschen';

    if (armedWipeSlotTimerId) {
      window.clearTimeout(armedWipeSlotTimerId);
      armedWipeSlotTimerId = null;
    }
    armedWipeSlot = -1;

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
        el.btnResetSave.textContent = 'Slot zurücksetzen';
        el.btnPrestigeReset.textContent = 'Slot löschen';
        el.btnTitleReset.textContent = 'Aktiven Slot löschen';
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
      const runCb = gameState.run?.runCashbackEarned ?? 0;
      el.btnPauseMainmenu.textContent =
        runKk > 0 || runCb > 0
          ? 'Run abbrechen (Cashback & KK dieses Runs verfallen)? Nochmal klicken!'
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
  el.btnTitleCollection?.addEventListener('click', openCollection);
  el.btnPauseCollection?.addEventListener('click', openCollection);
  el.btnSkilltreeCollection?.addEventListener('click', openCollection);
  el.skilltreeTourCard?.addEventListener('click', (e) => e.stopPropagation());
  el.btnSkilltreeTour?.addEventListener('click', (e) => {
    e.stopPropagation();
    openSkilltreeTour({ force: true });
  });
  el.btnSkilltreeTourSkip?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeSkilltreeTour();
  });
  el.btnSkilltreeTourPrev?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (skilltreeTourStep > 0) {
      skilltreeTourStep -= 1;
      renderSkilltreeTourStep();
    }
  });
  el.btnSkilltreeTourNext?.addEventListener('click', (e) => {
    e.stopPropagation();
    advanceSubModal('skilltreeTour');
  });
  el.btnFirstRunSkip?.addEventListener('click', closeFirstRunIntro);
  el.btnFirstRunPrev?.addEventListener('click', () => {
    if (firstRunIntroStep > 0) {
      firstRunIntroStep -= 1;
      renderFirstRunIntroStep();
    }
  });
  el.btnFirstRunNext?.addEventListener('click', () => advanceSubModal('firstRunIntro'));
  el.btnCloseCollection?.addEventListener('click', closeCollection);
  el.colTabBtns?.forEach((btn) => {
    btn.addEventListener('click', () => setCollectionTab(btn.dataset.colTab));
  });
  el.tabSettingsGeneral?.addEventListener('click', () => setSettingsTab('general'));
  el.tabSettingsCrew?.addEventListener('click', () => setSettingsTab('crew'));
  el.tabViewSkilltree?.addEventListener('click', () => setWorkshopView('skilltree'));
  el.tabViewLogistics?.addEventListener('click', () => setWorkshopView('logistics'));
  el.tabViewCrew?.addEventListener('click', () => setWorkshopView('crew'));
  el.btnJumpCrewControl?.addEventListener('click', () => {
    setWorkshopView('skilltree');
    selectedSkillId = 'crewControl';
    renderSkillInspector('crewControl');
    focusSkillNode('crewControl', { smooth: true });
  });
  el.btnTermCrewPrev?.addEventListener('click', () => {
    crewRolesPage = Math.max(0, crewRolesPage - 1);
    renderTerminalCrewPane();
  });
  el.btnTermCrewNext?.addEventListener('click', () => {
    crewRolesPage += 1;
    renderTerminalCrewPane();
  });
  el.terminalCrewAllBtns?.forEach((btn) => {
    btn.addEventListener('click', () => {
      onAllBotRolesChange?.(btn.dataset.allRole);
      renderTerminalCrewPane();
    });
  });
  el.btnLogFloorEg?.addEventListener('click', () => {
    logisticsFloor = 1;
    renderShopLogisticsPane();
  });
  el.btnLogFloorOg?.addEventListener('click', () => {
    logisticsFloor = 2;
    renderShopLogisticsPane();
  });
  el.btnPauseCrew?.addEventListener('click', openCrewRoles);
  el.btnCloseCrewRoles?.addEventListener('click', closeCrewRoles);
  el.btnCrewPrev?.addEventListener('click', () => {
    crewRolesPage = Math.max(0, crewRolesPage - 1);
    renderCrewRolesModal();
  });
  el.btnCrewNext?.addEventListener('click', () => {
    crewRolesPage += 1;
    renderCrewRolesModal();
  });
  el.crewAllRoleBtns?.forEach((btn) => {
    btn.addEventListener('click', () => {
      onAllBotRolesChange?.(btn.dataset.allRole);
      renderCrewRolesModal();
    });
  });
  el.btnInboxPrev?.addEventListener('click', () => {
    feedbackInboxPage = Math.max(0, feedbackInboxPage - 1);
    renderFeedbackInbox();
  });
  el.btnInboxNext?.addEventListener('click', () => {
    feedbackInboxPage += 1;
    renderFeedbackInbox();
  });
  el.btnEventModalAction?.addEventListener('click', () => {
    const handler = eventModalActionHandler;
    closeEventModal();
    handler?.();
  });
  el.btnCloseEventModal?.addEventListener('click', closeEventModal);
  el.btnCloseRelicDoc?.addEventListener('click', closeRelicDoc);

  // Eingabe-Modus-Umschalter (Auto / Desktop / Touch)
  for (const btn of document.querySelectorAll('.input-opt-btn')) {
    btn.addEventListener('click', () => {
      onInputModeChange?.(btn.dataset.inputOpt);
      renderSettingsModal();
    });
  }

  // Virtuelle Touch-Controls (Joystick + rechtes Look-Pad + Direkt-Buttons)
  {
    let joyPointerId = null;
    const handleJoyMove = (ev) => {
      if (!el.touchJoystickBase || !el.touchJoystickKnob) return;
      const rect = el.touchJoystickBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      const dx = ev.clientX - cx;
      const dy = ev.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxR, dist);
      const nx = dist > 0 ? (dx / dist) * (clampedDist / maxR) : 0;
      const ny = dist > 0 ? (dy / dist) * (clampedDist / maxR) : 0;
      el.touchJoystickKnob.style.transform = `translate(${(nx * maxR).toFixed(1)}px, ${(ny * maxR).toFixed(1)}px)`;
      onTouchMove?.(nx, -ny);
    };
    const endJoy = (ev) => {
      if (joyPointerId === null || ev.pointerId !== joyPointerId) return;
      joyPointerId = null;
      resetTouchJoystickVisual();
      onTouchMove?.(0, 0);
    };
    el.touchJoystickBase?.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      joyPointerId = ev.pointerId;
      el.touchJoystickBase.setPointerCapture?.(ev.pointerId);
      handleJoyMove(ev);
    });
    el.touchJoystickBase?.addEventListener('pointermove', (ev) => {
      if (joyPointerId === null || ev.pointerId !== joyPointerId) return;
      ev.preventDefault();
      handleJoyMove(ev);
    });
    el.touchJoystickBase?.addEventListener('pointerup', endJoy);
    el.touchJoystickBase?.addEventListener('pointercancel', endJoy);

    let lookPointerId = null;
    let lookStartX = 0;
    let lookStartY = 0;
    let lookLastX = 0;
    let lookLastY = 0;
    let lookTotalMove = 0;
    let lookStartAt = 0;

    el.touchLookPad?.addEventListener('pointerdown', (ev) => {
      if (lookPointerId !== null) return;
      ev.preventDefault();
      lookPointerId = ev.pointerId;
      lookStartX = ev.clientX;
      lookStartY = ev.clientY;
      lookLastX = ev.clientX;
      lookLastY = ev.clientY;
      lookTotalMove = 0;
      lookStartAt = performance.now();
      el.touchLookPad.setPointerCapture?.(ev.pointerId);
    });
    el.touchLookPad?.addEventListener('pointermove', (ev) => {
      if (lookPointerId === null || ev.pointerId !== lookPointerId) return;
      ev.preventDefault();
      const stepDx = ev.clientX - lookLastX;
      const stepDy = ev.clientY - lookLastY;
      lookTotalMove += Math.hypot(stepDx, stepDy);
      lookLastX = ev.clientX;
      lookLastY = ev.clientY;
      if (lookTotalMove > 6) {
        onTouchLook?.(stepDx * 1.45, stepDy * 1.45);
      }
    });
    const endLook = (ev) => {
      if (lookPointerId === null || ev.pointerId !== lookPointerId) return;
      const elapsed = performance.now() - lookStartAt;
      const netDist = Math.hypot(ev.clientX - lookStartX, ev.clientY - lookStartY);
      const isTap = ev.type === 'pointerup' && elapsed <= 340 && lookTotalMove <= 16 && netDist <= 16;
      lookPointerId = null;
      if (isTap) {
        onTouchWorldTap?.(ev.clientX, ev.clientY);
      }
    };
    el.touchLookPad?.addEventListener('pointerup', endLook);
    el.touchLookPad?.addEventListener('pointercancel', endLook);

    // Direkt-Tap auf Kontext-Prompt & Cashback-Karte im Touch-Modus
    el.prompt?.addEventListener('click', (ev) => {
      if (!touchModeActive) return;
      ev.stopPropagation();
      onTouchPromptTap?.();
    });
    el.hudBottomRightCard?.addEventListener('click', (ev) => {
      if (!touchModeActive) return;
      ev.stopPropagation();
      onTouchSkilltree?.();
    });

    el.btnTouchTurbo?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onTouchTurbo?.();
    });
    el.btnTouchSkilltree?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onTouchSkilltree?.();
    });
    el.btnTouchCollection?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openCollection();
    });
    el.btnTouchFullscreen?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onTouchFullscreen?.();
    });
    el.btnTouchPause?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onTouchPause?.();
    });
  }
  el.btnCloseSecretDeal?.addEventListener('click', () => onCloseSecretDeal?.());
  el.btnSignSecretDeal?.addEventListener('click', () => onSignSecretDeal?.());
  el.btnSecretEndingEndless?.addEventListener('click', onContinueEndless);
  el.btnSecretEndingPrestige?.addEventListener('click', onVictoryPrestige);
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
      triggerSkillBuyFeedback(selectedSkillId);
      onBuyPermUpgrade(selectedSkillId);
      renderPrestigeModal();
    }
  });
  el.btnInspBuyMax?.addEventListener('click', () => {
    if (selectedSkillId) {
      triggerSkillBuyFeedback(selectedSkillId);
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
  el.overlayCollection?.addEventListener('click', (e) => {
    if (e.target === el.overlayCollection) closeCollection();
  });
  el.overlayCrewRoles?.addEventListener('click', (e) => {
    if (e.target === el.overlayCrewRoles) closeCrewRoles();
  });
  el.overlayEventModal?.addEventListener('click', (e) => {
    if (e.target === el.overlayEventModal) closeEventModal();
  });
  el.overlayRelicDoc?.addEventListener('click', (e) => {
    if (e.target === el.overlayRelicDoc) closeRelicDoc();
  });
  el.overlaySecretDeal?.addEventListener('click', (e) => {
    if (e.target === el.overlaySecretDeal) onCloseSecretDeal?.();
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
    if (skilltreeTourOpen) {
      closeSkilltreeTour();
      return;
    }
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
  for (const btn of document.querySelectorAll('.graphics-opt-btn')) {
    btn.addEventListener('click', () => {
      onGraphicsQualityChange?.(btn.dataset.graphicsOpt);
      renderSettingsModal();
    });
  }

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
    const curGraphics =
      meta.graphicsQuality ?? (meta.highQuality ? 'high' : 'low');
    const graphicsLabels = {
      low: 'Leistung (Ohne Schatten)',
      high: 'Hoch (Empfohlen · Kühl)',
      ultra: 'Ultra (GTAO & Bloom)',
    };
    if (el.settingGraphicsVal) {
      el.settingGraphicsVal.textContent = graphicsLabels[curGraphics] ?? graphicsLabels.high;
    }
    for (const btn of document.querySelectorAll('.graphics-opt-btn')) {
      const active = btn.dataset.graphicsOpt === curGraphics;
      btn.classList.toggle('btn-emerald', active);
      btn.classList.toggle('btn-ivory', !active);
    }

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

    const inputLabels = { auto: 'Automatisch', desktop: 'Desktop (Maus/WASD)', touch: 'Touch-Steuerung' };
    const curInput = meta.inputMode || 'auto';
    if (el.settingInputVal) {
      el.settingInputVal.textContent = inputLabels[curInput] ?? 'Automatisch';
    }
    for (const btn of document.querySelectorAll('.input-opt-btn')) {
      const active = btn.dataset.inputOpt === curInput;
      btn.classList.toggle('btn-emerald', active);
      btn.classList.toggle('btn-ivory', !active);
    }

    // Bot-Namen-Editor: Alle 12 Bots im kompakten 3-Spalten-Grid (ohne Scrollen!)
    const countToShow = DEFAULT_BOT_NAMES.length;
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

  // =========================================================================
  // INTERAKTIVE PAN-&-ZOOM-KAMERA FÜR DEN SKILLTREE
  // =========================================================================
  const treeCam = {
    x: 0,
    y: 0,
    scale: 0.84,
    initialized: false,
    wasOpen: false,
    activeFocus: 'center',
    pointerId: null,
    dragging: false,
    startedOnNode: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    suppressClickUntil: 0,
  };

  function getTreeBoardMetrics() {
    const bw = el.skilltreeBoard?.clientWidth || 1140;
    const bh = el.skilltreeBoard?.clientHeight || 360;
    const padTop = 44;
    const padBottom = 18;
    const padX = 20;
    const fitScale = Math.min(
      (bw - padX * 2) / SKILLTREE_STAGE.width,
      (bh - padTop - padBottom) / SKILLTREE_STAGE.height,
    );
    return { bw, bh, fitScale: Math.max(0.35, Math.min(1.0, fitScale)) };
  }

  function setActiveTreeFocusPill(focusName) {
    treeCam.activeFocus = focusName;
    for (const btn of el.treeFocusBtns) {
      btn.classList.toggle('active', Boolean(focusName) && btn.dataset.treeFocus === focusName);
    }
  }

  function clampTreeCamera(x, y, scale) {
    const { bw, bh, fitScale } = getTreeBoardMetrics();
    const minScale = Math.max(0.42, fitScale * 0.86);
    const maxScale = 1.65;
    const s = Math.max(minScale, Math.min(maxScale, scale));
    const sw = SKILLTREE_STAGE.width * s;
    const sh = SKILLTREE_STAGE.height * s;
    const marginX = 90;
    const marginY = 72;

    let nx = x;
    let ny = y;
    if (sw <= bw - 24) {
      nx = (bw - sw) * 0.5;
    } else {
      const minX = bw - sw - marginX;
      const maxX = marginX;
      nx = Math.max(minX, Math.min(maxX, x));
    }
    if (sh <= bh - 48) {
      ny = 24 + (bh - 24 - sh) * 0.5;
    } else {
      const minY = bh - sh - marginY;
      const maxY = marginY;
      ny = Math.max(minY, Math.min(maxY, y));
    }
    return { x: nx, y: ny, scale: s };
  }

  function applyTreeTransform(smooth = false) {
    if (!el.skilltreeStage) return;
    el.skilltreeStage.classList.toggle('smooth-pan', smooth);
    el.skilltreeStage.style.transform = `translate3d(${treeCam.x.toFixed(1)}px, ${treeCam.y.toFixed(1)}px, 0) scale(${treeCam.scale.toFixed(4)})`;
    if (el.btnTreeZoomLabel) {
      el.btnTreeZoomLabel.textContent = `${Math.round(treeCam.scale * 100)} %`;
    }
  }

  function focusTreePoint(stageX, stageY, targetScale, { smooth = true, focusTag = null } = {}) {
    const { bw, bh } = getTreeBoardMetrics();
    const rawX = bw * 0.5 - stageX * targetScale;
    const rawY = bh * 0.5 + 14 - stageY * targetScale;
    const clamped = clampTreeCamera(rawX, rawY, targetScale);
    treeCam.x = clamped.x;
    treeCam.y = clamped.y;
    treeCam.scale = clamped.scale;
    treeCam.initialized = true;
    setActiveTreeFocusPill(focusTag);
    applyTreeTransform(smooth);
  }

  function focusTreeFit({ smooth = true } = {}) {
    const { bw, bh, fitScale } = getTreeBoardMetrics();
    const sw = SKILLTREE_STAGE.width * fitScale;
    const sh = SKILLTREE_STAGE.height * fitScale;
    const clamped = clampTreeCamera((bw - sw) * 0.5, 22 + (bh - 22 - sh) * 0.5, fitScale);
    treeCam.x = clamped.x;
    treeCam.y = clamped.y;
    treeCam.scale = clamped.scale;
    treeCam.initialized = true;
    setActiveTreeFocusPill('fit');
    applyTreeTransform(smooth);
  }

  function focusTreeCenter({ smooth = true } = {}) {
    const { bw, fitScale } = getTreeBoardMetrics();
    const comfortableScale = Math.max(fitScale * 1.18, Math.min(0.92, bw / 1360));
    focusTreePoint(SKILLTREE_STAGE.coreX - 18, SKILLTREE_STAGE.coreY, comfortableScale, {
      smooth,
      focusTag: 'center',
    });
  }

  function focusTreeBranch(branchId, { smooth = true } = {}) {
    const b = SKILL_BRANCHES[branchId];
    if (!b) return;
    const { bw, bh } = getTreeBoardMetrics();
    const branchScale = Math.min(0.96, Math.max(0.72, Math.min(bw / 1180, bh / 410)));
    focusTreePoint(b.focusX, b.focusY, branchScale, { smooth, focusTag: branchId });
  }

  function focusSkillNode(skillId, { smooth = true } = {}) {
    const def = PERM_UPGRADES[skillId];
    if (!def) return;
    focusTreePoint(def.x, def.y, Math.max(treeCam.scale, 0.9), { smooth, focusTag: null });
  }

  function zoomTreeAt(factor, clientX = null, clientY = null, { smooth = false } = {}) {
    if (!el.skilltreeBoard) return;
    const rect = el.skilltreeBoard.getBoundingClientRect();
    const anchorX = clientX !== null ? clientX - rect.left : rect.width * 0.5;
    const anchorY = clientY !== null ? clientY - rect.top : rect.height * 0.5;
    const stageX = (anchorX - treeCam.x) / treeCam.scale;
    const stageY = (anchorY - treeCam.y) / treeCam.scale;
    const nextScale = treeCam.scale * factor;
    const prelim = clampTreeCamera(
      anchorX - stageX * nextScale,
      anchorY - stageY * nextScale,
      nextScale,
    );
    // Wenn Scale an Grenze geklemmt wurde, Anker exakt auf geklemmte Scale nachrechnen
    const finalCam = clampTreeCamera(
      anchorX - stageX * prelim.scale,
      anchorY - stageY * prelim.scale,
      prelim.scale,
    );
    treeCam.x = finalCam.x;
    treeCam.y = finalCam.y;
    treeCam.scale = finalCam.scale;
    setActiveTreeFocusPill(null);
    applyTreeTransform(smooth);
  }

  // Pan-&-Zoom-Events am Skilltree-Board
  if (el.skilltreeBoard) {
    el.skilltreeBoard.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const factor = ev.deltaY < 0 ? 1.13 : 1 / 1.13;
        zoomTreeAt(factor, ev.clientX, ev.clientY, { smooth: false });
      },
      { passive: false },
    );

    el.skilltreeBoard.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      if (ev.target.closest('.skilltree-nav-bar, .skilltree-zoom-controls')) return;
      treeCam.pointerId = ev.pointerId;
      treeCam.dragging = false;
      treeCam.startedOnNode = Boolean(ev.target?.closest?.('.skill-node'));
      treeCam.startX = ev.clientX;
      treeCam.startY = ev.clientY;
      treeCam.originX = treeCam.x;
      treeCam.originY = treeCam.y;
    });

    window.addEventListener('pointermove', (ev) => {
      if (treeCam.pointerId === null || ev.pointerId !== treeCam.pointerId) return;
      const dx = ev.clientX - treeCam.startX;
      const dy = ev.clientY - treeCam.startY;
      const dragThreshold = treeCam.startedOnNode ? 16 : 8;
      if (!treeCam.dragging && Math.hypot(dx, dy) > dragThreshold) {
        treeCam.dragging = true;
        el.skilltreeBoard.classList.add('dragging');
      }
      if (treeCam.dragging) {
        const clamped = clampTreeCamera(treeCam.originX + dx, treeCam.originY + dy, treeCam.scale);
        treeCam.x = clamped.x;
        treeCam.y = clamped.y;
        setActiveTreeFocusPill(null);
        applyTreeTransform(false);
      }
    });

    const endTreeDrag = (ev) => {
      if (treeCam.pointerId === null || ev.pointerId !== treeCam.pointerId) return;
      if (treeCam.dragging) {
        treeCam.suppressClickUntil = performance.now() + 180;
        el.skilltreeBoard.classList.remove('dragging');
      }
      treeCam.pointerId = null;
      treeCam.dragging = false;
      treeCam.startedOnNode = false;
    };
    window.addEventListener('pointerup', endTreeDrag);
    window.addEventListener('pointercancel', endTreeDrag);

    el.skilltreeBoard.addEventListener('dblclick', (ev) => {
      if (ev.target.closest('.skill-node, .skilltree-nav-bar, .skilltree-zoom-controls')) return;
      focusTreeCenter({ smooth: true });
    });
  }

  for (const btn of el.treeFocusBtns) {
    btn.addEventListener('click', () => {
      const target = btn.dataset.treeFocus;
      if (target === 'fit') focusTreeFit({ smooth: true });
      else if (target === 'center') focusTreeCenter({ smooth: true });
      else focusTreeBranch(target, { smooth: true });
    });
  }
  el.btnTreeZoomIn?.addEventListener('click', () => zoomTreeAt(1.2, null, null, { smooth: true }));
  el.btnTreeZoomOut?.addEventListener('click', () => zoomTreeAt(1 / 1.2, null, null, { smooth: true }));
  el.btnTreeZoomLabel?.addEventListener('click', () => {
    focusTreePoint(SKILLTREE_STAGE.coreX - 18, SKILLTREE_STAGE.coreY, 1.0, {
      smooth: true,
      focusTag: null,
    });
  });

  function getPermUpgradePreviewText(key) {
    const { meta, run } = gameState;
    const perm = meta.permUpgrades;
    const def = PERM_UPGRADES[key];
    const level = perm[key] ?? 0;
    const isMax = level >= def.maxLevel;
    const nextPerm = { ...perm, [key]: level + 1 };

    // Ast 1: Komfort & Tempo
    if (key === 'speed' || key === 'sprintShoes') {
      const curSpd = getWalkSpeed(perm).toFixed(1).replace('.', ',');
      const curSprint = getSprintMultiplier(perm).toFixed(2).replace('.', ',');
      if (isMax) {
        return key === 'sprintShoes'
          ? `${curSpd} m/s • Sprint ×${curSprint} (MAX)`
          : `${curSpd} m/s (MAX)`;
      }
      const nxtSpd = getWalkSpeed(nextPerm).toFixed(1).replace('.', ',');
      const nxtSprint = getSprintMultiplier(nextPerm).toFixed(2).replace('.', ',');
      return key === 'sprintShoes'
        ? `${curSpd} m/s (Sprint ×${curSprint}) → ${nxtSpd} m/s (Sprint ×${nxtSprint})`
        : `${curSpd} m/s → ${nxtSpd} m/s`;
    }
    if (key === 'autoInteract') {
      return isMax
        ? 'Aktiv: Automatisches Aufnehmen & Ausgeben'
        : 'Manuell [F] → Vollautomatisch im Zonen-Radius';
    }
    if (key === 'mobileBanking') {
      return isMax
        ? 'Aktiv: Skilltree ([U]) von überall nutzbar'
        : 'Nur am Van-Terminal → Überall in der Mall nutzbar';
    }
    if (key === 'escalatorRepair') {
      return isMax
        ? 'Aktiv: Rolltreppen laufen • 1. OG geöffnet'
        : 'Außer Betrieb → Rolltreppen laufen & 1. OG öffnet sich';
    }
    if (key === 'escalatorExpress') {
      const curEsc = getEscalatorSpeed(perm).toFixed(1).replace('.', ',');
      const nxtEsc = getEscalatorSpeed(nextPerm).toFixed(1).replace('.', ',');
      return isMax
        ? `Rolltreppen: ${curEsc} m/s • +18 % Lauftempo aktiv`
        : `Rolltreppen: ${curEsc} m/s → ${nxtEsc} m/s (+18 % Lauftempo)`;
    }
    if (key === 'policeDelay' || key === 'trafficJam') {
      const curSec = getRunDuration(perm);
      const step = key === 'policeDelay' ? POLICE_DELAY_PER_LEVEL : TRAFFIC_JAM_DELAY_PER_LEVEL;
      return isMax
        ? `${curSec} Sek. Laufzeit (MAX)`
        : `${curSec} Sek. → ${curSec + step} Sek.`;
    }
    if (key === 'mallPhantom') {
      const curSec = getRunDuration(perm);
      return isMax
        ? `Aktiv: ${curSec} Sek. Laufzeit & Tempo-Boost`
        : `${curSec} Sek. → ${curSec + MALL_PHANTOM_DELAY_BONUS} Sek. (+38 % Tempo & Sprint)`;
    }

    // Ast 2: Kasse & Bonus
    if (key === 'checkout' || key === 'expressScanner' || key === 'vipCheckout') {
      const curFmt = getCheckoutMultiplier(perm, meta).toFixed(2).replace('.', ',');
      if (isMax) return `Kassier-Multiplikator: ×${curFmt} (MAX)`;
      const nxtFmt = getCheckoutMultiplier(nextPerm, meta).toFixed(2).replace('.', ',');
      return `Kassier-Multiplikator: ×${curFmt} → ×${nxtFmt}`;
    }
    if (key === 'billSize' || key === 'vipBills') {
      const curStyle = getBillStyle(perm);
      const curMult = getBillValueMultiplier(perm);
      if (isMax) {
        return `${curStyle.name} (×${formatInteger(curMult)} – MAX)`;
      }
      const nxtStyle = getBillStyle(nextPerm);
      const nxtMult = getBillValueMultiplier(nextPerm);
      return `${curStyle.name} (×${formatInteger(curMult)}) → ${nxtStyle.name} (×${formatInteger(nxtMult)})`;
    }
    if (key === 'goldCaseDrops') {
      const cfg = getGoldCaseConfig(perm);
      return isMax
        ? `Aktiv: Goldkoffer alle ${cfg.spawnMinSec}–${cfg.spawnMaxSec} s (${cfg.duration} s lang 5×)`
        : 'Aus → Goldkoffer am Van (10 s lang 5× Ausgabetempo)';
    }
    if (key === 'goldCaseMagnet') {
      return isMax
        ? 'Aktiv: Alle 14–22 s • 14 s Dauer • Magnet-Radius 3,8 m'
        : '20–30 s / 10 s Dauer → 14–22 s / 14 s Dauer + Magnet-Radius';
    }
    if (key === 'cashbackCard') {
      const curPct = Math.round(getCashbackRate(perm) * 100);
      if (isMax) return `Cashback-Quote: ${curPct} % (MAX)`;
      const nxtPct = Math.round(getCashbackRate(nextPerm) * 100);
      return `Cashback-Quote: ${curPct} % → ${nxtPct} %`;
    }
    if (key === 'blackCard') {
      const curPct = Math.round(getCashbackRate(perm) * 100);
      const nxtPct = Math.round(getCashbackRate(nextPerm) * 100);
      return isMax
        ? `Aktiv: ×2 Scheinwert, +50 % Kasse & ${curPct} % Cashback`
        : `Scheinwert ×2, Kasse +50 %, Cashback ${curPct} % → ${nxtPct} %`;
    }

    // Ast 3: Kraft & Turbo
    if (key === 'capacity' || key === 'moneyTrolley') {
      const cur = getMaxCapacity(perm);
      if (isMax) return `Tragekapazität: ${formatAmountNumber(cur)} Huebenthaler (MAX)`;
      const nxt = getMaxCapacity(nextPerm);
      return `Tragekapazität: ${formatAmountNumber(cur)} → ${formatAmountNumber(nxt)} Huebenthaler`;
    }
    if (key === 'pickup' || key === 'bulkScoop') {
      const cur = getPickupRate(perm);
      if (isMax) return `Aufhebe-Tempo: ${formatAmountNumber(cur)}/s (MAX)`;
      const nxt = getPickupRate(nextPerm);
      return `Aufhebe-Tempo: ${formatAmountNumber(cur)}/s → ${formatAmountNumber(nxt)}/s`;
    }
    if (key === 'forkliftPallet' || key === 'hyperHands') {
      const curCap = getMaxCapacity(perm);
      const curPick = getPickupRate(perm);
      if (isMax) {
        return `Kapa: ${formatAmountNumber(curCap)} • Aufheben: ${formatAmountNumber(curPick)}/s (MAX)`;
      }
      const nxtCap = getMaxCapacity(nextPerm);
      const nxtPick = getPickupRate(nextPerm);
      return `Kapa: ${formatAmountNumber(curCap)} → ${formatAmountNumber(nxtCap)} • Aufheben: ${formatAmountNumber(curPick)}/s → ${formatAmountNumber(nxtPick)}/s`;
    }
    if (key === 'turboSkill') {
      const cfg = getTurboConfig(perm);
      const multFmt = Number.isInteger(cfg.multiplier) ? cfg.multiplier : cfg.multiplier.toFixed(1).replace('.', ',');
      return isMax
        ? `Aktiv: [Q] gibt ${cfg.duration} s lang ${multFmt}× Kasse (${cfg.cooldown} s CD)`
        : 'Aus → Aktive [Q]-Taste (6 s lang 3× Kasse, 25 s Cooldown)';
    }
    if (key === 'turboOverclock') {
      const cur = getTurboConfig(perm);
      const curM = cur.multiplier.toFixed(1).replace('.', ',');
      if (isMax) return `Turbo: ${cur.duration} s • ×${curM} • ${cur.cooldown} s CD (MAX)`;
      const nxt = getTurboConfig(nextPerm);
      const nxtM = nxt.multiplier.toFixed(1).replace('.', ',');
      return `${cur.duration} s (×${curM}, ${cur.cooldown} s CD) → ${nxt.duration} s (×${nxtM}, ${nxt.cooldown} s CD)`;
    }

    // Ast 4: Automation & Crew
    if (key === 'conveyorEG') {
      if (level === 0) {
        return `Aus → Baut EG-Trichter + Kiosk-Band (${formatAmountNumber(getFunnelUnloadRate(nextPerm))}/s Einwurf • weitere EG-Läden in „Laden-Logistik“)`;
      }
      const curRate = formatAmountNumber(getFunnelUnloadRate(perm));
      if (isMax) {
        return `Trichter-Tempo: ${curRate}/s (MAX • unabhängig von Läden)`;
      }
      const nxtRate = formatAmountNumber(getFunnelUnloadRate(nextPerm));
      return `Trichter-Tempo: ${curRate}/s → ${nxtRate}/s (unabhängig von Läden)`;
    }
    if (key === 'funnelFeeder') {
      const curShare = getFunnelFeederShare(perm);
      const curPct = Math.round(curShare * 100);
      const curAuto = formatAmountNumber(getFunnelUnloadRate(perm) * curShare);
      if (isMax) {
        return `Aktiv: ${curPct} % (${curAuto}/s automatisch ab Van • MAX)`;
      }
      const nxtShare = getFunnelFeederShare(nextPerm);
      const nxtPct = Math.round(nxtShare * 100);
      const nxtAuto = formatAmountNumber(getFunnelUnloadRate(nextPerm) * nxtShare);
      return `${curPct} % (${curAuto}/s) → ${nxtPct} % (${nxtAuto}/s automatisch ab Van)`;
    }
    if (key === 'moneyElevator') {
      return isMax
        ? 'Aktiv: 1.-OG-Geld-Aufzug bereit • OG-Läden im Tab „Laden-Logistik“ einzeln ausbauen!'
        : 'Aktiviert den 1.-OG-Aufzug → schaltet Stufe 1 (Band) & Stufe 2 (Kaufmaschine) pro OG-Laden frei';
    }
    if (key === 'fullAutomation') {
      return isMax
        ? 'Aktiv: Van-Ansaugbrücke & Drohnen bereit • Stufe 3 (Vollautomatik) pro Laden freischaltbar!'
        : 'Baut Van-Ansaugbrücke & Drohnen → schaltet Stufe 3 (Vollautomatik ab Van) pro Laden frei';
    }
    if (key === 'logisticsSpeed') {
      const curFmt = getLogisticsSpeedMultiplier(perm).toFixed(2).replace('.', ',');
      if (isMax) return `×${curFmt} Logistik-Tempo (MAX)`;
      const nxtFmt = getLogisticsSpeedMultiplier(nextPerm).toFixed(2).replace('.', ',');
      return `×${curFmt} → ×${nxtFmt} Logistik-Tempo`;
    }
    if (key === 'logisticsCapacity') {
      const curFmt = getLogisticsCapacityMultiplier(perm).toFixed(2).replace('.', ',');
      const curStats = getAutomationStats(perm, run.runSpent);
      if (isMax) return `×${curFmt} Kapa • ${formatAmountNumber(curStats.throughputPerSec)}/s (MAX)`;
      const nxtFmt = getLogisticsCapacityMultiplier(nextPerm).toFixed(2).replace('.', ',');
      const nxtStats = getAutomationStats(nextPerm, run.runSpent);
      return `×${curFmt} → ×${nxtFmt} Kapa (${formatAmountNumber(nxtStats.throughputPerSec)}/s)`;
    }
    if (key === 'quantumLogistics') {
      const curStats = getAutomationStats(perm, run.runSpent);
      const nxtStats = getAutomationStats(nextPerm, run.runSpent);
      return isMax
        ? `Aktiv: Quanten-Netz (${formatAmountNumber(curStats.throughputPerSec)}/s • 0,5 s Umschaltzeit)`
        : `${formatAmountNumber(curStats.throughputPerSec)}/s → ${formatAmountNumber(nxtStats.throughputPerSec)}/s (Umschaltzeit halbiert)`;
    }
    if (key === 'bots') {
      const totalCur = getTotalBotCount(perm);
      const nextBotIdx = level;
      const nextName = meta.botNames[nextBotIdx] ?? `Bot #${nextBotIdx + 1}`;
      return isMax
        ? `Starter-Crew voll (${totalCur} Bots aktiv)`
        : `${totalCur} ${totalCur === 1 ? 'Bot' : 'Bots'} → ${totalCur + 1} Bots (nächster: ${nextName})`;
    }
    if (key === 'crewControl') {
      return isMax
        ? 'Aktiv: Tab „Crew-Kontrolle“ direkt im Terminal freigeschaltet (Aufgaben & Namen)'
        : 'Bots nur Allrounder → Eigener Crew-Kontrolle-Tab direkt im Terminal (kein Pausieren nötig)';
    }
    if (key === 'crewExpansion') {
      const totalCur = getTotalBotCount(perm);
      const totalNxt = getTotalBotCount(nextPerm);
      return isMax
        ? `Volle Profi-Crew (${totalCur} Bots aktiv – MAX)`
        : `${totalCur} Bots → ${totalNxt} Bots (+2 Helfer)`;
    }
    if (key === 'speziFuel') {
      const curEff = Math.round(getBotEfficiencyMultiplier(perm) * 100);
      const curBreak = getThomasBreakDuration(perm).toFixed(1).replace('.', ',');
      if (isMax) return `Crew-Power: ${curEff} % • Thomas-Pause: ${curBreak} s (MAX)`;
      const nxtEff = Math.round(getBotEfficiencyMultiplier(nextPerm) * 100);
      const nxtBreak = getThomasBreakDuration(nextPerm).toFixed(1).replace('.', ',');
      return `Crew: ${curEff} % → ${nxtEff} % • Thomas-Pause: ${curBreak} s → ${nxtBreak} s`;
    }
    if (key === 'synMagnetCash') {
      return isMax
        ? 'Aktiv: VIP-Flash-Sales alle 17–26 s • +60 % Cashback & +2 KK je Sale'
        : '24–36 s / +25 % CB → 17–26 s / +60 % Cashback & +2 KK pro Flash-Sale';
    }
    if (key === 'synTurboRush') {
      return isMax
        ? 'Aktiv: Aktives Ausgeben halbiert Turbo-Cooldown & +35 % Kasse bei Buff/Sale'
        : 'Standard-Cooldown → 2× schnelleres Turbo-Laden + 35 % Bonus-Kasse bei Events';
    }
    if (key === 'synSpeziHype') {
      return isMax
        ? 'Aktiv: Jede Spezi-Pause von Thomas gibt 8 s lang +50 % Kasse & +35 % Tempo'
        : 'Normale Pause → 8 s globaler Spezi-Hype (+50 % Kasse & +35 % Tempo)!';
    }
    if (key === 'synExpressLogistics') {
      const curFmt = getLogisticsSpeedMultiplier(perm).toFixed(2).replace('.', ',');
      const nxtFmt = getLogisticsSpeedMultiplier(nextPerm).toFixed(2).replace('.', ',');
      return isMax
        ? `Aktiv: Logistik-Tempo ×${curFmt} (gekoppelt an dein Lauftempo)`
        : `Logistik-Tempo: ×${curFmt} → ×${nxtFmt} (skaliert mit Lauftempo!)`;
    }
    return '';
  }

  function triggerSkillBuyFeedback(id) {
    justBoughtSkillId = id;
    if (justBoughtTimerId) window.clearTimeout(justBoughtTimerId);
    justBoughtTimerId = window.setTimeout(() => {
      justBoughtSkillId = null;
      justBoughtTimerId = null;
    }, 520);
  }

  function openLogisticsTab(floor = 1) {
    logisticsFloor = floor === 2 ? 2 : 1;
    setWorkshopView('logistics');
  }

  function setWorkshopView(nextView) {
    workshopView =
      nextView === 'logistics' ? 'logistics' : nextView === 'crew' ? 'crew' : 'skilltree';
    if (workshopView !== 'skilltree' && skilltreeTourOpen) {
      closeSkilltreeTour();
    }
    const isTree = workshopView === 'skilltree';
    const isLog = workshopView === 'logistics';
    const isCrew = workshopView === 'crew';
    el.tabViewSkilltree?.classList.toggle('active', isTree);
    el.tabViewLogistics?.classList.toggle('active', isLog);
    el.tabViewCrew?.classList.toggle('active', isCrew);
    el.tabViewSkilltree?.setAttribute('aria-selected', isTree ? 'true' : 'false');
    el.tabViewLogistics?.setAttribute('aria-selected', isLog ? 'true' : 'false');
    el.tabViewCrew?.setAttribute('aria-selected', isCrew ? 'true' : 'false');
    el.skilltreeBoard?.classList.toggle('hidden', !isTree);
    el.skilltreeInspector?.classList.toggle('hidden', !isTree);
    el.skilltreeLegend?.classList.toggle('hidden', !isTree);
    el.shopLogisticsPane?.classList.toggle('hidden', !isLog);
    el.terminalCrewPane?.classList.toggle('hidden', !isCrew);
    if (isLog) {
      renderShopLogisticsPane();
    } else if (isCrew) {
      renderTerminalCrewPane();
    } else if (!treeCam.initialized) {
      focusTreeCenter({ smooth: false });
    }
  }

  function renderTerminalCrewPane() {
    if (!el.terminalCrewPane) return;
    const { meta } = gameState;
    const unlockedControl = hasCrewControl(meta.permUpgrades);
    if (el.tabViewCrew) {
      el.tabViewCrew.textContent = unlockedControl ? '📋 Crew-Kontrolle' : '🔒 Crew-Kontrolle';
    }
    el.terminalCrewLocked?.classList.toggle('hidden', unlockedControl);
    el.terminalCrewUnlocked?.classList.toggle('hidden', !unlockedControl);
    if (!unlockedControl || !el.terminalCrewGrid) return;

    const activeCount = getTotalBotCount(meta.permUpgrades);
    if (el.terminalCrewCountPill) {
      el.terminalCrewCountPill.textContent = `${activeCount} / ${DEFAULT_BOT_NAMES.length} aktiv`;
    }

    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(DEFAULT_BOT_NAMES.length / perPage));
    crewRolesPage = Math.max(0, Math.min(totalPages - 1, crewRolesPage));
    const startIdx = crewRolesPage * perPage;
    const endIdx = Math.min(DEFAULT_BOT_NAMES.length, startIdx + perPage);

    el.terminalCrewGrid.textContent = '';
    for (let i = startIdx; i < endIdx; i++) {
      const unlocked = i < activeCount;
      const botName = i === 0 ? LOCKED_FIRST_BOT_NAME : (meta.botNames[i] ?? DEFAULT_BOT_NAMES[i]);
      const currentRole = meta.botRoles?.[i] ?? DEFAULT_BOT_ROLES[i] ?? 'allrounder';

      const card = document.createElement('div');
      card.className = `crew-role-card${unlocked ? '' : ' locked'}`;

      const head = document.createElement('div');
      head.className = 'crew-role-head';
      if (i === 0) {
        const nameEl = document.createElement('span');
        nameEl.className = 'crew-role-name';
        nameEl.textContent = `🥤 #1 ${botName}`;
        head.appendChild(nameEl);
      } else {
        const wrap = document.createElement('div');
        wrap.className = 'crew-role-name';
        const prefix = document.createElement('span');
        prefix.textContent = `🤖 #${i + 1} `;
        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 20;
        input.className = 'crew-role-name-input';
        input.value = botName;
        input.setAttribute('aria-label', `Name für Bot ${i + 1}`);
        input.addEventListener('keydown', (ev) => {
          ev.stopPropagation();
          if (ev.key === 'Enter' || ev.key === 'Escape') input.blur();
        });
        input.addEventListener('change', () => {
          onBotNameChange?.(i, input.value);
          input.value = gameState.meta.botNames[i] ?? DEFAULT_BOT_NAMES[i];
        });
        wrap.append(prefix, input);
        head.appendChild(wrap);
      }

      const tagEl = document.createElement('span');
      tagEl.className = 'crew-role-tag';
      tagEl.textContent = unlocked
        ? i === 0
          ? 'Aktiv (Spezi-Pausen)'
          : 'Aktiv'
        : 'Im Skilltree freischalten';
      head.appendChild(tagEl);

      const pills = document.createElement('div');
      pills.className = 'crew-role-pills';
      for (const roleId of BOT_ROLE_IDS) {
        const def = BOT_ROLES[roleId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `crew-role-pill${currentRole === roleId ? ' active' : ''}`;
        btn.textContent = `${def.icon} ${def.shortLabel}`;
        btn.title = def.desc;
        btn.addEventListener('click', () => {
          onBotRoleChange?.(i, roleId);
          renderTerminalCrewPane();
        });
        pills.appendChild(btn);
      }

      card.append(head, pills);
      el.terminalCrewGrid.appendChild(card);
    }

    if (el.terminalCrewPager) {
      el.terminalCrewPager.classList.toggle('hidden', totalPages <= 1);
      if (el.terminalCrewPageLabel) {
        el.terminalCrewPageLabel.textContent = `${crewRolesPage + 1} / ${totalPages}`;
      }
      if (el.btnTermCrewPrev) el.btnTermCrewPrev.disabled = crewRolesPage <= 0;
      if (el.btnTermCrewNext) el.btnTermCrewNext.disabled = crewRolesPage >= totalPages - 1;
    }
  }

  function renderShopLogisticsPane() {
    if (!el.shopLogisticsGrid) return;
    const { meta, run } = gameState;
    const buffs = gameState.getBuffs();
    el.btnLogFloorEg?.classList.toggle('active', logisticsFloor === 1);
    el.btnLogFloorOg?.classList.toggle('active', logisticsFloor === 2);

    const floorShops = SHOPS.filter((s) => s.floor === logisticsFloor);
    el.shopLogisticsGrid.textContent = '';

    if (logisticsFloor === 2 && (meta.permUpgrades?.escalatorRepair ?? 0) < 1) {
      const lockNote = document.createElement('div');
      lockNote.className = 'shop-log-empty';
      lockNote.style.gridColumn = '1 / -1';
      lockNote.textContent =
        '🔒 Das 1. Obergeschoss ist noch gesperrt – repariere zuerst die Rolltreppen im Skilltree (sichtbar nach Entdeckung aller 4 EG-Läden).';
      el.shopLogisticsGrid.appendChild(lockNote);
      return;
    }

    for (const shop of floorShops) {
      const auto = meta.shopAutomation?.[shop.id] ?? { stage1Level: 0, bufferLevel: 0, stage2Level: 0, stage3Level: 0 };
      const buf = run?.shopBuffers?.[shop.id] ?? 0;
      const bufCap = getShopBufferCapacity(shop, auto.stage1Level, meta.permUpgrades, auto.bufferLevel ?? 0);

      const card = document.createElement('div');
      card.className = 'shop-log-card';

      const head = document.createElement('div');
      head.className = 'shop-log-head';
      const title = document.createElement('span');
      title.className = 'shop-log-title';
      const dot = document.createElement('span');
      dot.className = 'shop-log-dot';
      dot.style.backgroundColor = shop.color;
      title.append(dot, document.createTextNode(`T${shop.tier} ${shop.name}`));

      const bufEl = document.createElement('span');
      bufEl.className = 'shop-log-buffer';
      if (auto.stage1Level >= 1) {
        bufEl.textContent = `Puffer: ${formatAmountNumber(buf)} / ${formatAmountNumber(bufCap)}`;
      } else {
        bufEl.textContent = 'Noch kein Band';
      }
      head.append(title, bufEl);

      const stagesRow = document.createElement('div');
      stagesRow.className = 'shop-log-stages';

      for (const stage of [1, 4, 2, 3]) {
        const def = SHOP_AUTO_STAGE_DEFS[stage];
        const lv = auto[def.key] ?? 0;
        const maxLv = getShopAutoStageMaxLevel(stage);
        const isMax = lv >= maxLv;
        const unlock = isShopAutoStageUnlocked(shop.id, stage, meta.shopAutomation, meta.permUpgrades);
        const cost = getShopAutoStageCost(shop.id, stage, lv);
        const affordable = unlock.ok && !isMax && meta.cashback + 1e-6 >= cost;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `shop-stage-btn${lv > 0 ? ' owned' : ''}${affordable ? ' affordable' : ''}`;
        btn.disabled = !affordable && unlock.reason !== 'missing_infra';
        btn.title = def.desc;

        const nameLine = document.createElement('span');
        nameLine.className = 'shop-stage-name';
        nameLine.textContent = `${def.icon} ${def.shortName}`;

        const lvLine = document.createElement('span');
        lvLine.className = 'shop-stage-lv';
        if (stage === 1) {
          if (shop.id === 'kiosk') {
            lvLine.textContent = isMax ? '✓ Inklusive' : 'Inkl. ab Trichter';
          } else {
            lvLine.textContent = isMax ? '✓ Gebaut' : 'Einmal-Bau';
          }
        } else {
          lvLine.textContent = isMax ? `Lv. ${lv}/${maxLv} MAX` : `Lv. ${lv} / ${maxLv}`;
        }

        const statLine = document.createElement('span');
        statLine.className = 'shop-stage-stat';
        if (stage === 1) {
          statLine.textContent =
            lv > 0
              ? `Trichter: ${formatAmountNumber(getFunnelUnloadRate(meta.permUpgrades))}/s → Puffer`
              : 'Verbindet Laden mit Trichter';
        } else if (stage === 4) {
          if (auto.stage1Level >= 1) {
            const curCap = getShopBufferCapacity(shop, auto.stage1Level, meta.permUpgrades, lv);
            const nxtCap = isMax
              ? curCap
              : getShopBufferCapacity(shop, auto.stage1Level, meta.permUpgrades, lv + 1);
            statLine.textContent = isMax
              ? `Kap.: ${formatAmountNumber(curCap)}`
              : `${formatAmountNumber(curCap)} → ${formatAmountNumber(nxtCap)}`;
          } else {
            statLine.textContent = '+85 % Puffer / Lv.';
          }
        } else if (stage === 2) {
          statLine.textContent =
            lv > 0
              ? `Kasse: ${formatAmountNumber(getShopBuyMachineRate(shop, lv, meta.permUpgrades, buffs, meta))}/s`
              : 'Kauft Puffer aus';
        } else {
          statLine.textContent =
            lv > 0
              ? `Van: ${formatAmountNumber(getShopFullAutoRate(shop, lv, meta.permUpgrades, buffs, meta))}/s`
              : 'Direkt ab Van';
        }

        const costLine = document.createElement('span');
        costLine.className = 'shop-stage-cost';
        if (isMax) {
          costLine.textContent = stage === 1 ? '✓ Aktiv' : '✓ Maximum';
        } else if (!unlock.ok) {
          if (unlock.reason === 'missing_infra') {
            const pName = PERM_UPGRADES[unlock.requiredPerm]?.shortName ?? 'Skilltree';
            costLine.textContent = `🔒 Erst ${pName} ↗`;
            btn.disabled = false;
          } else {
            costLine.textContent = `🔒 Erst Stufe ${unlock.requiredStage}`;
          }
        } else {
          setMoney(costLine, cost, { prefix: lv === 0 && stage !== 4 ? 'Bau: ' : '+1: ' });
        }

        btn.addEventListener('click', () => {
          if (!unlock.ok && unlock.reason === 'missing_infra' && unlock.requiredPerm) {
            setWorkshopView('skilltree');
            const pDef = PERM_UPGRADES[unlock.requiredPerm];
            if (pDef) {
              renderSkillInspector(pDef.id);
              focusTreePoint(pDef.x, pDef.y, Math.max(treeCam.scale, 0.9), { smooth: true });
            }
            return;
          }
          if (!affordable) return;
          onBuyShopAutoStage?.(shop.id, stage);
          renderPrestigeModal();
        });

        btn.append(nameLine, lvLine, statLine, costLine);
        stagesRow.appendChild(btn);
      }

      card.append(head, stagesRow);
      el.shopLogisticsGrid.appendChild(card);
    }
  }

  function renderSkillInspector(skillId) {
    const { meta } = gameState;
    const def = PERM_UPGRADES[skillId];
    if (!def) return;
    selectedSkillId = skillId;

    const branch = SKILL_BRANCHES[def.branch];
    const isCashback = def.currency === 'cashback';
    const kkLockedInRun = !isCashback && gameState.isRunActivePhase();
    const budget = isCashback ? meta.cashback : meta.kronkorken;
    const level = meta.permUpgrades[skillId] ?? 0;
    const isMax = level >= def.maxLevel;
    const unlocked = isPermUpgradeUnlocked(skillId, meta.permUpgrades, meta);
    const cost = getPermUpgradeCost(skillId, level);
    const affordable = unlocked && !isMax && !kkLockedInRun && budget + 1e-6 >= cost;
    const maxInfo =
      unlocked && !isMax && !kkLockedInRun && def.maxLevel > 1
        ? calculateMaxAffordableUpgrade(skillId, level, budget)
        : { count: 0, totalCost: 0 };

    el.inspTitle.textContent = `${def.icon} ${def.name}`;
    el.inspBranch.textContent = branch.label;
    el.inspBranch.style.background = `color-mix(in srgb, ${branch.color} 15%, transparent)`;
    el.inspBranch.style.color = branch.color;

    if (el.inspTier) {
      el.inspTier.textContent = def.isSynergy
        ? '🔗 Ast-Synergie'
        : def.isKeystone
          ? `✦ Meilenstein · Stufe ${def.tier}`
          : `Stufe ${def.tier}`;
      el.inspTier.className = def.isKeystone || def.isSynergy ? 'tag tag-brass' : 'tag tag-ivory';
    }

    if (el.inspCurrency) {
      el.inspCurrency.textContent = '';
      if (isCashback) {
        el.inspCurrency.className = 'tag tag-brass kk-inline';
        el.inspCurrency.append(createUESymbolSpan(), document.createTextNode('Cashback'));
      } else {
        el.inspCurrency.className = 'tag tag-emerald kk-inline';
        el.inspCurrency.append(createKronkorkenSVG(), document.createTextNode('Kronkorken'));
      }
    }

    el.inspLevel.textContent =
      def.maxLevel === 1
        ? level >= 1
          ? 'Aktiv ✓'
          : '0 / 1'
        : `Lv. ${level} / ${def.maxLevel}${isMax ? ' MAX' : ''}`;
    el.inspDesc.textContent = def.effectLabel;

    el.inspPreview.textContent = '';
    const parents = getSkillParentIds(skillId);
    const hasUnmetMaxParent =
      !unlocked &&
      parents.some((pid) => {
        const reqLv = getRequiredParentLevel(pid, skillId);
        return reqLv > 1 && (meta.permUpgrades[pid] ?? 0) < reqLv;
      });
    if (!unlocked && parents.length > 0) {
      el.inspPreview.append(document.createTextNode('🔒 Voraussetzung: Erst '));
      parents.forEach((pid, idx) => {
        const pDef = PERM_UPGRADES[pid];
        const reqLv = getRequiredParentLevel(pid, skillId);
        const pLv = meta.permUpgrades[pid] ?? 0;
        const pMet = pLv >= reqLv;
        if (idx > 0) {
          el.inspPreview.append(document.createTextNode(' & '));
        }
        const jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'insp-parent-jump';
        jumpBtn.textContent =
          reqLv > 1 && !pMet
            ? `„${pDef.name}“ (${pLv}/${reqLv})`
            : `„${pDef.name}“${pMet ? ' ✓' : ''}`;
        jumpBtn.addEventListener('click', () => {
          renderSkillInspector(pDef.id);
          focusTreePoint(pDef.x, pDef.y, Math.max(treeCam.scale, 0.9), { smooth: true });
        });
        el.inspPreview.append(jumpBtn);
      });
      el.inspPreview.append(
        document.createTextNode(hasUnmetMaxParent ? ' auf MAX ausbauen' : ' freischalten'),
      );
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
    } else if (kkLockedInRun) {
      el.btnInspBuy.className = 'btn btn-ivory';
      el.btnInspBuy.textContent = '🔒 Nur außerhalb des Runs';
    } else if (!unlocked) {
      el.btnInspBuy.className = 'btn btn-ivory';
      el.btnInspBuy.textContent = hasUnmetMaxParent ? '🔒 Vorgänger auf MAX' : 'Gesperrt';
    } else if (isCashback) {
      el.btnInspBuy.className = 'btn btn-brass';
      const label = def.maxLevel === 1 ? 'Freischalten (' : '+1 Kaufen (';
      setMoney(el.btnInspBuy, cost, { prefix: label, suffix: ')' });
    } else {
      el.btnInspBuy.className = 'btn btn-emerald';
      const costPair = document.createElement('span');
      costPair.className = 'btn-cost-pair';
      costPair.append(document.createTextNode(formatInteger(cost)), createKronkorkenSVG());
      el.btnInspBuy.append(
        document.createTextNode(def.maxLevel === 1 ? 'Freischalten (' : 'Kaufen ('),
        costPair,
        document.createTextNode(')'),
      );
    }

    if (el.btnInspBuyMax) {
      const showMax = def.maxLevel > 1 && !isMax && unlocked && !kkLockedInRun;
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
          const costPair = document.createElement('span');
          costPair.className = 'btn-cost-pair';
          costPair.append(document.createTextNode(formatInteger(maxInfo.totalCost)), createKronkorkenSVG());
          el.btnInspBuyMax.append(
            document.createTextNode(`MAX +${maxInfo.count} (`),
            costPair,
            document.createTextNode(')'),
          );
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
      const rate = getShopSpendRate(shop, meta.permUpgrades, buffs, meta);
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

  let affordCacheKey = '';
  let affordCacheResult = false;

  function renderPrestigeModal() {
    affordCacheKey = '';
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
    el.overlayPrestige.querySelector('.modal')?.classList.toggle('modal-skilltree-tall', isTitleMode);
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
    const respecLockedInRun = gameState.isRunActivePhase();
    const hasInvested =
      invested.kronkorken > 0 ||
      invested.cashback > 0 ||
      SHOPS.some((s) => (meta.shopAutomation?.[s.id]?.stage1Level ?? 0) > 0);
    el.skilltreeKkLockChip?.classList.toggle('hidden', !respecLockedInRun);
    el.btnRespecKk.disabled = !hasInvested || respecLockedInRun;
    if (respecLockedInRun) {
      el.btnRespecKk.textContent = '🔒 Respec erst nach Run';
      el.btnRespecKk.title = 'Kronkorken-Upgrades & Respec sind nur außerhalb eines Runs möglich.';
    } else if (!hasInvested) {
      el.btnRespecKk.textContent = '↺ Skilltree zurücksetzen';
      el.btnRespecKk.title = '';
    } else {
      const parts = [];
      if (invested.cashback > 0) parts.push(`+${formatAmountNumber(invested.cashback)} Cashback`);
      if (invested.kronkorken > 0) parts.push(`+${formatInteger(invested.kronkorken)} KK`);
      el.btnRespecKk.textContent =
        parts.length > 0 ? `↺ Zurücksetzen (${parts.join(' & ')})` : '↺ Logistik & Skilltree zurücksetzen';
      el.btnRespecKk.title = '';
    }

    // SVG Bezier-Linien im exakten Stage-Koordinatensystem (1760×660, kollisionsfrei & unter Kacheln maskiert)
    const ns = 'http://www.w3.org/2000/svg';
    el.skilltreeSvg.textContent = '';

    updateCollectionBadges();

    const visibleSkillIds = PERM_UPGRADE_IDS.filter((id) =>
      isPermUpgradeVisible(id, meta.permUpgrades, meta),
    );
    const visibleSet = new Set(visibleSkillIds);
    if (!visibleSet.has(selectedSkillId)) {
      selectedSkillId = visibleSet.has('capacity') ? 'capacity' : (visibleSkillIds[0] ?? 'capacity');
    }

    // SVG-Maske: blendet Verbindungslinien und Achsen exakt unter allen sichtbaren Kacheln & dem Kern aus
    const defsEl = document.createElementNS(ns, 'defs');
    const maskEl = document.createElementNS(ns, 'mask');
    maskEl.setAttribute('id', 'skilltree-line-mask');
    maskEl.setAttribute('maskUnits', 'userSpaceOnUse');
    maskEl.setAttribute('x', '0');
    maskEl.setAttribute('y', '0');
    maskEl.setAttribute('width', String(SKILLTREE_STAGE.width));
    maskEl.setAttribute('height', String(SKILLTREE_STAGE.height));

    const maskBase = document.createElementNS(ns, 'rect');
    maskBase.setAttribute('x', '0');
    maskBase.setAttribute('y', '0');
    maskBase.setAttribute('width', String(SKILLTREE_STAGE.width));
    maskBase.setAttribute('height', String(SKILLTREE_STAGE.height));
    maskBase.setAttribute('fill', '#ffffff');
    maskEl.appendChild(maskBase);

    const coreCut = document.createElementNS(ns, 'circle');
    coreCut.setAttribute('cx', String(SKILLTREE_STAGE.coreX));
    coreCut.setAttribute('cy', String(SKILLTREE_STAGE.coreY));
    coreCut.setAttribute('r', String(SKILLTREE_STAGE.coreRadius + 1));
    coreCut.setAttribute('fill', '#000000');
    maskEl.appendChild(coreCut);

    for (const id of visibleSkillIds) {
      const nDef = PERM_UPGRADES[id];
      const cutRect = document.createElementNS(ns, 'rect');
      cutRect.setAttribute('x', String(nDef.x - SKILLTREE_STAGE.nodeWidth / 2));
      cutRect.setAttribute('y', String(nDef.y - SKILLTREE_STAGE.nodeHeight / 2));
      cutRect.setAttribute('width', String(SKILLTREE_STAGE.nodeWidth));
      cutRect.setAttribute('height', String(SKILLTREE_STAGE.nodeHeight));
      cutRect.setAttribute('rx', '12');
      cutRect.setAttribute('ry', '12');
      cutRect.setAttribute('fill', '#000000');
      maskEl.appendChild(cutRect);
    }
    defsEl.appendChild(maskEl);
    el.skilltreeSvg.appendChild(defsEl);

    const maskedGroup = document.createElementNS(ns, 'g');
    maskedGroup.setAttribute('mask', 'url(#skilltree-line-mask)');
    el.skilltreeSvg.appendChild(maskedGroup);

    // Dezente Quadranten-Trennlinien im Hintergrund
    const hAxis = document.createElementNS(ns, 'line');
    hAxis.setAttribute('x1', '36');
    hAxis.setAttribute('y1', String(SKILLTREE_STAGE.coreY));
    hAxis.setAttribute('x2', String(SKILLTREE_STAGE.width - 36));
    hAxis.setAttribute('y2', String(SKILLTREE_STAGE.coreY));
    hAxis.setAttribute('stroke', 'var(--border-paper)');
    hAxis.setAttribute('stroke-width', '1');
    hAxis.setAttribute('stroke-dasharray', '4 8');
    hAxis.setAttribute('opacity', '0.42');
    maskedGroup.appendChild(hAxis);

    const vAxis = document.createElementNS(ns, 'line');
    vAxis.setAttribute('x1', String(SKILLTREE_STAGE.coreX));
    vAxis.setAttribute('y1', '26');
    vAxis.setAttribute('x2', String(SKILLTREE_STAGE.coreX));
    vAxis.setAttribute('y2', String(SKILLTREE_STAGE.height - 26));
    vAxis.setAttribute('stroke', 'var(--border-paper)');
    vAxis.setAttribute('stroke-width', '1');
    vAxis.setAttribute('stroke-dasharray', '4 8');
    vAxis.setAttribute('opacity', '0.42');
    maskedGroup.appendChild(vAxis);

    for (const id of visibleSkillIds) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const parents = getSkillParentIds(id);
      const sourceIds = parents.length > 0 ? parents : [null];
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades, meta);
      const owned = (meta.permUpgrades[id] ?? 0) > 0;

      for (const pid of sourceIds) {
        if (pid !== null && !visibleSet.has(pid)) continue;
        const pX = pid ? PERM_UPGRADES[pid].x : SKILLTREE_STAGE.coreX;
        const pY = pid ? PERM_UPGRADES[pid].y : SKILLTREE_STAGE.coreY;
        const parentOwned = pid ? (meta.permUpgrades[pid] ?? 0) > 0 : true;
        const isVertical = Math.abs(pX - def.x) < 2;
        const midX = (pX + def.x) / 2;
        const d = isVertical
          ? `M ${pX} ${pY} L ${def.x} ${def.y}`
          : `M ${pX} ${pY} C ${midX} ${pY}, ${midX} ${def.y}, ${def.x} ${def.y}`;

        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        if (def.isSynergy) {
          path.setAttribute(
            'stroke',
            owned
              ? 'var(--brass-bright)'
              : parentOwned
                ? 'var(--brass)'
                : 'var(--tree-line-locked)',
          );
          path.setAttribute('stroke-width', owned ? '3.4' : parentOwned ? '2.4' : '1.8');
          if (!owned) path.setAttribute('stroke-dasharray', '6 4');
        } else {
          path.setAttribute(
            'stroke',
            owned
              ? branch.color
              : unlocked
                ? 'var(--tree-line-unlocked)'
                : 'var(--tree-line-locked)',
          );
          path.setAttribute('stroke-width', owned ? '3.2' : unlocked ? '2.2' : '1.8');
          if (!unlocked) path.setAttribute('stroke-dasharray', '7 5');
        }
        path.setAttribute('stroke-linecap', 'round');
        maskedGroup.appendChild(path);
      }
    }

    // Sichtbare Skilltree-Knoten über 4 Äste + goldene Synergie-Brücken
    el.skilltreeNodes.textContent = '';
    for (const id of visibleSkillIds) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const isCashback = def.currency === 'cashback';
      const kkLockedInRun = !isCashback && gameState.isRunActivePhase();
      const budget = isCashback ? meta.cashback : meta.kronkorken;
      const level = meta.permUpgrades[id] ?? 0;
      const isMax = level >= def.maxLevel;
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades, meta);
      const cost = getPermUpgradeCost(id, level);
      const affordable = unlocked && !isMax && !kkLockedInRun && budget + 1e-6 >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.skillId = id;
      btn.className = `skill-node currency-${def.currency}${level > 0 ? ' owned' : ''}${isMax ? ' maxed' : ''}${affordable ? ' affordable' : ''}${unlocked ? '' : ' locked'}${kkLockedInRun && !isMax ? ' run-locked' : ''}${def.isKeystone ? ' keystone' : ''}${def.isSynergy ? ' synergy' : ''}${id === selectedSkillId ? ' selected' : ''}`;
      btn.style.left = `${def.x}px`;
      btn.style.top = `${def.y}px`;
      btn.style.setProperty('--branch-color', branch.color);

      const topRow = document.createElement('div');
      topRow.className = 'skill-node-top';
      const iconSpan = document.createElement('span');
      iconSpan.textContent = def.icon;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'skill-node-name';
      nameSpan.textContent = def.shortName;
      topRow.append(iconSpan, nameSpan);

      const metaRow = document.createElement('div');
      metaRow.className = 'skill-node-meta';
      const lvSpan = document.createElement('span');
      lvSpan.textContent =
        def.maxLevel === 1 ? (level >= 1 ? '✓' : '0/1') : `${level}/${def.maxLevel}`;
      const costSpan = document.createElement('span');
      costSpan.className = 'skill-node-cost';
      if (isMax) {
        costSpan.textContent = def.maxLevel === 1 ? 'AKTIV' : 'MAX';
      } else if (isCashback) {
        costSpan.appendChild(document.createTextNode(formatAmountNumber(cost)));
        costSpan.appendChild(createUESymbolSpan());
      } else {
        costSpan.appendChild(document.createTextNode(formatInteger(cost)));
        costSpan.appendChild(createKronkorkenSVG());
      }
      metaRow.append(lvSpan, costSpan);

      if (justBoughtSkillId === id) {
        btn.classList.add('just-bought');
      }

      btn.append(topRow, metaRow);
      // Hover aktualisiert nur die Vorschau ohne 2-Klick-Kauf auszulösen
      btn.addEventListener('mouseenter', () => {
        if (!treeCam.dragging) renderSkillInspector(id);
      });
      btn.addEventListener('focus', () => renderSkillInspector(id));
      // 1. Klick wählt sicher aus; 2. Klick auf denselben bereits angeklickten Knoten kauft direkt +1!
      btn.addEventListener('click', () => {
        if (performance.now() < treeCam.suppressClickUntil) return;
        const alreadyClicked = clickedSkillId === id;
        clickedSkillId = id;
        renderSkillInspector(id);
        if (alreadyClicked && affordable) {
          lastSkillNodeBuyAt = performance.now();
          triggerSkillBuyFeedback(id);
          onBuyPermUpgrade(id);
          renderPrestigeModal();
        }
      });
      btn.addEventListener('dblclick', () => {
        if (performance.now() < treeCam.suppressClickUntil) return;
        if (performance.now() - lastSkillNodeBuyAt < 350) return;
        clickedSkillId = id;
        renderSkillInspector(id);
        if (affordable) {
          lastSkillNodeBuyAt = performance.now();
          triggerSkillBuyFeedback(id);
          onBuyPermUpgrade(id);
          renderPrestigeModal();
        }
      });
      el.skilltreeNodes.appendChild(btn);
    }

    renderSkillInspector(selectedSkillId);
    if (el.tabViewCrew) {
      el.tabViewCrew.textContent = hasCrewControl(meta.permUpgrades)
        ? '📋 Crew-Kontrolle'
        : '🔒 Crew-Kontrolle';
    }
    if (workshopView === 'logistics') {
      renderShopLogisticsPane();
    } else if (workshopView === 'crew') {
      renderTerminalCrewPane();
    } else if (!treeCam.initialized) {
      focusTreeCenter({ smooth: false });
    } else {
      applyTreeTransform(false);
    }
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

  function renderTitleSlots() {
    if (!el.titleSlotsBar || !gameState.getSlotSummaries) return;
    const summaries = gameState.getSlotSummaries();
    el.titleSlotsBar.textContent = '';

    for (const slot of summaries) {
      const card = document.createElement('div');
      card.className = `save-slot-card${slot.active ? ' active' : ''}`;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-pressed', slot.active ? 'true' : 'false');

      const top = document.createElement('div');
      top.className = 'save-slot-top';
      const name = document.createElement('span');
      name.className = 'save-slot-name';
      name.textContent = slot.label;
      top.appendChild(name);

      const topRight = document.createElement('div');
      topRight.className = 'save-slot-top-right';

      if (slot.active) {
        const pill = document.createElement('span');
        pill.className = 'save-slot-pill';
        pill.textContent = 'Aktiv';
        topRight.appendChild(pill);
      }

      if (!slot.isEmpty) {
        const wipeBtn = document.createElement('button');
        wipeBtn.type = 'button';
        const isArmed = armedWipeSlot === slot.slotIndex;
        wipeBtn.className = `save-slot-wipe-btn${isArmed ? ' armed' : ''}`;
        wipeBtn.title = isArmed
          ? `${slot.label} endgültig löschen (erneut klicken)`
          : `${slot.label} löschen`;
        wipeBtn.setAttribute('aria-label', wipeBtn.title);
        if (isArmed) {
          wipeBtn.textContent = 'Löschen?';
        } else {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('width', '13');
          svg.setAttribute('height', '13');
          svg.setAttribute('fill', 'none');
          svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '2');
          svg.setAttribute('stroke-linecap', 'round');
          svg.setAttribute('stroke-linejoin', 'round');
          svg.setAttribute('aria-hidden', 'true');
          for (const d of [
            'M3 6h18',
            'M8 6V4h8v2',
            'M19 6l-1 14H6L5 6',
            'M10 11v6',
            'M14 11v6',
          ]) {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', d);
            svg.appendChild(path);
          }
          wipeBtn.appendChild(svg);
        }
        wipeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (armedWipeSlot !== slot.slotIndex) {
            armedWipeSlot = slot.slotIndex;
            if (armedWipeSlotTimerId) window.clearTimeout(armedWipeSlotTimerId);
            armedWipeSlotTimerId = window.setTimeout(() => {
              armedWipeSlot = -1;
              armedWipeSlotTimerId = null;
              renderTitleSlots();
            }, 4000);
            renderTitleSlots();
            return;
          }
          armedWipeSlot = -1;
          if (armedWipeSlotTimerId) {
            window.clearTimeout(armedWipeSlotTimerId);
            armedWipeSlotTimerId = null;
          }
          onWipeSlot?.(slot.slotIndex);
        });
        topRight.appendChild(wipeBtn);
      }

      if (topRight.childNodes.length > 0) {
        top.appendChild(topRight);
      }

      const metaLine = document.createElement('div');
      metaLine.className = `save-slot-meta${slot.isEmpty ? ' save-slot-empty' : ''}`;
      if (slot.isEmpty) {
        metaLine.textContent = 'Leerer Slot';
      } else {
        const parts = [`Run #${slot.runNumber}`];
        if (slot.kronkorken > 0) parts.push(`${formatInteger(slot.kronkorken)} KK`);
        if (slot.victories > 0) parts.push(`🏆 ${slot.victories}`);
        else if (slot.foundRelicsCount > 0) parts.push(`📄 ${slot.foundRelicsCount}/${MALL_RELICS.length}`);
        metaLine.textContent = parts.join(' • ');
      }

      card.append(top, metaLine);

      const triggerSelect = () => {
        if (slot.active) return;
        disarmConfirmButtons();
        onSelectSlot?.(slot.slotIndex);
      };
      card.addEventListener('click', triggerSelect);
      card.addEventListener('keydown', (e) => {
        if (e.target !== card) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerSelect();
        }
      });

      el.titleSlotsBar.appendChild(card);
    }
  }

  function renderTitleSummary() {
    renderTitleSlots();
    const { meta } = gameState;
    const hasProgress =
      meta.runNumber > 1 ||
      meta.kronkorken > 0 ||
      meta.cashback > 0 ||
      meta.bestRunSpent > 0 ||
      meta.foundRelics.length > 0 ||
      meta.secretEndingUnlocked;
    el.titleSaveSummary.classList.toggle('hidden', !hasProgress);
    el.btnTitlePrestige.classList.toggle('hidden', !hasProgress);

    if (el.titleVersionBadge) {
      el.titleVersionBadge.textContent = `v${formatDisplayVersion(getAppVersion())}`;
    }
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
    affordCacheKey = '';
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
    el.overlaySecretDeal?.classList.toggle('hidden', phase !== 'secretDeal');
    el.overlaySecretEnding?.classList.toggle('hidden', phase !== 'secretEnding');
    el.overlayPause.classList.toggle('hidden', phase !== 'paused');
    el.overlayPrestige.classList.toggle('hidden', !inSkilltree);
    el.overlayVictory.classList.toggle('hidden', phase !== 'victory');

    // Warn-Vignette sofort aktualisieren (auch in statischen Menüs & bei Zugriff!)
    const showPoliceVignette =
      isBusted ||
      (phase === 'prestige' && ctx === 'police') ||
      (phase === 'playing' &&
        !gameState.run?.endlessContinued &&
        (gameState.run?.policeChaseActive || (gameState.run?.timeRemaining ?? 999) <= 15));
    el.vignette.classList.toggle('hidden', !showPoliceVignette);
    el.vignette.classList.toggle('intense', isBusted);

    if (phase !== 'slotmachine') {
      cancelSlotSpin();
    }
    disarmConfirmButtons();

    if (phase !== 'title' && phase !== 'paused' && phase !== 'playing' && !inSkilltree) {
      closeCollection();
    }
    if (phase !== 'paused' && !inSkilltree) {
      closeCrewRoles();
    }
    if (!inSkilltree) {
      closeSkilltreeTour();
    }
    if (phase !== 'playing') {
      closeFirstRunIntro();
      closeEventModal();
      if (!collectionOpen) {
        closeRelicDoc();
      }
    }
    updateTouchControlsVisibility();
    if (phase !== 'title' && phase !== 'paused') {
      closeHowto();
      closeSettings();
      closeCredits();
      closeFeedback();
    }

    el.muteText.textContent = meta.muted ? 'Ton Aus' : 'Ton An';
    updateCollectionBadges();

    if (phase === 'title') renderTitleSummary();
    if (!inSkilltree || !treeCam.wasOpen) {
      treeCam.pointerId = null;
      treeCam.dragging = false;
      treeCam.startedOnNode = false;
      treeCam.suppressClickUntil = 0;
      clickedSkillId = null;
      el.skilltreeBoard?.classList.remove('dragging');
    }
    if (inSkilltree) {
      if (!treeCam.wasOpen) {
        treeCam.initialized = false;
      }
      renderPrestigeModal();
    }
    treeCam.wasOpen = inSkilltree;
    if (phase === 'slotmachine') renderSlotmachineModal();
    if (phase === 'secretDeal') renderSecretDealModal();
    if (phase === 'secretEnding') renderSecretEndingModal();
    if (phase === 'victory') renderVictoryModal();
  }

  let viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  let viewportH = typeof window !== 'undefined' ? window.innerHeight : 720;
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      viewportW = window.innerWidth;
      viewportH = window.innerHeight;
      if (treeCam.wasOpen) {
        if (treeCam.activeFocus === 'fit') focusTreeFit({ smooth: false });
        else if (treeCam.activeFocus === 'center') focusTreeCenter({ smooth: false });
        else if (treeCam.activeFocus && SKILL_BRANCHES[treeCam.activeFocus]) {
          focusTreeBranch(treeCam.activeFocus, { smooth: false });
        } else {
          const clamped = clampTreeCamera(treeCam.x, treeCam.y, treeCam.scale);
          treeCam.x = clamped.x;
          treeCam.y = clamped.y;
          treeCam.scale = clamped.scale;
          applyTreeTransform(false);
        }
      }
    });
  }

  function updateHUD({ floor, activeZone, activeAction, nearParkedCarrier = false, liveSpendPerSec = 0, precomputedBuffs = null, precomputedAutoStats = null }) {
    const { meta, run, phase } = gameState;
    const maxCap = getEffectiveCarryCapacity(meta.permUpgrades, run.parkedCarrier?.type ?? null);
    const fillRatio = maxCap > 0 ? Math.min(1, run.carriedCash / maxCap) : 0;
    const buffs = precomputedBuffs || gameState.getBuffs();
    const hasAutoE = (meta.permUpgrades.autoInteract ?? 0) >= 1;
    const hasMobile = (meta.permUpgrades.mobileBanking ?? 0) >= 1;
    const hasTurbo = (meta.permUpgrades.turboSkill ?? 0) >= 1;

    // Vignette & Timer (im Endlos-Modus kein roter Countdown mehr; bei aktiver Polizei-Verfolgung Flucht-Modus!)
    const ctx = phase === 'upgrades' ? 'terminal' : (gameState.skilltreeContext || 'police');
    const chaseActive = phase === 'playing' && !run.endlessContinued && Boolean(run.policeChaseActive);
    const urgent = phase === 'playing' && !run.endlessContinued && (chaseActive || run.timeRemaining <= 15);
    const showVignette = urgent || (phase === 'prestige' && ctx === 'police');
    el.vignette.classList.toggle('hidden', !showVignette);
    el.vignette.classList.toggle('intense', chaseActive);
    if (el.timerCaptionText) {
      setTextCached(
        el.timerCaptionText,
        run.endlessContinued
          ? 'ENDLOS-MODUS • LAUFZEIT'
          : chaseActive
            ? '🚨 FLUCHT • POLIZEI JAGT DICH'
            : 'POLIZEI TRIFFT EIN IN',
      );
    }
    setTextCached(
      el.timer,
      run.endlessContinued
        ? `∞ ${formatTimer(run.elapsed)}`
        : chaseActive
          ? `🚨 ${formatTimer(run.policeChaseElapsed ?? 0)}`
          : formatTimer(run.timeRemaining),
    );
    el.timer.classList.toggle('danger', urgent);
    el.endlessTag.classList.toggle('hidden', !run.endlessContinued);

    // Live-Ausgaben/s
    setMoney(el.liveRate, liveSpendPerSec, { prefix: '⚡ ', suffix: '/s' });
    const anyBuffActive =
      run.goldCaseTimer > 0 ||
      run.turboActiveTimer > 0 ||
      run.flashSaleTimer > 0 ||
      run.speziHypeTimer > 0;
    el.liveRate.classList.toggle('tag-brass', anyBuffActive);
    el.liveRate.classList.toggle('tag-live', !anyBuffActive);

    // Aktive Boost-Banner
    el.buffGoldCase.classList.toggle('hidden', run.goldCaseTimer <= 0);
    if (run.goldCaseTimer > 0) {
      setTextCached(
        el.buffGoldCase,
        `💼 GOLDKOFFER 5× TEMPO • ${run.goldCaseTimer.toFixed(1).replace('.', ',')}s`,
      );
    }
    el.buffTurbo.classList.toggle('hidden', run.turboActiveTimer <= 0);
    const turboCfg = getTurboConfig(meta.permUpgrades);
    if (run.turboActiveTimer > 0) {
      const tMultFmt = Number.isInteger(turboCfg.multiplier)
        ? String(turboCfg.multiplier)
        : turboCfg.multiplier.toFixed(1).replace('.', ',');
      setTextCached(
        el.buffTurbo,
        `⚡ TURBO ${tMultFmt}× KASSE • ${run.turboActiveTimer.toFixed(1).replace('.', ',')}s`,
      );
    }
    if (el.buffFlashSale) {
      const hasSale = run.flashSaleTimer > 0 && run.flashSaleShopId;
      el.buffFlashSale.classList.toggle('hidden', !hasSale);
      if (hasSale) {
        const saleShop = getShopById(run.flashSaleShopId);
        setTextCached(
          el.buffFlashSale,
          `🔥 VIP-SALE 4× (${saleShop?.shortName ?? 'Laden'}) • ${run.flashSaleTimer.toFixed(1).replace('.', ',')}s`,
        );
      }
    }
    if (el.buffSpeziHype) {
      el.buffSpeziHype.classList.toggle('hidden', run.speziHypeTimer <= 0);
      if (run.speziHypeTimer > 0) {
        setTextCached(
          el.buffSpeziHype,
          `🥤 SPEZI-HYPE +50 % • ${run.speziHypeTimer.toFixed(1).replace('.', ',')}s`,
        );
      }
    }

    // Oben Links
    setTextCached(el.runBadge, `RUN #${meta.runNumber}`);
    setTextCached(el.floorBadge, floor === 2 ? 'OG (1. Stock)' : 'EG');
    const botCount = getTotalBotCount(meta.permUpgrades);
    setTextCached(el.botsBadge, `${botCount} ${botCount === 1 ? 'Bot' : 'Bots'}`);

    const bestShop = getHighestUnlockedShop(run.runSpent);
    const bestRate = getShopSpendRate(bestShop, meta.permUpgrades, buffs, meta);
    setMoney(el.bestShop, bestRate, {
      prefix: `Top-Laden: ${bestShop.shortName} (${bestShop.floorLabel} • `,
      suffix: '/s)',
    });

    const autoStats =
      precomputedAutoStats || getAutomationStats(meta.permUpgrades, run.runSpent, buffs, meta);
    el.autoBadge.classList.toggle('active', autoStats.beltsActive);
    if (!autoStats.beltsActive) {
      setTextCached(el.autoBadge, `${autoStats.stageLabel} ([U] Skilltree)`);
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

    // Oben Rechts: Banking-Modus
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

    // Im Run: nur Cashback-Upgrades & Laden-Logistik als „Upgrade bereit“ werten (Kronkorken erst nach dem Run!)
    const inRunNow = gameState.isRunActivePhase();
    const nextAffordKey = `${inRunNow ? 1 : 0}|${Math.floor(meta.cashback)}|${meta.kronkorken}|${meta.discoveredShopIds?.length ?? 0}|${meta.permUpgrades?.escalatorRepair ?? 0}`;
    let anyAffordable = affordCacheResult;
    if (nextAffordKey !== affordCacheKey) {
      affordCacheKey = nextAffordKey;
      anyAffordable = false;
      for (const id of PERM_UPGRADE_IDS) {
        const def = PERM_UPGRADES[id];
        if (inRunNow && def.currency === 'kronkorken') continue;
        const level = meta.permUpgrades[id] ?? 0;
        if (level >= def.maxLevel || !isPermUpgradeUnlocked(id, meta.permUpgrades, meta)) continue;
        const cost = getPermUpgradeCost(id, level);
        const budget = def.currency === 'cashback' ? meta.cashback : meta.kronkorken;
        if (budget + 1e-6 >= cost) {
          anyAffordable = true;
          break;
        }
      }
      if (!anyAffordable) {
        for (const shop of SHOPS) {
          for (const stage of [1, 4, 2, 3]) {
            const lv = meta.shopAutomation?.[shop.id]?.[SHOP_AUTO_STAGE_DEFS[stage].key] ?? 0;
            if (lv >= getShopAutoStageMaxLevel(stage)) continue;
            if (!isShopAutoStageUnlocked(shop.id, stage, meta.shopAutomation, meta.permUpgrades).ok) continue;
            if (meta.cashback + 1e-6 >= getShopAutoStageCost(shop.id, stage, lv)) {
              anyAffordable = true;
              break;
            }
          }
          if (anyAffordable) break;
        }
      }
      affordCacheResult = anyAffordable;
    }

    // Unten Links: Bargeld & Aufhebe-Rate (Euro-Scheinfarbe direkt am HUD-Badge!)
    const activeBillStyle = getBillStyle(meta.permUpgrades);
    const billBadgeKey = `BILL:${activeBillStyle.label}:${activeBillStyle.color}`;
    if (el.billBadge.__hudCacheKey !== billBadgeKey) {
      el.billBadge.__hudCacheKey = billBadgeKey;
      el.billBadge.className = 'tag hud-bill-euro';
      el.billBadge.style.borderColor = activeBillStyle.color;
      el.billBadge.style.backgroundColor = `color-mix(in srgb, ${activeBillStyle.color} 22%, var(--paper-alt))`;
      el.billBadge.style.color = 'var(--ink)';
      el.billBadge.textContent = '';
      const dot = document.createElement('span');
      dot.className = 'bill-swatch-dot';
      dot.style.backgroundColor = activeBillStyle.color;
      dot.style.borderColor = activeBillStyle.bandColor;
      el.billBadge.append(dot, document.createTextNode(activeBillStyle.name));
    }
    setMoney(el.carried, run.carriedCash);
    setMoney(el.capacity, maxCap);
    setWidthPctCached(el.carryFill, fillRatio * 100);
    const pickupRate = getPickupRate(meta.permUpgrades);
    setMoney(el.pickupRateLine, pickupRate, { prefix: 'Aufhebe-Tempo: ', suffix: '/s' });

    // Unten Mitte: [Q] Turbo (inkl. Touch-Turbo-Button!)
    el.turboWidget.classList.toggle('hidden', !hasTurbo);
    el.btnTouchTurbo?.classList.toggle('hidden', !hasTurbo);
    if (hasTurbo) {
      if (run.turboActiveTimer > 0) {
        setTextCached(el.turboStatus, `AKTIV ${run.turboActiveTimer.toFixed(1).replace('.', ',')}s`);
        el.turboStatus.className = 'turbo-status active';
        setWidthPctCached(el.turboFill, (run.turboActiveTimer / turboCfg.duration) * 100);
      } else if (run.turboCooldown > 0) {
        setTextCached(el.turboStatus, `LÄDT ${run.turboCooldown.toFixed(1).replace('.', ',')}s`);
        el.turboStatus.className = 'turbo-status cooldown';
        setWidthPctCached(el.turboFill, Math.max(0, 100 - (run.turboCooldown / turboCfg.cooldown) * 100));
      } else {
        setTextCached(el.turboStatus, 'BEREIT [Q]');
        el.turboStatus.className = 'turbo-status';
        setWidthPctCached(el.turboFill, 100);
      }
    }

    // Unten Rechts: Cashback & Kronkorken
    const cbPct = Math.round(getCashbackRate(meta.permUpgrades) * 100);
    if (el.cashbackLabel) {
      setTextCached(el.cashbackLabel, `CASHBACK (${cbPct} %)`);
    }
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
      if (phase === 'playing' && nearParkedCarrier && run.parkedCarrier) {
        const parkedNames = {
          basket: 'Einkaufskorb',
          trolley: 'Einkaufswagen',
          forklift: 'Hubwagen',
        };
        const lbl = parkedNames[run.parkedCarrier.type] ?? 'Träger';
        el.prompt.classList.remove('hidden', 'locked');
        setTextCached(el.promptText, `🅿️ [E] – ${lbl} wieder aufnehmen`);
        setMoney(el.promptSub, run.parkedCarrier.cash ?? 0, {
          prefix: 'Geparktes Bargeld: ',
        });
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.add('hidden');
      }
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
              ? touchModeActive
                ? 'Nehme Huebenthaler auf… (Tippen zum Stoppen)'
                : 'Nehme Huebenthaler auf…'
              : touchModeActive
                ? '👆 Transporter oder hier antippen – Aufnehmen'
                : '[F] gedrückt halten – Huebenthaler aufnehmen',
        );
        setMoney(el.promptSub, pickupRate, { prefix: 'Tempo: ', suffix: '/Sek.' });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, fillRatio * 100);
      }
    } else if (activeZone.type === 'terminal') {
      el.prompt.classList.remove('locked');
      setTextCached(
        el.promptText,
        touchModeActive
          ? '🖥️ Terminal oder hier antippen – Skilltree öffnen'
          : '🖥️ [F] / [U] – Skilltree öffnen',
      );
      setMoney(el.promptSub, meta.cashback, {
        prefix: anyAffordable ? 'Upgrade bereit • Cashback: ' : 'Cashback: ',
      });
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'slotmachine') {
      el.prompt.classList.remove('locked');
      setTextCached(
        el.promptText,
        touchModeActive
          ? '🪙 Automat oder hier antippen – Öffnen'
          : '🪙 [F] – Geheimer Huebenthaler-Automat',
      );
      setTextCached(el.promptSub, 'Cashback-Einsatz • Chance auf Gewinne & Bonus-Kronkorken');
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'secretDeal') {
      const dealCheck = gameState.canSignSecretDeal();
      el.prompt.classList.toggle('locked', !dealCheck.relicsReady);
      setTextCached(
        el.promptText,
        dealCheck.relicsReady
          ? touchModeActive
            ? '🏛️ Pult antippen – Mall-Kaufvertrag & Polizei-Deal'
            : '🏛️ [F] – Mall-Kaufvertrag & Polizei-Deal'
          : `🔒 ${touchModeActive ? 'Pult antippen' : '[F]'} – Geheimes Vertragspult (${dealCheck.foundCount}/${dealCheck.requiredRelics} Akten)`,
      );
      setTextCached(
        el.promptSub,
        dealCheck.relicsReady
          ? 'Alle 5 Akten komplett – schalte das geheime 2. Ending frei!'
          : 'Finde alle 5 versteckten Mall-Akten (Hinweise im Trophäen-Buch [C])',
      );
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'belt') {
      if (!autoStats.beltsActive) {
        el.prompt.classList.add('hidden');
        return anyAffordable;
      }
      el.prompt.classList.remove('locked');
      const funnelRateTxt = `${formatAmountNumber(autoStats.beltUnloadRate)}/s`;
      const activeBandShops = SHOPS.filter((s) => {
        if (!isShopUnlocked(s, run.runSpent)) return false;
        if (s.floor === 2 && !autoStats.elevatorActive) return false;
        return (meta.shopAutomation?.[s.id]?.stage1Level ?? 0) >= 1;
      });
      if (activeBandShops.length === 0) {
        setTextCached(el.promptText, `📦 Einwurf-Trichter bereit (${funnelRateTxt}) – noch kein Laden angebunden`);
        setTextCached(
          el.promptSub,
          'Schalte im Terminal unter „Laden-Logistik“ Stufe 1 (Band) für einen Laden frei!',
        );
        el.promptBarWrap.classList.add('hidden');
      } else {
        let totalBuf = 0;
        let totalCap = 0;
        for (const s of activeBandShops) {
          totalBuf += run.shopBuffers?.[s.id] ?? 0;
          totalCap += getShopBufferCapacity(
            s,
            meta.shopAutomation?.[s.id]?.stage1Level ?? 0,
            meta.permUpgrades,
            meta.shopAutomation?.[s.id]?.bufferLevel ?? 0,
          );
        }
        const multi = activeBandShops.length >= 2;
        const targetLabel = multi
          ? `${activeBandShops.length} Läden`
          : activeBandShops[0].name;
        const allFull = totalCap > 0 && totalBuf >= totalCap - 0.01;
        const funnelBuf = run.funnelBuffer ?? 0;
        const funnelCap = autoStats.funnelBufferCap ?? 0;
        const hasFunnelStored = funnelBuf > 0.05;
        const funnelFull = funnelCap > 0 && funnelBuf >= funnelCap - 0.01;
        if (run.carriedCash <= 0.01) {
          if (hasFunnelStored) {
            setTextCached(
              el.promptText,
              funnelFull
                ? `⚠️ Trichter-Puffer voll → ${targetLabel} (${funnelRateTxt})`
                : `📦 Trichter-Puffer aktiv → ${targetLabel} (${funnelRateTxt})`,
            );
            setTextCached(
              el.promptSub,
              `Trichter-Puffer: ${formatAmountNumber(funnelBuf)} / ${formatAmountNumber(funnelCap)} HT • ${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`,
            );
            el.promptBarWrap.classList.remove('hidden');
            setWidthPctCached(el.promptBar, funnelCap > 0 ? (funnelBuf / funnelCap) * 100 : 0);
          } else {
            setTextCached(el.promptText, `📦 Band-Einwurf → ${targetLabel} (${funnelRateTxt})`);
            setTextCached(
              el.promptSub,
              multi
                ? 'Verteilt gleichmäßig auf alle angebundenen Laden-Puffer!'
                : (meta.shopAutomation?.[activeBandShops[0].id]?.stage2Level ?? 0) >= 1
                  ? 'Mit Bargeld hier einwerfen → Kaufmaschine am Laden kauft automatisch aus!'
                  : 'Mit Bargeld hier einwerfen → füllt den 3D-Laden-Puffer (am Laden kassieren!)',
            );
            el.promptBarWrap.classList.add('hidden');
          }
        } else {
          setTextCached(
            el.promptText,
            allFull && funnelFull
              ? multi
                ? '⚠️ Trichter- & Laden-Puffer voll – dort kassieren oder Stufe 2 (Kaufmaschine) bauen!'
                : `⚠️ Trichter- & ${activeBandShops[0].shortName}-Puffer voll – dort kassieren oder Stufe 2 bauen!`
              : allFull
                ? `📦 Lagert im Trichter-Puffer (${funnelRateTxt})…`
                : `➡️ Verteilt auf ${targetLabel} (${funnelRateTxt})…`,
          );
          setTextCached(
            el.promptSub,
            hasFunnelStored || allFull
              ? `Trichter-Puffer: ${formatAmountNumber(funnelBuf)} / ${formatAmountNumber(funnelCap)} HT • ${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`
              : `${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`,
          );
          el.promptBarWrap.classList.remove('hidden');
          const barPct =
            hasFunnelStored || allFull
              ? funnelCap > 0
                ? (funnelBuf / funnelCap) * 100
                : 0
              : totalCap > 0
                ? (totalBuf / totalCap) * 100
                : 0;
          setWidthPctCached(el.promptBar, barPct);
        }
      }
    } else if (activeZone.type === 'elevator') {
      const funnelRateTxt = `${formatAmountNumber(autoStats.autoUnloadRate)}/s`;
      const activeBandShops = SHOPS.filter((s) => {
        if (!isShopUnlocked(s, run.runSpent)) return false;
        return (meta.shopAutomation?.[s.id]?.stage1Level ?? 0) >= 1;
      });
      if (!autoStats.elevatorActive) {
        el.prompt.classList.add('locked');
        setTextCached(el.promptText, 'Geld-Aufzug (1. Stock) noch inaktiv');
        setTextCached(
          el.promptSub,
          hasMobile
            ? 'Im Skilltree ([U]) unter „Automation & Crew“ den 1.-OG-Geld-Aufzug freischalten'
            : 'Am Terminal beim Van „1.-OG-Geld-Aufzug“ im Skilltree freischalten',
        );
        el.promptBarWrap.classList.add('hidden');
      } else if (activeBandShops.length === 0) {
        el.prompt.classList.remove('locked');
        setTextCached(el.promptText, `Geld-Aufzug bereit (${funnelRateTxt}) – noch kein Band-Laden aktiv`);
        setTextCached(el.promptSub, 'Schalte im Terminal unter „Laden-Logistik“ Stufe 1 für einen Laden frei!');
        el.promptBarWrap.classList.add('hidden');
      } else {
        let totalBuf = 0;
        let totalCap = 0;
        for (const s of activeBandShops) {
          totalBuf += run.shopBuffers?.[s.id] ?? 0;
          totalCap += getShopBufferCapacity(
            s,
            meta.shopAutomation?.[s.id]?.stage1Level ?? 0,
            meta.permUpgrades,
            meta.shopAutomation?.[s.id]?.bufferLevel ?? 0,
          );
        }
        const multi = activeBandShops.length >= 2;
        const targetLabel = multi ? `${activeBandShops.length} Läden` : activeBandShops[0].name;
        const allFull = totalCap > 0 && totalBuf >= totalCap - 0.01;
        const funnelBuf = run.funnelBuffer ?? 0;
        const funnelCap = autoStats.funnelBufferCap ?? 0;
        const hasFunnelStored = funnelBuf > 0.05;
        const funnelFull = funnelCap > 0 && funnelBuf >= funnelCap - 0.01;
        if (run.carriedCash <= 0.01) {
          el.prompt.classList.remove('locked');
          if (hasFunnelStored) {
            setTextCached(
              el.promptText,
              funnelFull
                ? `⚠️ Trichter-Puffer voll → ${targetLabel} (${funnelRateTxt})`
                : `🛗 Trichter-Puffer aktiv → ${targetLabel} (${funnelRateTxt})`,
            );
            setTextCached(
              el.promptSub,
              `Trichter-Puffer: ${formatAmountNumber(funnelBuf)} / ${formatAmountNumber(funnelCap)} HT • ${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`,
            );
            el.promptBarWrap.classList.remove('hidden');
            setWidthPctCached(el.promptBar, funnelCap > 0 ? (funnelBuf / funnelCap) * 100 : 0);
          } else {
            setTextCached(el.promptText, `🛗 Geld-Aufzug bereit → ${targetLabel} (${funnelRateTxt})`);
            setTextCached(
              el.promptSub,
              multi
                ? 'Mit Bargeld hier einwerfen → verteilt gleichmäßig auf alle Laden-Puffer!'
                : 'Mit Bargeld hier einwerfen → füllt den Laden-Puffer!',
            );
            el.promptBarWrap.classList.add('hidden');
          }
        } else {
          el.prompt.classList.remove('locked');
          setTextCached(
            el.promptText,
            allFull && funnelFull
              ? multi
                ? '⚠️ Trichter- & Laden-Puffer voll – dort kassieren oder Stufe 2 bauen!'
                : `⚠️ Trichter- & ${activeBandShops[0].shortName}-Puffer voll – dort kassieren!`
              : allFull
                ? `📦 Lagert im Trichter-Puffer (${funnelRateTxt})…`
                : `🛗 Verteilt auf ${targetLabel} (${funnelRateTxt})…`,
          );
          setTextCached(
            el.promptSub,
            hasFunnelStored || allFull
              ? `Trichter-Puffer: ${formatAmountNumber(funnelBuf)} / ${formatAmountNumber(funnelCap)} HT • ${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`
              : `${multi ? 'Gesamt-Puffer' : 'Laden-Puffer'}: ${formatAmountNumber(totalBuf)} / ${formatAmountNumber(totalCap)} HT`,
          );
          el.promptBarWrap.classList.remove('hidden');
          const barPct =
            hasFunnelStored || allFull
              ? funnelCap > 0
                ? (funnelBuf / funnelCap) * 100
                : 0
              : totalCap > 0
                ? (totalBuf / totalCap) * 100
                : 0;
          setWidthPctCached(el.promptBar, barPct);
        }
      }
    } else if (activeZone.type === 'shopBuffer') {
      const { shop } = activeZone;
      const auto = meta.shopAutomation?.[shop.id];
      const s1 = auto?.stage1Level ?? 0;
      const bufLv = auto?.bufferLevel ?? 0;
      const cap = getShopBufferCapacity(shop, s1, meta.permUpgrades, bufLv);
      const cur = run.shopBuffers?.[shop.id] ?? 0;
      const pct = cap > 0 ? Math.min(100, (cur / cap) * 100) : 0;
      const isFull = cap > 0 && cur >= cap - 0.01;
      el.prompt.classList.toggle('locked', isFull);
      if (isFull) {
        setTextCached(el.promptText, `📦 Pufferkiste bei ${shop.shortName} ist voll`);
        setTextCached(el.promptSub, `${formatAmountNumber(cur)} / ${formatAmountNumber(cap)} HT`);
      } else if (run.carriedCash <= 0.01) {
        setTextCached(el.promptText, `📦 Pufferkiste (${shop.shortName}) – Kein Bargeld dabei`);
        setTextCached(el.promptSub, `${formatAmountNumber(cur)} / ${formatAmountNumber(cap)} HT im Puffer`);
      } else {
        setTextCached(
          el.promptText,
          touchModeActive
            ? `👆 Pufferkiste antippen – Bargeld in ${shop.shortName} kippen`
            : `📦 [F] – Bargeld in Pufferkiste kippen (${shop.shortName})`,
        );
        setTextCached(el.promptSub, `${formatAmountNumber(cur)} / ${formatAmountNumber(cap)} HT im Puffer`);
      }
      el.promptBarWrap.classList.remove('hidden');
      setWidthPctCached(el.promptBar, pct);
    } else if (activeZone.type === 'shop') {
      const { shop } = activeZone;
      const unlocked = isShopUnlocked(shop, run.runSpent);
      const shopBuf = run.shopBuffers?.[shop.id] ?? 0;
      const totalAtShop = run.carriedCash + shopBuf;
      if (!unlocked) {
        el.prompt.classList.add('locked');
        setTextCached(el.promptText, `Gesperrt: ${shop.name}`);
        const missing = Math.max(0, shop.unlockThreshold - run.runSpent);
        setMoney(el.promptSub, missing, { prefix: 'Noch ', suffix: ' Run-Ausgaben nötig' });
        el.promptBarWrap.classList.add('hidden');
      } else if (totalAtShop <= 0.01) {
        el.prompt.classList.remove('locked');
        setTextCached(el.promptText, `${shop.name} – Kein Bargeld!`);
        setTextCached(el.promptSub, 'Zurück zum Geldtransporter oder Trichter');
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.remove('locked');
        const rate = getShopSpendRate(shop, meta.permUpgrades, buffs, meta);
        const inSale = run.flashSaleTimer > 0 && run.flashSaleShopId === shop.id;
        const bufHint = shopBuf > 0.5 ? ` (📦 Puffer: ${formatAmountNumber(shopBuf)})` : '';
        setTextCached(
          el.promptText,
          inSale
            ? `🔥 VIP-FLASH-SALE (4×) bei ${shop.name}!${bufHint}`
            : hasAutoE
              ? `🧲 Auto-Kauf bei ${shop.name}…${bufHint}`
              : activeAction === 'spend'
                ? touchModeActive
                  ? `Kassiert bei ${shop.name}… (Tippen zum Stoppen)${bufHint}`
                  : `Gibst Huebenthaler aus bei ${shop.name}…${bufHint}`
                : touchModeActive
                  ? `👆 Laden oder hier antippen – Ausgeben bei ${shop.name}${bufHint}`
                  : `[F] gedrückt halten – Ausgeben bei ${shop.name}${bufHint}`,
        );
        const effectiveCbPct = Math.round(
          getCashbackRate(meta.permUpgrades, { inFlashSale: inSale }) * 100,
        );
        setMoney(el.promptSub, rate, { prefix: 'Tempo: ', suffix: `/Sek. • +${effectiveCbPct} % Cashback` });
        el.promptBarWrap.classList.remove('hidden');
        setWidthPctCached(el.promptBar, Math.min(100, fillRatio * 100 || (shopBuf > 0 ? 100 : 0)));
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
    const textNode = document.createTextNode('');
    const ueSpan = createUESymbolSpan();
    ueSpan.classList.add('hidden');
    node.append(textNode, ueSpan);
    el.floatingLayer.appendChild(node);
    floats.push({
      node,
      textNode,
      ueSpan,
      active: false,
      visible: false,
      age: 0,
      life: 1.2,
      worldPos: new THREE.Vector3(),
      riseSpeed: 1.2,
      lastOpacity: '',
      lastTransform: '',
      lastColor: '',
      lastIsSpeech: false,
    });
  }
  let floatCursor = 0;
  const projVec = new THREE.Vector3();

  function spawnFloatingText(worldPos, text, colorHex = null, isSpeech = false, appendUE = false) {
    const item = floats[floatCursor];
    floatCursor = (floatCursor + 1) % MAX_FLOATS;
    item.active = true;
    item.visible = false;
    item.age = 0;
    item.life = isSpeech ? 2.4 : 1.15;
    item.riseSpeed = isSpeech ? 0.3 : 1.35;
    item.worldPos.copy(worldPos);
    item.textNode.nodeValue = text;
    item.ueSpan.classList.toggle('hidden', !appendUE);
    // null -> nutzt kontraststarke Theme-CSS-Farbe (--bubble-ink / --emerald) statt unlesbarem Weiß-auf-Hell!
    const nextColor = colorHex || '';
    if (nextColor !== item.lastColor) {
      item.lastColor = nextColor;
      item.node.style.color = nextColor;
    }
    const nextSpeech = Boolean(isSpeech);
    if (nextSpeech !== item.lastIsSpeech) {
      item.lastIsSpeech = nextSpeech;
      item.node.classList.toggle('speech', nextSpeech);
    }
    item.node.classList.add('hidden');
    item.lastOpacity = '';
    item.lastTransform = '';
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
        if (item.visible) {
          item.visible = false;
          item.node.classList.add('hidden');
        }
        continue;
      }

      item.worldPos.y += item.riseSpeed * dt;
      projVec.copy(item.worldPos).project(camera);

      if (projVec.z > 1) {
        if (item.visible) {
          item.visible = false;
          item.node.classList.add('hidden');
        }
        continue;
      }

      const sx = (projVec.x * 0.5 + 0.5) * width;
      const sy = (-projVec.y * 0.5 + 0.5) * height;
      const t = item.age / item.life;
      const opacityStr = (t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3)).toFixed(2);
      const scale = t < 0.12 ? 0.75 + (t / 0.12) * 0.35 : 1.0;
      const transformStr = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;

      if (!item.visible) {
        item.visible = true;
        item.node.classList.remove('hidden');
      }
      if (opacityStr !== item.lastOpacity) {
        item.lastOpacity = opacityStr;
        item.node.style.opacity = opacityStr;
      }
      if (transformStr !== item.lastTransform) {
        item.lastTransform = transformStr;
        item.node.style.transform = transformStr;
      }
    }
  }

  function clearFloatingTexts() {
    for (const item of floats) {
      item.active = false;
      if (item.visible) {
        item.visible = false;
        item.node.classList.add('hidden');
      }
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
    advanceSubModal,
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
    openCollection,
    closeCollection,
    isCollectionOpen: () => collectionOpen,
    openCrewRoles,
    closeCrewRoles,
    isCrewRolesOpen: () => crewRolesOpen,
    openEventModal,
    closeEventModal,
    openLogisticsTab,
    isEventModalOpen: () => eventModalOpen,
    openRelicDoc,
    closeRelicDoc,
    isRelicDocOpen: () => relicDocOpen,
    openFirstRunIntro,
    closeFirstRunIntro,
    isFirstRunIntroOpen: () => firstRunIntroOpen,
    openSkilltreeTour,
    closeSkilltreeTour,
    isSkilltreeTourOpen: () => skilltreeTourOpen,
    syncDeviceProfile,
    syncFullscreenButton,
    updateTouchControlsVisibility,
    renderPrestigeModal,
    renderSlotmachineModal,
    renderSettingsModal,
    spawnFloatingText,
    updateFloatingTexts,
    clearFloatingTexts,
  };
}
