export function createAudioEngine(initialMuted = false) {
  let ctx = null;
  let muted = Boolean(initialMuted);
  let lastPickupAt = 0;
  let lastSpendAt = 0;

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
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
    gain = 0.08,
    delay = 0,
  }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const vol = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCashPickup(fillRatio = 0.5) {
    const now = performance.now();
    if (now - lastPickupAt < 85) return;
    lastPickupAt = now;

    const baseFreq = 320 + fillRatio * 340;
    playTone({
      freq: baseFreq,
      endFreq: baseFreq * 1.25,
      duration: 0.065,
      type: 'triangle',
      gain: 0.055,
    });
  }

  function playCashSpend(shopTier = 1) {
    const now = performance.now();
    if (now - lastSpendAt < 105) return;
    lastSpendAt = now;

    const root = 520 + (shopTier - 1) * 75;
    playTone({ freq: root, endFreq: root * 1.18, duration: 0.08, type: 'sine', gain: 0.06 });
    playTone({
      freq: root * 1.5,
      duration: 0.09,
      type: 'triangle',
      gain: 0.045,
      delay: 0.03,
    });
  }

  function playShopUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone({
        freq: n,
        duration: 0.22,
        type: 'triangle',
        gain: 0.09,
        delay: i * 0.08,
      });
    });
  }

  function playUpgradeBuy() {
    playTone({ freq: 587.33, duration: 0.1, type: 'triangle', gain: 0.08 });
    playTone({ freq: 880, duration: 0.16, type: 'triangle', gain: 0.085, delay: 0.065 });
  }

  function playRespec() {
    const notes = [880, 740, 622, 523];
    notes.forEach((n, i) => {
      playTone({ freq: n, duration: 0.14, type: 'sine', gain: 0.075, delay: i * 0.055 });
    });
  }

  function playGambaSpawn() {
    const notes = [659.25, 987.77, 1318.5];
    notes.forEach((n, i) => {
      playTone({ freq: n, duration: 0.16, type: 'sine', gain: 0.07, delay: i * 0.07 });
    });
  }

  function playGambaJackpot() {
    // Festive casino slot-machine arpeggio jingle!
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => {
      playTone({
        freq: n,
        duration: i === notes.length - 1 ? 0.42 : 0.12,
        type: 'triangle',
        gain: 0.095,
        delay: i * 0.065,
      });
    });
  }

  function playTurboBoost() {
    playTone({ freq: 240, endFreq: 1120, duration: 0.32, type: 'sawtooth', gain: 0.065 });
    playTone({ freq: 587.33, endFreq: 1174.66, duration: 0.28, type: 'triangle', gain: 0.08, delay: 0.05 });
  }

  function playIntroCrashCue() {
    playTone({ freq: 140, endFreq: 42, duration: 0.45, type: 'sawtooth', gain: 0.11 });
    playTone({ freq: 680, endFreq: 920, duration: 0.45, type: 'sine', gain: 0.045, delay: 0.55 });
    playTone({ freq: 920, endFreq: 680, duration: 0.45, type: 'sine', gain: 0.04, delay: 1.0 });
  }

  function playRocketIgnition() {
    playTone({ freq: 95, endFreq: 190, duration: 1.4, type: 'sawtooth', gain: 0.07 });
    playTone({ freq: 392, endFreq: 1046.5, duration: 1.2, type: 'triangle', gain: 0.08, delay: 0.35 });
  }

  function playError() {
    playTone({ freq: 185, endFreq: 130, duration: 0.13, type: 'sawtooth', gain: 0.05 });
  }

  function playCountdownTick(secondsLeft) {
    const urgent = secondsLeft <= 5;
    playTone({
      freq: urgent ? 1040 : 760,
      duration: urgent ? 0.09 : 0.065,
      type: 'square',
      gain: urgent ? 0.055 : 0.035,
    });
  }

  function playPoliceSiren() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const vol = audio.createGain();
    osc.type = 'sawtooth';

    const freqs = [680, 960, 680, 960, 680, 960, 680];
    osc.frequency.setValueAtTime(freqs[0], now);
    for (let i = 1; i < freqs.length; i++) {
      osc.frequency.linearRampToValueAtTime(freqs[i], now + i * 0.34);
    }

    vol.gain.setValueAtTime(0.001, now);
    vol.gain.linearRampToValueAtTime(0.09, now + 0.1);
    vol.gain.setValueAtTime(0.09, now + 1.85);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    osc.connect(filter);
    filter.connect(vol);
    vol.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 2.4);
  }

  function playVictoryFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      playTone({
        freq: n,
        duration: 0.45,
        type: 'triangle',
        gain: 0.09,
        delay: idx * 0.09,
      });
    });
  }

  return {
    unlock: ensureContext,
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    playCashPickup,
    playCashSpend,
    playShopUnlock,
    playUpgradeBuy,
    playRespec,
    playGambaSpawn,
    playGambaJackpot,
    playTurboBoost,
    playIntroCrashCue,
    playRocketIgnition,
    playError,
    playCountdownTick,
    playPoliceSiren,
    playVictoryFanfare,
  };
}
