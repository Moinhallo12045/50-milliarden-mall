import { describe, expect, it } from 'vitest';
import { createFramePacer } from '../src/framePacer.js';

describe('framePacer', () => {
  it('verwirft bei 60 FPS auf einem 60-Hz-Display mit ±2 ms Jitter keinen einzigen Frame', () => {
    const pacer = createFramePacer();
    const deltas = [14.8, 18.5, 15.0, 18.3, 14.9, 18.4, 15.1, 18.2, 16.6, 14.7, 18.6, 16.7];
    let now = 100;
    let rendered = 0;
    let skipped = 0;

    for (const d of [0, ...deltas, ...deltas]) {
      now += d;
      const res = pacer.step(now, 60);
      if (res.shouldRender) {
        rendered += 1;
        expect(res.dt).toBeGreaterThan(0);
        expect(res.dt).toBeLessThanOrEqual(0.05);
      } else {
        skipped += 1;
      }
    }

    expect(skipped).toBe(0);
    expect(rendered).toBe(deltas.length * 2 + 1);
  });

  it('drosselt 30 FPS auf einem 60-Hz-Display sauber auf ~30 FPS ohne Doppel-Skips', () => {
    const pacer = createFramePacer();
    let now = 0;
    let rendered = 0;
    const renderIntervals = [];
    let lastRender = null;

    for (let i = 0; i < 60; i++) {
      now += 1000 / 60;
      const res = pacer.step(now, 30);
      if (res.shouldRender) {
        rendered += 1;
        if (lastRender !== null) renderIntervals.push(now - lastRender);
        lastRender = now;
      }
    }

    expect(rendered).toBeGreaterThanOrEqual(29);
    expect(rendered).toBeLessThanOrEqual(31);
    for (const iv of renderIntervals) {
      expect(iv).toBeCloseTo(1000 / 30, 0);
    }
  });

  it('drosselt 60 FPS auf einem 120-Hz-Display sauber auf ~60 FPS', () => {
    const pacer = createFramePacer();
    let now = 0;
    let rendered = 0;

    for (let i = 0; i < 120; i++) {
      now += 1000 / 120;
      if (pacer.step(now, 60).shouldRender) rendered += 1;
    }

    expect(rendered).toBeGreaterThanOrEqual(58);
    expect(rendered).toBeLessThanOrEqual(62);
  });

  it('drosselt unfokussiert sauber auf 5 FPS und begrenzt dt nach reset() / langen Pausen', () => {
    const pacer = createFramePacer();
    let now = 0;
    let rendered = 0;

    for (let i = 0; i < 120; i++) {
      now += 1000 / 60;
      if (pacer.step(now, 5).shouldRender) rendered += 1;
    }
    expect(rendered).toBeGreaterThanOrEqual(9);
    expect(rendered).toBeLessThanOrEqual(12);

    // Große Pause (>250 ms) nach Tab-Wechsel
    const afterPause = pacer.step(now + 1500, 60);
    expect(afterPause.shouldRender).toBe(true);
    expect(afterPause.dt).toBeCloseTo(1 / 60, 5);

    pacer.reset(0);
    const afterReset = pacer.step(5000, 60);
    expect(afterReset.shouldRender).toBe(true);
    expect(afterReset.dt).toBeCloseTo(1 / 60, 5);
  });

  it('drosselt 60 FPS auf 360-Hz-Displays und bleibt gegen einzelne GPU-Spikes stabil', () => {
    const pacer = createFramePacer();
    let now = 0;
    let rendered = 0;

    // 360 Frames in 1 Sekunde auf einem 360-Hz-Display -> ~60 Renders
    for (let i = 0; i < 360; i++) {
      now += 1000 / 360;
      if (pacer.step(now, 60).shouldRender) rendered += 1;
    }
    expect(rendered).toBeGreaterThanOrEqual(57);
    expect(rendered).toBeLessThanOrEqual(63);

    // Ein einzelner 50-ms-GPU-Spike darf die 360-Hz-Drosselung danach nicht dauerhaft aushebeln
    now += 50;
    pacer.step(now, 60);
    let renderedAfterSpike = 0;
    for (let i = 0; i < 360; i++) {
      now += 1000 / 360;
      if (pacer.step(now, 60).shouldRender) renderedAfterSpike += 1;
    }
    expect(renderedAfterSpike).toBeGreaterThanOrEqual(57);
    expect(renderedAfterSpike).toBeLessThanOrEqual(64);
  });

  it('hält bei 20 FPS (unfokussiertes Fenster) echte 1:1-Spielzeit ohne Zeitlupe', () => {
    const pacer = createFramePacer();
    let now = 0;
    let totalDt = 0;
    for (let i = 0; i < 120; i++) {
      now += 1000 / 60;
      const res = pacer.step(now, 20);
      if (res.shouldRender) totalDt += res.dt;
    }
    // 120 × 16,67 ms = 2,0 s Echtzeit -> totalDt ~ 1,9–2,1 s (keine 4×-Zeitlupe!)
    expect(totalDt).toBeGreaterThan(1.85);
    expect(totalDt).toBeLessThan(2.15);
  });
});
