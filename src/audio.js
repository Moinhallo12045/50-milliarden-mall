export function createAudioEngine(initialMuted = false, initialVolume = 0.75) {
  let ctx = null;
  let masterGain = null;
  let muted = Boolean(initialMuted);
  const parsedInitialVol = Number(initialVolume);
  let volume = Math.min(1, Math.max(0, Number.isFinite(parsedInitialVol) ? parsedInitialVol : 0.75));
  let lastPickupSound = 0;
  let lastSpendSound = 0;

  function applyGain() {
    if (!masterGain || !ctx) return;
    const target = muted ? 0 : volume;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    freq = 440,
    endFreq = null,
    duration = 0.12,
    type = 'sine',
    gain = 0.12,
    delay = 0,
  }) {
    if (muted || volume <= 0.001) return;
    const audio = ensureContext();
    if (!audio || !masterGain) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseBurst(duration = 0.35, gain = 0.14, delay = 0) {
    if (muted || volume <= 0.001) return;
    const audio = ensureContext();
    if (!audio || !masterGain) return;

    const sampleRate = audio.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = audio.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const amp = audio.createGain();
    const now = audio.currentTime + delay;
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(amp);
    amp.connect(masterGain);
    source.start(now);
  }

  function playCashPickup(fillRatio = 0.5) {
    const now = performance.now();
    if (now - lastPickupSound < 85) return;
    lastPickupSound = now;

    const base = 360 + fillRatio * 300;
    playTone({ freq: base, endFreq: base * 1.18, duration: 0.075, type: 'triangle', gain: 0.075 });
  }

  function playCashSpend(shopTier = 1) {
    const now = performance.now();
    if (now - lastSpendSound < 95) return;
    lastSpendSound = now;

    const base = 520 + shopTier * 95;
    playTone({ freq: base, duration: 0.08, type: 'sine', gain: 0.09 });
    playTone({ freq: base * 1.5, duration: 0.11, type: 'triangle', gain: 0.075, delay: 0.03 });
  }

  function playShopUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.18, type: 'triangle', gain: 0.11, delay: i * 0.07 });
    });
  }

  function playUpgradeBuy() {
    playTone({ freq: 440, duration: 0.09, type: 'sine', gain: 0.1 });
    playTone({ freq: 660, duration: 0.14, type: 'triangle', gain: 0.11, delay: 0.055 });
  }

  function playRespec() {
    const notes = [784, 659.25, 523.25, 392, 587.33];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.12, type: 'triangle', gain: 0.09, delay: i * 0.045 });
    });
  }

  function playGoldCaseSpawn() {
    playTone({ freq: 587.33, duration: 0.12, type: 'triangle', gain: 0.1 });
    playTone({ freq: 880, duration: 0.18, type: 'sine', gain: 0.11, delay: 0.08 });
  }

  function playGoldCasePickup() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.16, type: 'triangle', gain: 0.11, delay: i * 0.055 });
    });
  }

  function playTurboBoost() {
    playTone({ freq: 240, endFreq: 980, duration: 0.28, type: 'sawtooth', gain: 0.09 });
    playTone({ freq: 520, endFreq: 1320, duration: 0.34, type: 'triangle', gain: 0.1, delay: 0.05 });
  }

  function playGlassCrash() {
    playTone({ freq: 145, endFreq: 42, duration: 0.45, type: 'sawtooth', gain: 0.16 });
    playNoiseBurst(0.55, 0.2, 0.02);
    // Scattered high glass tinkle
    [2200, 2850, 3400, 1950].forEach((f, i) => {
      playTone({ freq: f, endFreq: f * 0.85, duration: 0.09, type: 'sine', gain: 0.05, delay: 0.08 + i * 0.06 });
    });
  }

  function playSlotSpin() {
    for (let i = 0; i < 6; i++) {
      playTone({ freq: 340 + (i % 3) * 110, duration: 0.055, type: 'square', gain: 0.05, delay: i * 0.07 });
    }
  }

  function playSlotWin(isMega = false) {
    const notes = isMega
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone({ freq, duration: 0.16, type: 'triangle', gain: 0.11, delay: i * 0.06 });
    });
  }

  function playSlotLoss() {
    playTone({ freq: 260, endFreq: 190, duration: 0.14, type: 'triangle', gain: 0.09 });
    playTone({ freq: 185, endFreq: 135, duration: 0.18, type: 'triangle', gain: 0.08, delay: 0.12 });
  }

  function playError() {
    playTone({ freq: 195, endFreq: 145, duration: 0.13, type: 'sawtooth', gain: 0.08 });
  }

  function playCountdownTick(secondsLeft) {
    const freq = secondsLeft <= 5 ? 920 : 660;
    playTone({ freq, duration: 0.09, type: 'square', gain: 0.065 });
  }

  function playPoliceSiren() {
    for (let i = 0; i < 3; i++) {
      const offset = i * 0.56;
      playTone({ freq: 560, endFreq: 960, duration: 0.27, type: 'sawtooth', gain: 0.11, delay: offset });
      playTone({ freq: 960, endFreq: 560, duration: 0.27, type: 'sawtooth', gain: 0.11, delay: offset + 0.28 });
    }
  }

  function playTireScreech() {
    playTone({ freq: 1420, endFreq: 980, duration: 0.36, type: 'sawtooth', gain: 0.055 });
    playTone({ freq: 1860, endFreq: 1240, duration: 0.32, type: 'triangle', gain: 0.04, delay: 0.04 });
    playNoiseBurst(0.32, 0.09, 0.01);
  }

  function playPoliceDoorOpen() {
    playTone({ freq: 210, endFreq: 115, duration: 0.08, type: 'triangle', gain: 0.08 });
    playTone({ freq: 520, endFreq: 340, duration: 0.055, type: 'sine', gain: 0.05, delay: 0.04 });
  }

  function playVictoryFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((freq, idx) => {
      playTone({ freq, duration: 0.42, type: 'triangle', gain: 0.12, delay: idx * 0.09 });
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
    playRespec,
    playGoldCaseSpawn,
    playGoldCasePickup,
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
  };
}
