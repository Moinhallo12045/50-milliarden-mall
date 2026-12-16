import * as THREE from 'three';
import {
  DEFAULT_BOT_NAMES,
  GOAL_AMOUNT,
  PERM_UPGRADES,
  PERM_UPGRADE_IDS,
  POLICE_DELAY_PER_LEVEL,
  RUN_UPGRADES,
  SHOPS,
  SKILL_BRANCHES,
  SPEEDRUN_TARGET_SECONDS,
  TURBO_COOLDOWN,
  calculateHype,
  calculateTotalInvestedHype,
  formatInteger,
  formatMoney,
  formatTimer,
  getAutomationStats,
  getBillStyle,
  getBillValueMultiplier,
  getCheckoutMultiplier,
  getHighestUnlockedShop,
  getLogisticsCapacityMultiplier,
  getLogisticsSpeedMultiplier,
  getMaxCapacity,
  getNextLockedShop,
  getPermUpgradeCost,
  getRunDuration,
  getRunUpgradeCost,
  getShopSpendRate,
  getStartCapacity,
  getWalkSpeed,
  isPermUpgradeUnlocked,
  isShopUnlocked,
} from './economy.js';

export function createUIController({
  gameState,
  onStartRun,
  onReplayIntro,
  onSkipCutscene,
  onResume,
  onCloseUpgrades,
  onBuyRunUpgrade,
  onBuyPermUpgrade,
  onRespecHype,
  onBotNameChange,
  onToggleMute,
  onToggleGraphics,
  onEarlyPrestige,
  onContinueEndless,
  onVictoryPrestige,
  onOpenTitlePrestige,
  onResetSave,
}) {
  const el = {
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
    endlessTag: document.getElementById('hud-endless-tag'),
    timer: document.getElementById('hud-timer'),
    spentLabel: document.getElementById('hud-spent-label'),
    goalLabel: document.getElementById('hud-goal-label'),
    goalFill: document.getElementById('hud-goal-fill'),
    nextShopName: document.getElementById('hud-next-shop-name'),
    nextShopValue: document.getElementById('hud-next-shop-value'),
    nextShopFill: document.getElementById('hud-next-shop-fill'),
    buffGamba: document.getElementById('buff-gamba'),
    buffTurbo: document.getElementById('buff-turbo'),
    bankingMode: document.getElementById('hud-banking-mode'),
    muteText: document.getElementById('hud-mute-text'),
    qbCapacity: document.getElementById('qb-capacity'),
    qbSpeed: document.getElementById('qb-speed'),
    qbCheckout: document.getElementById('qb-checkout'),
    qbAutomation: document.getElementById('qb-automation'),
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
    turboWidget: document.getElementById('hud-turbo-widget'),
    turboStatus: document.getElementById('hud-turbo-status'),
    turboFill: document.getElementById('hud-turbo-fill'),
    cashback: document.getElementById('hud-cashback'),
    upgradeReady: document.getElementById('hud-upgrade-ready'),
    hype: document.getElementById('hud-hype'),
    hypePreview: document.getElementById('hud-hype-preview'),

    // Title Overlay
    overlayTitle: document.getElementById('overlay-title'),
    titlePbBanner: document.getElementById('title-pb-banner'),
    titleSaveSummary: document.getElementById('title-save-summary'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnTitlePrestige: document.getElementById('btn-title-prestige'),
    btnTitleHowto: document.getElementById('btn-title-howto'),
    btnTitleIntro: document.getElementById('btn-title-intro'),

    // How To Play Modal
    overlayHowto: document.getElementById('overlay-howto'),
    btnCloseHowto: document.getElementById('btn-close-howto'),

    // Run Upgrades Modal
    overlayUpgrades: document.getElementById('overlay-upgrades'),
    upgCashbackValue: document.getElementById('upg-cashback-value'),
    runUpgradesList: document.getElementById('run-upgrades-list'),
    upgShopsStrip: document.getElementById('upg-shops-strip'),
    btnCloseUpgrades: document.getElementById('btn-close-upgrades'),

    // Pause Overlay + Bot Editor
    overlayPause: document.getElementById('overlay-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseHowto: document.getElementById('btn-pause-howto'),
    btnPauseGraphics: document.getElementById('btn-pause-graphics'),
    btnPauseMute: document.getElementById('btn-pause-mute'),
    btnEarlyPrestige: document.getElementById('btn-early-prestige'),
    btnResetSave: document.getElementById('btn-reset-save'),
    pauseBotNamesList: document.getElementById('pause-bot-names-list'),
    floatingLayer: document.getElementById('floating-popups'),

    // Prestige 2D Skilltree Overlay
    overlayPrestige: document.getElementById('overlay-prestige'),
    prestigeRunPill: document.getElementById('prestige-run-pill'),
    prestigeHypeTotal: document.getElementById('prestige-hype-total'),
    prestigeRunSpent: document.getElementById('prestige-run-spent'),
    prestigeHypeEarned: document.getElementById('prestige-hype-earned'),
    prestigeBestRun: document.getElementById('prestige-best-run'),
    prestigeBotSpent: document.getElementById('prestige-bot-spent'),
    btnRespecHype: document.getElementById('btn-respec-hype'),
    skilltreeSvg: document.getElementById('skilltree-svg'),
    skilltreeNodes: document.getElementById('skilltree-nodes'),
    inspTitle: document.getElementById('insp-title'),
    inspBranch: document.getElementById('insp-branch'),
    inspLevel: document.getElementById('insp-level'),
    inspDesc: document.getElementById('insp-desc'),
    inspPreview: document.getElementById('insp-preview'),
    btnInspBuy: document.getElementById('btn-insp-buy'),
    btnPrestigeReset: document.getElementById('btn-prestige-reset'),
    btnNextRun: document.getElementById('btn-next-run'),

    // Victory Overlay
    overlayVictory: document.getElementById('overlay-victory'),
    victoryPbBadge: document.getElementById('victory-pb-badge'),
    victorySpent: document.getElementById('victory-spent'),
    victoryTime: document.getElementById('victory-time'),
    victoryPb: document.getElementById('victory-pb'),
    victoryHype: document.getElementById('victory-hype'),
    btnVictoryEndless: document.getElementById('btn-victory-endless'),
    btnVictoryPrestige: document.getElementById('btn-victory-prestige'),
  };

  let resetConfirmArmed = false;
  let selectedSkillId = 'autoInteract';
  let howtoOpen = false;

  function showToast(message, borderColor = '#4ade80') {
    const node = document.createElement('div');
    node.className = 'toast';
    node.style.borderColor = borderColor;
    node.textContent = message;
    el.toastContainer.appendChild(node);
    window.setTimeout(() => {
      node.remove();
    }, 3400);
  }

  function openHowto() {
    howtoOpen = true;
    el.overlayHowto.classList.remove('hidden');
  }

  function closeHowto() {
    howtoOpen = false;
    el.overlayHowto.classList.add('hidden');
  }

  function handleResetButtonClick(btn) {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      btn.textContent = 'Wirklich alles löschen? Nochmal klicken!';
      window.setTimeout(() => {
        resetConfirmArmed = false;
        el.btnResetSave.textContent = 'Spielstand zurücksetzen';
        el.btnPrestigeReset.textContent = 'Spielstand löschen';
      }, 4500);
      return;
    }
    resetConfirmArmed = false;
    el.btnResetSave.textContent = 'Spielstand zurücksetzen';
    el.btnPrestigeReset.textContent = 'Spielstand löschen';
    onResetSave();
  }

  // Bind buttons
  el.btnStartGame.addEventListener('click', onStartRun);
  el.btnTitleIntro.addEventListener('click', onReplayIntro);
  el.btnSkipCutscene.addEventListener('click', onSkipCutscene);
  el.btnTitlePrestige.addEventListener('click', onOpenTitlePrestige);
  el.btnTitleHowto.addEventListener('click', openHowto);
  el.btnPauseHowto.addEventListener('click', openHowto);
  el.btnCloseHowto.addEventListener('click', closeHowto);
  el.btnCloseUpgrades.addEventListener('click', onCloseUpgrades);
  el.btnResume.addEventListener('click', onResume);
  el.btnPauseGraphics.addEventListener('click', onToggleGraphics);
  el.btnPauseMute.addEventListener('click', onToggleMute);
  el.btnEarlyPrestige.addEventListener('click', onEarlyPrestige);
  el.btnResetSave.addEventListener('click', () => handleResetButtonClick(el.btnResetSave));
  el.btnPrestigeReset.addEventListener('click', () => handleResetButtonClick(el.btnPrestigeReset));
  el.btnNextRun.addEventListener('click', onStartRun);
  el.btnRespecHype.addEventListener('click', () => {
    onRespecHype();
    renderPrestigeModal();
  });
  el.btnInspBuy.addEventListener('click', () => {
    if (selectedSkillId) {
      onBuyPermUpgrade(selectedSkillId);
      renderPrestigeModal();
    }
  });
  el.btnVictoryEndless.addEventListener('click', onContinueEndless);
  el.btnVictoryPrestige.addEventListener('click', onVictoryPrestige);

  function getPermUpgradePreviewText(key) {
    const { meta } = gameState;
    const perm = meta.permUpgrades;
    const def = PERM_UPGRADES[key];
    const level = perm[key] ?? 0;
    const isMax = level >= def.maxLevel;

    if (key === 'autoInteract') {
      return isMax ? 'Aktiv: Auto-Aufnehmen & Auto-Ausgeben (kein [E] nötig)' : 'Manuell [E] → Vollautomatisch im Zonen-Radius';
    }
    if (key === 'mobileBanking') {
      return isMax ? 'Aktiv: [Tab]/[U] & [1]–[4] überall nutzbar' : 'Nur am Van-Terminal → Überall in der Mall nutzbar';
    }
    if (key === 'gambaDrops') {
      return isMax ? 'Aktiv: Bonus-Koffer alle 20–30 s (10 s 5× Tempo)' : 'Aus → Goldene Bonus-Koffer am Van (10 s 5× Ausgabetempo)';
    }
    if (key === 'turboSkill') {
      return isMax ? 'Aktiv: [Q] gibt 6 s lang 3× Kassier-Tempo (25 s CD)' : 'Aus → Aktive [Q]-Taste (6 s 3× Tempo, 25 s Cooldown)';
    }
    if (key === 'billSize') {
      const curStyle = getBillStyle(level);
      const nxtStyle = getBillStyle(level + 1);
      const curMult = getBillValueMultiplier(perm);
      return `${curStyle.name} (×${formatInteger(curMult)}) → ${nxtStyle.name} (×${formatInteger(curMult * 2)})`;
    }
    if (key === 'policeDelay') {
      const curSec = getRunDuration(perm);
      return `${curSec} Sek. → ${curSec + POLICE_DELAY_PER_LEVEL} Sek.`;
    }
    if (key === 'startCapacity') {
      const curStart = getStartCapacity(perm);
      return `Start: ${formatMoney(curStart)} → ${formatMoney(curStart * 2)}`;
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
      const cur = getLogisticsSpeedMultiplier(perm);
      const nxt = getLogisticsSpeedMultiplier({ ...perm, logisticsSpeed: level + 1 });
      return `×${cur.toFixed(2)} Tempo → ×${nxt.toFixed(2)} Tempo`;
    }
    if (key === 'logisticsCapacity') {
      const cur = getLogisticsCapacityMultiplier(perm);
      return `×${formatInteger(cur)} Kapa → ×${formatInteger(cur * 2)} Kapa`;
    }
    return '';
  }

  function renderSkillInspector(skillId) {
    const { meta } = gameState;
    const def = PERM_UPGRADES[skillId];
    if (!def) return;
    selectedSkillId = skillId;

    const branch = SKILL_BRANCHES[def.branch];
    const level = meta.permUpgrades[skillId] ?? 0;
    const isMax = level >= def.maxLevel;
    const unlocked = isPermUpgradeUnlocked(skillId, meta.permUpgrades);
    const cost = getPermUpgradeCost(skillId, level);
    const affordable = unlocked && !isMax && meta.hype >= cost;

    el.inspTitle.textContent = `${def.icon} ${def.name}`;
    el.inspBranch.textContent = branch.label;
    el.inspBranch.style.background = `${branch.color}28`;
    el.inspBranch.style.color = branch.color;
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
    if (isMax) {
      el.btnInspBuy.textContent = def.maxLevel === 1 ? 'Aktiv ✓' : 'Maximum';
    } else if (!unlocked) {
      el.btnInspBuy.textContent = 'Gesperrt';
    } else {
      el.btnInspBuy.textContent = `Kaufen (${formatInteger(cost)} Hype)`;
    }

    // Highlight selected node
    for (const node of el.skilltreeNodes.querySelectorAll('.skill-node')) {
      node.classList.toggle('selected', node.dataset.skillId === skillId);
    }
  }

  function renderPrestigeModal() {
    const { meta, run } = gameState;
    const completedRunNo = Math.max(1, meta.runNumber - 1);
    el.prestigeRunPill.textContent = `RUN #${completedRunNo} ABGESCHLOSSEN`;
    el.prestigeHypeTotal.textContent = `${formatInteger(meta.hype)} Hype`;
    el.prestigeRunSpent.textContent = formatMoney(run.runSpent);
    el.prestigeHypeEarned.textContent = `+${formatInteger(run.lastHypeEarned)} Hype`;
    el.prestigeBestRun.textContent = formatMoney(meta.bestRunSpent);
    el.prestigeBotSpent.textContent = formatMoney((run.botSpent ?? 0) + (run.automationSpent ?? 0));
    el.btnNextRun.textContent = `Run #${meta.runNumber} starten`;

    const invested = calculateTotalInvestedHype(meta.permUpgrades);
    el.btnRespecHype.disabled = invested <= 0;
    el.btnRespecHype.textContent =
      invested > 0 ? `↺ 100 % Respec (+${formatInteger(invested)} Hype)` : '↺ 100 % Respec';

    // Draw SVG Bezier edges from core (50, 48) or parent node -> child node
    const svgParts = [];
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const pX = def.parentId ? PERM_UPGRADES[def.parentId].x : 50;
      const pY = def.parentId ? PERM_UPGRADES[def.parentId].y : 48;
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades);
      const owned = (meta.permUpgrades[id] ?? 0) > 0;
      const midX = (pX + def.x) / 2;
      const d = `M ${pX} ${pY} C ${midX} ${pY}, ${midX} ${def.y}, ${def.x} ${def.y}`;

      svgParts.push(
        `<path d="${d}" fill="none" vector-effect="non-scaling-stroke" stroke="${owned ? branch.color : unlocked ? 'rgba(203,213,225,0.5)' : 'rgba(148,163,184,0.24)'}" stroke-width="${owned ? 2.8 : 1.7}" stroke-linecap="round" ${unlocked ? '' : 'stroke-dasharray="5 4"'} />`,
      );
    }
    el.skilltreeSvg.innerHTML = svgParts.join('');

    // Render 2D interactive skill nodes
    el.skilltreeNodes.innerHTML = '';
    for (const id of PERM_UPGRADE_IDS) {
      const def = PERM_UPGRADES[id];
      const branch = SKILL_BRANCHES[def.branch];
      const level = meta.permUpgrades[id] ?? 0;
      const isMax = level >= def.maxLevel;
      const unlocked = isPermUpgradeUnlocked(id, meta.permUpgrades);
      const cost = getPermUpgradeCost(id, level);
      const affordable = unlocked && !isMax && meta.hype >= cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.skillId = id;
      btn.className = `skill-node${level > 0 ? ' owned' : ''}${affordable ? ' affordable' : ''}${unlocked ? '' : ' locked'}${id === selectedSkillId ? ' selected' : ''}`;
      btn.style.left = `${def.x}%`;
      btn.style.top = `${def.y}%`;
      btn.style.setProperty('--branch-color', branch.color);

      const levelText =
        def.maxLevel === 1 ? (level >= 1 ? '✓' : '0/1') : `Lv.${level}`;
      const costText = isMax ? 'MAX' : `${formatInteger(cost)} ★`;

      btn.innerHTML = `
        <div class="skill-node-top"><span>${def.icon}</span><span>${def.shortName}</span></div>
        <div class="skill-node-meta">
          <span>${levelText}</span>
          <span class="skill-node-cost">${costText}</span>
        </div>
      `;

      btn.addEventListener('mouseenter', () => renderSkillInspector(id));
      btn.addEventListener('focus', () => renderSkillInspector(id));
      btn.addEventListener('click', () => {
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

  function renderRunUpgradesModal() {
    const { meta, run } = gameState;
    el.upgCashbackValue.textContent = formatMoney(run.cashback);
    el.runUpgradesList.innerHTML = '';

    for (const key of ['capacity', 'speed', 'checkout', 'automation']) {
      const def = RUN_UPGRADES[key];
      const level = run.runUpgrades[key] ?? 0;
      const isMax = level >= def.maxLevel;
      const cost = getRunUpgradeCost(key, level);
      const affordable = !isMax && run.cashback + 1e-6 >= cost;

      let valuePreview = '';
      if (key === 'capacity') {
        const cur = getMaxCapacity(meta.permUpgrades, run.runUpgrades);
        const nxt = getMaxCapacity(meta.permUpgrades, { ...run.runUpgrades, capacity: level + 1 });
        valuePreview = `${formatMoney(cur)} → ${formatMoney(nxt)}`;
      } else if (key === 'speed') {
        const cur = getWalkSpeed(run.runUpgrades);
        const nxt = getWalkSpeed({ ...run.runUpgrades, speed: level + 1 });
        valuePreview = isMax
          ? `${cur.toFixed(1)} m/s (MAX)`
          : `${cur.toFixed(1)} m/s → ${nxt.toFixed(1)} m/s`;
      } else if (key === 'checkout') {
        const cur = getCheckoutMultiplier(run.runUpgrades);
        const nxt = getCheckoutMultiplier({ ...run.runUpgrades, checkout: level + 1 });
        valuePreview = `×${cur.toFixed(2)} → ×${nxt.toFixed(2)}`;
      } else if (key === 'automation') {
        const curStats = getAutomationStats(meta.permUpgrades, run.runUpgrades, run.runSpent);
        const nxtStats = getAutomationStats(
          meta.permUpgrades,
          { ...run.runUpgrades, automation: level + 1 },
          run.runSpent,
        );
        if (level === 0) {
          valuePreview = `Aus → EG-Fließbänder (${formatMoney(nxtStats.throughputPerSec)}/s)`;
        } else if (level === 1) {
          valuePreview = `EG-Bänder → + 1.-Stock-Aufzug (${formatMoney(nxtStats.throughputPerSec)}/s)`;
        } else {
          valuePreview = `${formatMoney(curStats.throughputPerSec)}/s → ${formatMoney(nxtStats.throughputPerSec)}/s`;
        }
      }

      const card = document.createElement('div');
      card.className = `upgrade-card${affordable ? ' affordable' : ''}`;
      card.innerHTML = `
        <div>
          <div class="upg-head">
            <span class="upg-title"><kbd>${def.hotkey}</kbd> ${def.name}</span>
            <span class="upg-level">Lv. ${level}${isMax ? ' MAX' : ''}</span>
          </div>
          <div class="upg-effect">${def.effectLabel}</div>
          <div class="upg-values">${valuePreview}</div>
        </div>
        <button class="btn btn-primary" ${affordable ? '' : 'disabled'}>
          ${isMax ? 'Maximum erreicht' : `Kaufen (${formatMoney(cost)})`}
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        onBuyRunUpgrade(key);
        renderRunUpgradesModal();
      });
      el.runUpgradesList.appendChild(card);
    }

    el.upgShopsStrip.innerHTML = '';
    const buffs = gameState.getBuffs();
    for (const shop of SHOPS) {
      const unlocked = isShopUnlocked(shop, run.runSpent);
      const rate = getShopSpendRate(shop, run.runUpgrades, buffs);
      const chip = document.createElement('div');
      chip.className = `shop-chip${unlocked ? ' unlocked' : ''}`;
      chip.style.setProperty('--shop-color', shop.color);
      chip.innerHTML = `
        <strong>T${shop.tier} ${shop.shortName} (${shop.floorLabel})</strong>
        <span>${unlocked ? `${formatMoney(rate)}/s` : `Ab ${formatMoney(shop.unlockThreshold)}`}</span>
      `;
      el.upgShopsStrip.appendChild(chip);
    }
  }

  function renderPauseBotEditor() {
    const { meta } = gameState;
    const countToShow = Math.max(4, Math.min(DEFAULT_BOT_NAMES.length, meta.permUpgrades.bots || 4));
    el.pauseBotNamesList.innerHTML = '';

    for (let i = 0; i < countToShow; i++) {
      const row = document.createElement('div');
      row.className = 'bot-name-row';
      const label = document.createElement('label');
      label.htmlFor = `bot-name-input-${i}`;
      label.textContent = `Bot #${i + 1}`;
      const input = document.createElement('input');
      input.id = `bot-name-input-${i}`;
      input.type = 'text';
      input.maxLength = 20;
      input.value = meta.botNames[i] ?? DEFAULT_BOT_NAMES[i];
      input.placeholder = DEFAULT_BOT_NAMES[i];

      // Prevent game hotkeys while typing bot names!
      input.addEventListener('keydown', (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') input.blur();
      });
      input.addEventListener('change', () => {
        onBotNameChange(i, input.value);
        input.value = gameState.meta.botNames[i];
      });

      row.append(label, input);
      el.pauseBotNamesList.appendChild(row);
    }
  }

  function renderVictoryModal() {
    const { meta, run } = gameState;
    el.victorySpent.textContent = formatMoney(run.runSpent);
    el.victoryTime.textContent = formatTimer(run.elapsed);
    el.victoryPb.textContent =
      meta.bestVictorySeconds !== null ? formatTimer(meta.bestVictorySeconds) : formatTimer(run.elapsed);
    el.victoryHype.textContent = `+${formatInteger(calculateHype(run.runSpent))} Hype`;

    const isSub60 = run.elapsed < SPEEDRUN_TARGET_SECONDS;
    el.victoryPbBadge.classList.toggle('sub60', isSub60);
    if (isSub60) {
      el.victoryPbBadge.textContent = run.victoryIsNewPB
        ? `🏆 NEUER PERSONAL BEST & SUB-60-LEGENDE! (${formatTimer(run.elapsed)})`
        : `🏆 SUB-60 SPEEDRUN GESCHAFFT! (${formatTimer(run.elapsed)})`;
    } else {
      const delta = (run.elapsed - SPEEDRUN_TARGET_SECONDS).toFixed(1);
      el.victoryPbBadge.textContent = run.victoryIsNewPB
        ? `⭐ NEUER PERSONAL BEST (${formatTimer(run.elapsed)}) – noch ${delta} s bis Sub-60!`
        : `Speedrun-Anreiz: Noch ${delta} s schneller für unter 01:00.0!`;
    }
  }

  function renderTitleSummary() {
    const { meta } = gameState;
    const hasProgress = meta.runNumber > 1 || meta.hype > 0 || meta.bestRunSpent > 0;
    el.titleSaveSummary.classList.toggle('hidden', !hasProgress);
    el.btnTitlePrestige.classList.toggle('hidden', !hasProgress);

    if (meta.bestVictorySeconds !== null) {
      const isSub60 = meta.bestVictorySeconds < SPEEDRUN_TARGET_SECONDS;
      el.titlePbBanner.classList.toggle('sub60', isSub60);
      el.titlePbBanner.innerHTML = isSub60
        ? `🏆 Personal Best (50 Mrd.): <strong>${formatTimer(meta.bestVictorySeconds)}</strong> • SUB-60-LEGENDE!`
        : `⏱️ Personal Best (50 Mrd.): <strong>${formatTimer(meta.bestVictorySeconds)}</strong> – knackst du unter 01:00.0?`;
    } else {
      el.titlePbBanner.classList.remove('sub60');
      el.titlePbBanner.innerHTML =
        '⏱️ Speedrun-Ziel: 50 Mrd. € in einem Run unter <strong>01:00.0</strong> schaffen!';
    }

    if (hasProgress) {
      el.titleSaveSummary.textContent =
        `Gespeicherter Stand: Run #${meta.runNumber} • ${formatInteger(meta.hype)} Hype • Bester Run: ${formatMoney(meta.bestRunSpent)}` +
        (meta.victories > 0 ? ` • Siege: ${meta.victories}` : '');
      el.btnStartGame.textContent = `Run #${meta.runNumber} starten`;
    } else {
      el.btnStartGame.textContent = 'In die Mall starten';
    }
  }

  function setCutsceneCaption(text) {
    el.cutsceneCaption.textContent = text;
  }

  function syncPhase() {
    const { phase, meta } = gameState;
    const inCutscene = phase === 'intro' || phase === 'outro';

    el.cutsceneOverlay.classList.toggle('hidden', !inCutscene);
    el.hud.classList.toggle('hidden', phase === 'title' || inCutscene);
    el.overlayTitle.classList.toggle('hidden', phase !== 'title');
    el.overlayUpgrades.classList.toggle('hidden', phase !== 'upgrades');
    el.overlayPause.classList.toggle('hidden', phase !== 'paused');
    el.overlayPrestige.classList.toggle('hidden', phase !== 'prestige');
    el.overlayVictory.classList.toggle('hidden', phase !== 'victory');
    if (phase !== 'title' && phase !== 'paused') {
      closeHowto();
    }

    el.btnPauseGraphics.textContent = meta.highQuality
      ? 'Grafik: Hoch (Bloom & Schatten)'
      : 'Grafik: Leistung (Max. FPS)';
    el.btnPauseMute.textContent = meta.muted ? 'Sound: Aus' : 'Sound: An';
    el.muteText.textContent = meta.muted ? 'Ton Aus' : 'Ton An';

    if (phase === 'title') renderTitleSummary();
    if (phase === 'paused') renderPauseBotEditor();
    if (phase === 'upgrades') renderRunUpgradesModal();
    if (phase === 'prestige') renderPrestigeModal();
    if (phase === 'victory') renderVictoryModal();
  }

  function updateHUD({ floor, activeZone, activeAction, liveSpendPerSec = 0 }) {
    const { meta, run, phase } = gameState;
    const maxCap = getMaxCapacity(meta.permUpgrades, run.runUpgrades);
    const fillRatio = maxCap > 0 ? Math.min(1, run.carriedCash / maxCap) : 0;
    const buffs = gameState.getBuffs();
    const hasAutoE = (meta.permUpgrades.autoInteract ?? 0) >= 1;
    const hasMobile = (meta.permUpgrades.mobileBanking ?? 0) >= 1;
    const hasTurbo = (meta.permUpgrades.turboSkill ?? 0) >= 1;

    // Vignette & Timer
    const urgent = phase === 'playing' && run.timeRemaining <= 15;
    const showVignette = urgent || phase === 'prestige';
    el.vignette.classList.toggle('hidden', !showVignette);
    el.timer.textContent = formatTimer(run.timeRemaining);
    el.timer.classList.toggle('danger', urgent);
    el.endlessTag.classList.toggle('hidden', !run.endlessContinued);

    // Live €/s Rate Pill
    el.liveRate.textContent = `⚡ ${formatMoney(liveSpendPerSec)}/s`;
    el.liveRate.classList.toggle('pill-gold', run.gambaTimer > 0 || run.turboActiveTimer > 0);
    el.liveRate.classList.toggle('pill-green', !(run.gambaTimer > 0 || run.turboActiveTimer > 0));

    // Active Buff Banners
    el.buffGamba.classList.toggle('hidden', run.gambaTimer <= 0);
    if (run.gambaTimer > 0) {
      el.buffGamba.textContent = `🎰 GAMBA 5× AUSGABETEMPO • ${run.gambaTimer.toFixed(1)}s`;
    }
    el.buffTurbo.classList.toggle('hidden', run.turboActiveTimer <= 0);
    if (run.turboActiveTimer > 0) {
      el.buffTurbo.textContent = `⚡ TURBO 3× KASSIER-TEMPO • ${run.turboActiveTimer.toFixed(1)}s`;
    }

    // Top Left
    el.runBadge.textContent = `RUN #${meta.runNumber}`;
    el.floorBadge.textContent = floor === 2 ? 'OG (1. Stock)' : 'EG';
    const botCount = meta.permUpgrades.bots ?? 0;
    el.botsBadge.textContent = `${botCount} ${botCount === 1 ? 'Bot' : 'Bots'}`;

    const bestShop = getHighestUnlockedShop(run.runSpent);
    const bestRate = getShopSpendRate(bestShop, run.runUpgrades, buffs);
    el.bestShop.textContent = `Top-Laden: ${bestShop.shortName} (${bestShop.floorLabel} • ${formatMoney(bestRate)}/s)`;

    const autoStats = getAutomationStats(meta.permUpgrades, run.runUpgrades, run.runSpent, buffs);
    el.autoBadge.classList.toggle('active', autoStats.beltsActive);
    if (!autoStats.beltsActive) {
      el.autoBadge.textContent = 'Logistik: Inaktiv ([4] Fließbänder & Aufzug)';
    } else if (!autoStats.elevatorActive) {
      el.autoBadge.textContent = `EG-Fließbänder aktiv • ${formatMoney(autoStats.throughputPerSec)}/s`;
    } else {
      el.autoBadge.textContent = `Aufzug & Bänder (1. OG) • ${formatMoney(autoStats.throughputPerSec)}/s`;
    }

    // Top Center Progress Bars
    el.spentLabel.textContent = formatMoney(run.runSpent);
    const goalPct = Math.min(100, (run.runSpent / GOAL_AMOUNT) * 100);
    const visualGoalPct =
      run.runSpent <= 0
        ? 0
        : Math.max(goalPct, Math.min(99, (Math.log10(Math.max(1, run.runSpent)) / Math.log10(GOAL_AMOUNT)) * 100));
    el.goalLabel.textContent = run.endlessContinued
      ? `50 Mrd. geschafft! (${goalPct.toFixed(0)} %)`
      : `Ziel: 50,00 Mrd. € (${goalPct >= 0.1 ? `${goalPct.toFixed(1)} %` : '<0,1 %'})`;
    el.goalFill.style.width = `${Math.min(100, visualGoalPct)}%`;

    const nextShop = getNextLockedShop(run.runSpent);
    if (nextShop) {
      const prevThreshold = bestShop.unlockThreshold;
      const span = Math.max(1, nextShop.unlockThreshold - prevThreshold);
      const pct = Math.max(0, Math.min(100, ((run.runSpent - prevThreshold) / span) * 100));
      el.nextShopName.textContent = `Nächster Laden: ${nextShop.name} (${nextShop.floorLabel})`;
      el.nextShopValue.textContent = `${formatMoney(run.runSpent)} / ${formatMoney(nextShop.unlockThreshold)}`;
      el.nextShopFill.style.width = `${pct}%`;
    } else {
      el.nextShopName.textContent = 'Alle 7 Läden freigeschaltet!';
      el.nextShopValue.textContent = 'Raumfahrt-Kiosk (OG) aktiv';
      el.nextShopFill.style.width = '100%';
    }

    // Top Right: Banking Mode & Quick-Buy Chips
    const inTerminal = activeZone?.type === 'terminal';
    const canUpgradeNow = hasMobile || inTerminal;
    el.bankingMode.classList.toggle('mobile', canUpgradeNow);
    el.bankingMode.textContent = hasMobile
      ? '📱 Mobile-Banking'
      : inTerminal
        ? '🖥️ Terminal aktiv'
        : '🖥️ Terminal am Van';

    let anyAffordable = false;
    const chipMap = [
      ['capacity', el.qbCapacity],
      ['speed', el.qbSpeed],
      ['checkout', el.qbCheckout],
      ['automation', el.qbAutomation],
    ];
    for (const [id, chip] of chipMap) {
      const def = RUN_UPGRADES[id];
      const level = run.runUpgrades[id] ?? 0;
      const isMax = level >= def.maxLevel;
      const cost = getRunUpgradeCost(id, level);
      const canBuy = !isMax && run.cashback + 1e-6 >= cost;
      if (canBuy) anyAffordable = true;

      chip.classList.toggle('affordable', canBuy && canUpgradeNow);
      chip.classList.toggle('maxed', isMax || !canUpgradeNow);
      chip.querySelector('.qb-cost').textContent = isMax ? 'MAX' : formatMoney(cost);
    }

    // Bottom Left: Cash in Hand
    el.billBadge.textContent = getBillStyle(meta.permUpgrades.billSize).name;
    el.carried.textContent = formatMoney(run.carriedCash);
    el.capacity.textContent = formatMoney(maxCap);
    el.carryFill.style.width = `${fillRatio * 100}%`;

    // Bottom Center: [Q] Turbo Active Skill
    el.turboWidget.classList.toggle('hidden', !hasTurbo);
    if (hasTurbo) {
      if (run.turboActiveTimer > 0) {
        el.turboStatus.textContent = `AKTIV ${run.turboActiveTimer.toFixed(1)}s`;
        el.turboStatus.className = 'turbo-status active';
        el.turboFill.style.width = `${(run.turboActiveTimer / 6) * 100}%`;
      } else if (run.turboCooldown > 0) {
        el.turboStatus.textContent = `LÄDT ${run.turboCooldown.toFixed(1)}s`;
        el.turboStatus.className = 'turbo-status cooldown';
        el.turboFill.style.width = `${Math.max(0, 100 - (run.turboCooldown / TURBO_COOLDOWN) * 100)}%`;
      } else {
        el.turboStatus.textContent = 'BEREIT [Q]';
        el.turboStatus.className = 'turbo-status';
        el.turboFill.style.width = '100%';
      }
    }

    // Bottom Right: Cashback & Hype
    el.cashback.textContent = formatMoney(run.cashback);
    el.upgradeReady.classList.toggle('hidden', !anyAffordable);
    el.upgradeReady.textContent = hasMobile ? 'Upgrades bereit! [U]' : 'Ab zum Terminal!';
    el.hype.textContent = `${formatInteger(meta.hype)} Hype`;
    el.hypePreview.textContent = `+${formatInteger(calculateHype(run.runSpent))} Hype im Run`;

    // Center Crosshair & Contextual Zone Prompt
    el.crosshair.classList.toggle('active', Boolean(activeAction));
    if (!activeZone || phase !== 'playing') {
      el.prompt.classList.add('hidden');
      return;
    }

    el.prompt.classList.remove('hidden');
    if (activeZone.type === 'pickup') {
      el.prompt.classList.remove('locked');
      if (run.carriedCash >= maxCap - 0.01) {
        el.promptText.textContent = 'Hände voll! Ab zum Laden!';
        el.promptSub.textContent = `${formatMoney(maxCap)} bereit zum Ausgeben`;
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.promptText.textContent = hasAutoE
          ? '🧲 Geld-Staubsauger nimmt automatisch auf…'
          : activeAction === 'pickup'
            ? 'Nehme Bargeld auf…'
            : '[E] gedrückt halten – Bargeld aufnehmen';
        el.promptSub.textContent = `${formatMoney(run.carriedCash)} / ${formatMoney(maxCap)}`;
        el.promptBarWrap.classList.remove('hidden');
        el.promptBar.style.width = `${fillRatio * 100}%`;
      }
    } else if (activeZone.type === 'terminal') {
      el.prompt.classList.remove('locked');
      el.promptText.textContent = '🖥️ [E] / [Tab] / [U] – Upgrade-Terminal öffnen';
      el.promptSub.textContent = anyAffordable
        ? `Cashback bereit: ${formatMoney(run.cashback)} (Schnell-Kauf: [1]–[4])`
        : `Cashback: ${formatMoney(run.cashback)} • Run-Upgrades kaufen`;
      el.promptBarWrap.classList.add('hidden');
    } else if (activeZone.type === 'elevator') {
      if (!autoStats.elevatorActive) {
        el.prompt.classList.add('locked');
        el.promptText.textContent = 'Geld-Aufzug (1. Stock) noch inaktiv';
        el.promptSub.textContent = hasMobile
          ? 'Kaufe „Fließbänder & Aufzug“ Lv. 2 mit [4] oder [U]'
          : 'Am Terminal beim Van „Fließbänder & Aufzug“ Lv. 2 kaufen';
        el.promptBarWrap.classList.add('hidden');
      } else if (run.carriedCash <= 0.01) {
        el.prompt.classList.remove('locked');
        el.promptText.textContent = 'Geld-Aufzug bereit zum Auto-Abladen';
        el.promptSub.textContent = `Liefert automatisch an ${autoStats.targetShop.name} (${autoStats.targetShop.floorLabel})`;
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.remove('locked');
        el.promptText.textContent = `⚡ Automatisches Abladen → ${autoStats.targetShop.name}`;
        el.promptSub.textContent = `Tempo: ${formatMoney(autoStats.autoUnloadRate)}/Sek. • +20 % Cashback`;
        el.promptBarWrap.classList.remove('hidden');
        el.promptBar.style.width = `${fillRatio * 100}%`;
      }
    } else if (activeZone.type === 'shop') {
      const { shop } = activeZone;
      const unlocked = isShopUnlocked(shop, run.runSpent);
      if (!unlocked) {
        el.prompt.classList.add('locked');
        el.promptText.textContent = `Gesperrt: ${shop.name}`;
        const missing = Math.max(0, shop.unlockThreshold - run.runSpent);
        el.promptSub.textContent = `Noch ${formatMoney(missing)} Run-Ausgaben nötig`;
        el.promptBarWrap.classList.add('hidden');
      } else if (run.carriedCash <= 0.01) {
        el.prompt.classList.remove('locked');
        el.promptText.textContent = `${shop.name} – Kein Bargeld!`;
        el.promptSub.textContent = 'Zurück zum Geldtransporter am Eingang';
        el.promptBarWrap.classList.add('hidden');
      } else {
        el.prompt.classList.remove('locked');
        const rate = getShopSpendRate(shop, run.runUpgrades, buffs);
        el.promptText.textContent = hasAutoE
          ? `🧲 Auto-Kauf bei ${shop.name}…`
          : activeAction === 'spend'
            ? `Gibst Geld aus bei ${shop.name}…`
            : `[E] gedrückt halten – Ausgeben bei ${shop.name}`;
        el.promptSub.textContent = `Tempo: ${formatMoney(rate)}/Sek. • +20 % Cashback`;
        el.promptBarWrap.classList.remove('hidden');
        el.promptBar.style.width = `${fillRatio * 100}%`;
      }
    }
  }

  // Pooled 3D-to-2D projected floating +€ & NPC speech bubbles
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

  function spawnFloatingText(worldPos, text, colorHex = '#4ade80', isSpeech = false) {
    const item = floats[floatCursor];
    floatCursor = (floatCursor + 1) % MAX_FLOATS;
    item.active = true;
    item.age = 0;
    item.life = isSpeech ? 2.4 : 1.15;
    item.riseSpeed = isSpeech ? 0.3 : 1.35;
    item.worldPos.copy(worldPos);
    item.node.textContent = text;
    item.node.style.color = colorHex;
    item.node.className = isSpeech ? 'float-tag speech' : 'float-tag';
  }

  function updateFloatingTexts(dt, camera) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const hideAll = gameState.phase === 'title' || gameState.phase === 'intro' || gameState.phase === 'outro';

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
    setCutsceneCaption,
    openHowto,
    closeHowto,
    isHowtoOpen: () => howtoOpen,
    renderRunUpgradesModal,
    renderPrestigeModal,
    spawnFloatingText,
    updateFloatingTexts,
    clearFloatingTexts,
  };
}
