import * as THREE from 'three';
import {
  GOAL_AMOUNT,
  PERM_UPGRADES,
  POLICE_DELAY_PER_LEVEL,
  RUN_UPGRADES,
  SHOPS,
  calculateHype,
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
  isShopUnlocked,
} from './economy.js';

export function createUIController({
  gameState,
  onStartRun,
  onResume,
  onCloseUpgrades,
  onBuyRunUpgrade,
  onBuyPermUpgrade,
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
    hud: document.getElementById('hud'),
    runBadge: document.getElementById('hud-run-badge'),
    floorBadge: document.getElementById('hud-floor-badge'),
    botsBadge: document.getElementById('hud-bots-badge'),
    bestShop: document.getElementById('hud-best-shop'),
    autoBadge: document.getElementById('hud-auto-badge'),
    endlessTag: document.getElementById('hud-endless-tag'),
    timer: document.getElementById('hud-timer'),
    spentLabel: document.getElementById('hud-spent-label'),
    goalLabel: document.getElementById('hud-goal-label'),
    goalFill: document.getElementById('hud-goal-fill'),
    nextShopName: document.getElementById('hud-next-shop-name'),
    nextShopValue: document.getElementById('hud-next-shop-value'),
    nextShopFill: document.getElementById('hud-next-shop-fill'),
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
    cashback: document.getElementById('hud-cashback'),
    upgradeReady: document.getElementById('hud-upgrade-ready'),
    hype: document.getElementById('hud-hype'),
    hypePreview: document.getElementById('hud-hype-preview'),

    // Overlays
    overlayTitle: document.getElementById('overlay-title'),
    titleSaveSummary: document.getElementById('title-save-summary'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnTitlePrestige: document.getElementById('btn-title-prestige'),

    overlayUpgrades: document.getElementById('overlay-upgrades'),
    upgCashbackValue: document.getElementById('upg-cashback-value'),
    runUpgradesList: document.getElementById('run-upgrades-list'),
    upgShopsStrip: document.getElementById('upg-shops-strip'),
    btnCloseUpgrades: document.getElementById('btn-close-upgrades'),

    overlayPause: document.getElementById('overlay-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseGraphics: document.getElementById('btn-pause-graphics'),
    btnPauseMute: document.getElementById('btn-pause-mute'),
    btnEarlyPrestige: document.getElementById('btn-early-prestige'),
    btnResetSave: document.getElementById('btn-reset-save'),
    floatingLayer: document.getElementById('floating-popups'),

    overlayPrestige: document.getElementById('overlay-prestige'),
    prestigeRunPill: document.getElementById('prestige-run-pill'),
    prestigeHypeTotal: document.getElementById('prestige-hype-total'),
    prestigeRunSpent: document.getElementById('prestige-run-spent'),
    prestigeHypeEarned: document.getElementById('prestige-hype-earned'),
    prestigeBestRun: document.getElementById('prestige-best-run'),
    prestigeBotSpent: document.getElementById('prestige-bot-spent'),
    permUpgradesList: document.getElementById('perm-upgrades-list'),
    btnPrestigeReset: document.getElementById('btn-prestige-reset'),
    btnNextRun: document.getElementById('btn-next-run'),

    overlayVictory: document.getElementById('overlay-victory'),
    victorySpent: document.getElementById('victory-spent'),
    victoryTime: document.getElementById('victory-time'),
    victoryRun: document.getElementById('victory-run'),
    victoryHype: document.getElementById('victory-hype'),
    btnVictoryEndless: document.getElementById('btn-victory-endless'),
    btnVictoryPrestige: document.getElementById('btn-victory-prestige'),
  };

  let resetConfirmArmed = false;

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
  el.btnTitlePrestige.addEventListener('click', onOpenTitlePrestige);
  el.btnCloseUpgrades.addEventListener('click', onCloseUpgrades);
  el.btnResume.addEventListener('click', onResume);
  el.btnPauseGraphics.addEventListener('click', onToggleGraphics);
  el.btnPauseMute.addEventListener('click', onToggleMute);
  el.btnEarlyPrestige.addEventListener('click', onEarlyPrestige);
  el.btnResetSave.addEventListener('click', () => handleResetButtonClick(el.btnResetSave));
  el.btnPrestigeReset.addEventListener('click', () => handleResetButtonClick(el.btnPrestigeReset));
  el.btnNextRun.addEventListener('click', onStartRun);
  el.btnVictoryEndless.addEventListener('click', onContinueEndless);
  el.btnVictoryPrestige.addEventListener('click', onVictoryPrestige);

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

    // Shop strip
    el.upgShopsStrip.innerHTML = '';
    for (const shop of SHOPS) {
      const unlocked = isShopUnlocked(shop, run.runSpent);
      const rate = getShopSpendRate(shop, run.runUpgrades);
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

    el.permUpgradesList.innerHTML = '';
    for (const key of [
      'billSize',
      'policeDelay',
      'startCapacity',
      'bots',
      'logisticsSpeed',
      'logisticsCapacity',
    ]) {
      const def = PERM_UPGRADES[key];
      const level = meta.permUpgrades[key] ?? 0;
      const isMax = level >= def.maxLevel;
      const cost = getPermUpgradeCost(key, level);
      const affordable = !isMax && meta.hype >= cost;

      let preview = '';
      if (key === 'billSize') {
        const curStyle = getBillStyle(level);
        const nxtStyle = getBillStyle(level + 1);
        const curMult = getBillValueMultiplier(meta.permUpgrades);
        preview = `${curStyle.name} (×${formatInteger(curMult)}) → ${nxtStyle.name} (×${formatInteger(curMult * 2)})`;
      } else if (key === 'policeDelay') {
        const curSec = getRunDuration(meta.permUpgrades);
        preview = `${curSec} Sek. → ${curSec + POLICE_DELAY_PER_LEVEL} Sek.`;
      } else if (key === 'startCapacity') {
        const curStart = getStartCapacity(meta.permUpgrades);
        preview = `Start: ${formatMoney(curStart)} → ${formatMoney(curStart * 2)}`;
      } else if (key === 'bots') {
        preview = isMax ? `${level} aktive Bots (MAX)` : `${level} Bots → ${level + 1} Bots`;
      } else if (key === 'logisticsSpeed') {
        const cur = getLogisticsSpeedMultiplier(meta.permUpgrades);
        const nxt = getLogisticsSpeedMultiplier({ ...meta.permUpgrades, logisticsSpeed: level + 1 });
        preview = `×${cur.toFixed(2)} Tempo → ×${nxt.toFixed(2)} Tempo`;
      } else if (key === 'logisticsCapacity') {
        const cur = getLogisticsCapacityMultiplier(meta.permUpgrades);
        preview = `×${formatInteger(cur)} Kapa → ×${formatInteger(cur * 2)} Kapa`;
      }

      const card = document.createElement('div');
      card.className = `upgrade-card perm${affordable ? ' affordable' : ''}`;
      card.innerHTML = `
        <div>
          <div class="upg-head">
            <span class="upg-title">${def.name}</span>
            <span class="upg-level">Lv. ${level}${isMax ? ' MAX' : ''}</span>
          </div>
          <div class="upg-effect">${def.effectLabel}</div>
          <div class="upg-values">${preview}</div>
        </div>
        <button class="btn btn-perm" ${affordable ? '' : 'disabled'}>
          ${isMax ? 'Maximum erreicht' : `Kaufen (${formatInteger(cost)} Hype)`}
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        onBuyPermUpgrade(key);
        renderPrestigeModal();
      });
      el.permUpgradesList.appendChild(card);
    }
  }

  function renderVictoryModal() {
    const { meta, run } = gameState;
    el.victorySpent.textContent = formatMoney(run.runSpent);
    el.victoryTime.textContent = formatTimer(run.elapsed);
    el.victoryRun.textContent = `Run #${meta.runNumber}`;
    el.victoryHype.textContent = `+${formatInteger(calculateHype(run.runSpent))} Hype`;
  }

  function renderTitleSummary() {
    const { meta } = gameState;
    const hasProgress = meta.runNumber > 1 || meta.hype > 0 || meta.bestRunSpent > 0;
    el.titleSaveSummary.classList.toggle('hidden', !hasProgress);
    el.btnTitlePrestige.classList.toggle('hidden', !hasProgress);
    if (hasProgress) {
      el.titleSaveSummary.textContent =
        `Gespeicherter Stand: Run #${meta.runNumber} • ${formatInteger(meta.hype)} Hype • Bester Run: ${formatMoney(meta.bestRunSpent)}` +
        (meta.victories > 0 ? ` • Siege: ${meta.victories}` : '');
      el.btnStartGame.textContent = `Run #${meta.runNumber} starten`;
    } else {
      el.btnStartGame.textContent = 'In die Mall starten';
    }
  }

  function syncPhase() {
    const { phase, meta } = gameState;
    el.hud.classList.toggle('hidden', phase === 'title');
    el.overlayTitle.classList.toggle('hidden', phase !== 'title');
    el.overlayUpgrades.classList.toggle('hidden', phase !== 'upgrades');
    el.overlayPause.classList.toggle('hidden', phase !== 'paused');
    el.overlayPrestige.classList.toggle('hidden', phase !== 'prestige');
    el.overlayVictory.classList.toggle('hidden', phase !== 'victory');

    el.btnPauseGraphics.textContent = meta.highQuality
      ? 'Grafik: Hoch (Bloom & Schatten)'
      : 'Grafik: Leistung (Max. FPS)';
    el.btnPauseMute.textContent = meta.muted ? 'Sound: Aus' : 'Sound: An';
    el.muteText.textContent = meta.muted ? 'Ton Aus' : 'Ton An';

    if (phase === 'title') renderTitleSummary();
    if (phase === 'upgrades') renderRunUpgradesModal();
    if (phase === 'prestige') renderPrestigeModal();
    if (phase === 'victory') renderVictoryModal();
  }

  function updateHUD({ floor, escalatorInfo, activeZone, activeAction }) {
    const { meta, run, phase } = gameState;
    const maxCap = getMaxCapacity(meta.permUpgrades, run.runUpgrades);
    const fillRatio = maxCap > 0 ? Math.min(1, run.carriedCash / maxCap) : 0;

    // Vignette & Timer
    const urgent = phase === 'playing' && run.timeRemaining <= 15;
    const showVignette = urgent || phase === 'prestige';
    el.vignette.classList.toggle('hidden', !showVignette);
    el.timer.textContent = formatTimer(run.timeRemaining);
    el.timer.classList.toggle('danger', urgent);
    el.endlessTag.classList.toggle('hidden', !run.endlessContinued);

    // Top Left
    el.runBadge.textContent = `RUN #${meta.runNumber}`;
    el.floorBadge.textContent = floor === 2 ? 'OG (Etage 2)' : 'EG (Etage 1)';
    const botCount = meta.permUpgrades.bots ?? 0;
    el.botsBadge.textContent = `${botCount} ${botCount === 1 ? 'Bot' : 'Bots'}`;

    const bestShop = getHighestUnlockedShop(run.runSpent);
    const bestRate = getShopSpendRate(bestShop, run.runUpgrades);
    el.bestShop.textContent = `Top-Laden: ${bestShop.shortName} (${bestShop.floorLabel} • ${formatMoney(bestRate)}/s)`;

    const autoStats = getAutomationStats(meta.permUpgrades, run.runUpgrades, run.runSpent);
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
    // Combine true linear goal ratio with subtle log floor so bar is readable early while exact near 50 Mrd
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

    // Quick-Buy Chips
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

      chip.classList.toggle('affordable', canBuy);
      chip.classList.toggle('maxed', isMax);
      chip.querySelector('.qb-cost').textContent = isMax ? 'MAX' : formatMoney(cost);
    }

    // Bottom Left: Cash in Hand
    el.billBadge.textContent = getBillStyle(meta.permUpgrades.billSize).name;
    el.carried.textContent = formatMoney(run.carriedCash);
    el.capacity.textContent = formatMoney(maxCap);
    el.carryFill.style.width = `${fillRatio * 100}%`;

    // Bottom Right: Cashback & Hype
    el.cashback.textContent = formatMoney(run.cashback);
    el.upgradeReady.classList.toggle('hidden', !anyAffordable);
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
        el.promptText.textContent =
          activeAction === 'pickup'
            ? 'Nehme Bargeld auf…'
            : '[E] gedrückt halten – Bargeld aufnehmen';
        el.promptSub.textContent = `${formatMoney(run.carriedCash)} / ${formatMoney(maxCap)}`;
        el.promptBarWrap.classList.remove('hidden');
        el.promptBar.style.width = `${fillRatio * 100}%`;
      }
    } else if (activeZone.type === 'elevator') {
      if (!autoStats.elevatorActive) {
        el.prompt.classList.add('locked');
        el.promptText.textContent = 'Geld-Aufzug (1. Stock) noch inaktiv';
        el.promptSub.textContent = 'Kaufe „Fließbänder & Aufzug“ Lv. 2 mit [4] oder [Tab / U]';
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
        const rate = getShopSpendRate(shop, run.runUpgrades);
        el.promptText.textContent =
          activeAction === 'spend'
            ? `Gibst Geld aus bei ${shop.name}…`
            : `[E] gedrückt halten – Ausgeben bei ${shop.name}`;
        el.promptSub.textContent = `Tempo: ${formatMoney(rate)}/Sek. • +20 % Cashback`;
        el.promptBarWrap.classList.remove('hidden');
        el.promptBar.style.width = `${fillRatio * 100}%`;
      }
    }
  }

  // Pooled 3D-to-2D projected floating +€ & NPC speech bubbles
  const MAX_FLOATS = 28;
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
    item.life = isSpeech ? 2.1 : 1.15;
    item.riseSpeed = isSpeech ? 0.35 : 1.35;
    item.worldPos.copy(worldPos);
    item.node.textContent = text;
    item.node.style.color = colorHex;
    item.node.className = isSpeech ? 'float-tag speech' : 'float-tag';
  }

  function updateFloatingTexts(dt, camera) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const hideAll = gameState.phase === 'title';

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

      // Behind camera check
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
    renderRunUpgradesModal,
    renderPrestigeModal,
    spawnFloatingText,
    updateFloatingTexts,
    clearFloatingTexts,
  };
}
