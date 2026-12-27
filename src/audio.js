export function createAudioEngine(initialMuted = false, initialVolume = 0.75) {
  let ctx = null;
  let masterGain = null;
  let cachedNoiseBuffer = null;
  let cachedNoiseSampleRate = 0;
  let muted = Boolean(initialMuted);
  const parsedInitialVol = Number(initialVolume);
  let volume = Math.min(1, Math.max(0, Number.isFinite(parsedInitialVol) ? parsedInitialVol : 0.75));
  let lastPickupSound = 0;
  let lastSpendSound = 0;
  let spendNoteStep = 0;

  // Warme Dur-Pentatonik-Intervalle für angenehmes, nie nervendes Kassen-Feedback
  const PENTATONIC = [1.0, 1.125, 1.25, 1.5, 1.667, 2.0];

  function applyGain() {
    if (!masterGain || !ctx || ctx.state === 'closed') return;
    const target = muted ? 0 : volume;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues?.(now);
    masterGain.gain.setTargetAtTime(target, now, 0.02);
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (ctx && ctx.state === 'closed') {
      ctx = null;
      masterGain = null;
      cachedNoiseBuffer = null;
      cachedNoiseSampleRate = 0;
    }
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : volume;
        masterGain.connect(ctx.destination);
      } catch {
        ctx = null;
        masterGain = null;
        return null;
      }
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getSharedNoiseBuffer(audio) {
    if (cachedNoiseBuffer && cachedNoiseSampleRate === audio.sampleRate) {
      return cachedNoiseBuffer;
    }
    const sampleRate = audio.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * 0.6));
    const buffer = audio.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    cachedNoiseBuffer = buffer;
    cachedNoiseSampleRate = sampleRate;
    return buffer;
  }

  function playTone({
    freq = 440,
    endFreq = null,
    duration = 0.12,
    type = 'sine',
    gain = 0.12,
    delay = 0,
    attack = 0.014,
  }) {
    if (muted || volume <= 0.001) return;
    const audio = ensureContext();
    if (!audio || !masterGain || audio.state !== 'running') return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + Math.min(attack, duration * 0.4));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(masterGain);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration = 0.35, gain = 0.14, delay = 0, centerFreq = 1800) {
    if (muted || volume <= 0.001) return;
    const audio = ensureContext();
    if (!audio || !masterGain || audio.state !== 'running') return;

    const source = audio.createBufferSource();
    source.buffer = getSharedNoiseBuffer(audio);
    source.loop = duration > 0.58;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;

    const amp = audio.createGain();
    const now = audio.currentTime + delay;
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(amp);
    amp.connect(masterGain);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      amp.disconnect();
    };
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  function playCashPickup(fillRatio = 0.5) {
    const now = performance.now();
    if (now - lastPickupSound < 92) return;
    lastPickupSound = now;

    const base = 330 + fillRatio * 240;
    playTone({ freq: base, endFreq: base * 1.15, duration: 0.08, type: 'sine', gain: 0.065 });
    playTone({ freq: base * 1.5, duration: 0.06, type: 'triangle', gain: 0.032, delay: 0.015 });
  }

  function playCashSpend(shopTier = 1) {
    const now = performance.now();
    if (now - lastSpendSound < 105) return;
    lastSpendSound = now;

    const stepMult = PENTATONIC[spendNoteStep % PENTATONIC.length];
    spendNoteStep += 1;
    const root = 392 + Math.min(7, shopTier) * 34;
    const freq = root * (0.94 + stepMult * 0.14);
    playTone({ freq, duration: 0.09, type: 'sine', gain: 0.075 });
    playTone({ freq: freq * 1.5, duration: 0.11, type: 'triangle', gain: 0.048, delay: 0.025 });
  }

  function playShopUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.2, type: 'triangle', gain: 0.1, delay: i * 0.07 });
      playTone({ freq: freq * 2, duration: 0.14, type: 'sine', gain: 0.032, delay: i * 0.07 + 0.01 });
    });
  }

  function playUpgradeBuy() {
    playTone({ freq: 440, duration: 0.1, type: 'sine', gain: 0.09 });
    playTone({ freq: 659.25, duration: 0.14, type: 'triangle', gain: 0.095, delay: 0.05 });
  }

  function playSynergyUnlock() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.24, type: 'triangle', gain: 0.095, delay: i * 0.055 });
      playTone({ freq: freq * 1.5, duration: 0.18, type: 'sine', gain: 0.035, delay: i * 0.055 + 0.015 });
    });
  }

  function playRespec() {
    const notes = [784, 659.25, 523.25, 392, 587.33];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.12, type: 'triangle', gain: 0.085, delay: i * 0.045 });
    });
  }

  function playGoldCaseSpawn() {
    playTone({ freq: 587.33, duration: 0.14, type: 'triangle', gain: 0.09 });
    playTone({ freq: 880, duration: 0.2, type: 'sine', gain: 0.095, delay: 0.08 });
  }

  function playGoldCasePickup() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.17, type: 'triangle', gain: 0.095, delay: i * 0.055 });
    });
  }

  function playFlashSale() {
    // Elegante Kaufhaus-Durchsage-Glocke (4-Ton-Ding-Dong)
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.22, type: 'sine', gain: 0.095, delay: i * 0.075 });
      playTone({ freq: freq * 2, duration: 0.14, type: 'triangle', gain: 0.03, delay: i * 0.075 });
    });
  }

  function playRelicFound() {
    // Mysteriös-goldener Entdeckungs-Akkord
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.28, type: 'triangle', gain: 0.1, delay: i * 0.08 });
      playTone({ freq: freq * 0.5, duration: 0.3, type: 'sine', gain: 0.055, delay: i * 0.08 });
    });
  }

  function playSpeziFizz() {
    // Kurzer, witziger Kohlensäure-Zischer + fröhlicher Plopp für Thomas' Spezi-Hype!
    playNoiseBurst(0.22, 0.09, 0, 5200);
    playTone({ freq: 420, endFreq: 760, duration: 0.12, type: 'sine', gain: 0.09, delay: 0.05 });
    playTone({ freq: 659.25, duration: 0.16, type: 'triangle', gain: 0.085, delay: 0.14 });
    playTone({ freq: 880, duration: 0.2, type: 'sine', gain: 0.085, delay: 0.21 });
  }

  function playTurboBoost() {
    // Warmer, druckvoller Energie-Sweep ohne schrilles Sägezahn-Kratzen
    playTone({ freq: 220, endFreq: 660, duration: 0.28, type: 'triangle', gain: 0.1 });
    playTone({ freq: 440, endFreq: 1174.66, duration: 0.34, type: 'sine', gain: 0.095, delay: 0.045 });
  }

  function playGlassCrash() {
    playTone({ freq: 145, endFreq: 42, duration: 0.45, type: 'triangle', gain: 0.16 });
    playNoiseBurst(0.55, 0.18, 0.02, 2200);
    [2200, 2850, 3400, 1950].forEach((f, i) => {
      playTone({ freq: f, endFreq: f * 0.85, duration: 0.09, type: 'sine', gain: 0.048, delay: 0.08 + i * 0.06 });
    });
  }

  function playSlotSpin() {
    for (let i = 0; i < 6; i++) {
      playTone({ freq: 360 + (i % 3) * 110, duration: 0.055, type: 'triangle', gain: 0.055, delay: i * 0.07 });
    }
  }

  function playSlotWin(isMega = false) {
    const notes = isMega
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.17, type: 'triangle', gain: 0.1, delay: i * 0.06 });
    });
  }

  function playSlotLoss() {
    playTone({ freq: 260, endFreq: 190, duration: 0.14, type: 'triangle', gain: 0.08 });
    playTone({ freq: 185, endFreq: 135, duration: 0.18, type: 'sine', gain: 0.075, delay: 0.12 });
  }

  function playError() {
    // Sanfter Holz-/Messing-Klopfer statt schrillem Buzzer
    playTone({ freq: 210, endFreq: 150, duration: 0.11, type: 'triangle', gain: 0.075 });
  }

  function playCountdownTick(secondsLeft) {
    const freq = secondsLeft <= 5 ? 880 : 620;
    playTone({ freq, duration: 0.08, type: 'triangle', gain: 0.065 });
  }

  function playPoliceSiren() {
    for (let i = 0; i < 3; i++) {
      const offset = i * 0.56;
      playTone({ freq: 560, endFreq: 960, duration: 0.27, type: 'triangle', gain: 0.11, delay: offset });
      playTone({ freq: 960, endFreq: 560, duration: 0.27, type: 'triangle', gain: 0.11, delay: offset + 0.28 });
    }
  }

  function playTireScreech() {
    playTone({ freq: 1320, endFreq: 920, duration: 0.34, type: 'triangle', gain: 0.05 });
    playNoiseBurst(0.32, 0.08, 0.01, 2100);
  }

  function playPoliceDoorOpen() {
    playTone({ freq: 210, endFreq: 115, duration: 0.08, type: 'triangle', gain: 0.08 });
    playTone({ freq: 520, endFreq: 340, duration: 0.055, type: 'sine', gain: 0.05, delay: 0.04 });
  }

  function playVictoryFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      playTone({ freq, duration: 0.42, type: 'triangle', gain: 0.11, delay: idx * 0.09 });
      playTone({ freq: freq * 0.5, duration: 0.4, type: 'sine', gain: 0.05, delay: idx * 0.09 });
    });
  }

  function playSecretEndingFanfare() {
    const chord = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    chord.forEach((freq, idx) => {
      playTone({ freq, duration: 0.46, type: 'triangle', gain: 0.11, delay: idx * 0.085 });
      playTone({ freq: freq * 0.5, duration: 0.42, type: 'sine', gain: 0.055, delay: idx * 0.085 });
    });
  }

  return {
    unlock: ensureContext,
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      applyGain();
    },
    setVolume(nextVol) {
      const parsed = Number(nextVol);
      volume = Math.min(1, Math.max(0, Number.isFinite(parsed) ? parsed : 0));
      applyGain();
    },
    isMuted() {
      return muted;
    },
    getVolume() {
      return volume;
    },
    playCashPickup,
    playCashSpend,
    playShopUnlock,
    playUpgradeBuy,
    playSynergyUnlock,
    playRespec,
    playGoldCaseSpawn,
    playGoldCasePickup,
    playFlashSale,
    playRelicFound,
    playSpeziFizz,
    playTurboBoost,
    playGlassCrash,
    playSlotSpin,
    playSlotWin,
    playSlotLoss,
    playError,
    playCountdownTick,
    playPoliceSiren,
    playTireScreech,
    playPoliceDoorOpen,
    playVictoryFanfare,
    playSecretEndingFanfare,
  };
}
