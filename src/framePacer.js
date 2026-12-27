/**
 * Deterministischer, VSync-bewusster Frame-Pacer.
 * - Erkennt die Display-Bildwiederholrate (z. B. 60 Hz / 120 Hz) per gleitendem Mittelwert.
 * - Lässt native rAF-Frames ohne Überspringen durch, sobald das gewünschte Ziel-FPS
 *   nahe der Display-Rate liegt (verhindert 60→30-FPS-Stutters durch CVDisplayLink-Jitter!).
 * - Drosselt sauber über einen Zeit-Akkumulator, wenn targetFps klar unter Display-Hz liegt
 *   (z. B. 30 FPS im Titelmenü, 30-FPS-Limit, 5 FPS unfokussiert, 60 FPS auf 120 Hz).
 */
export function createFramePacer() {
  let lastRafAt = 0;
  let lastRenderAt = 0;
  let budgetMs = 0;
  let displayIntervalMs = 1000 / 60;

  function step(now, targetFps = 0) {
    if (lastRafAt <= 0) {
      lastRafAt = now;
      lastRenderAt = now;
      budgetMs = 0;
      return { shouldRender: true, dt: 1 / 60 };
    }

    const rawDeltaMs = now - lastRafAt;
    lastRafAt = now;

    if (rawDeltaMs <= 0 || rawDeltaMs > 250) {
      budgetMs = 0;
      lastRenderAt = now;
      return { shouldRender: true, dt: 1 / 60 };
    }

    if (rawDeltaMs >= 1.5 && rawDeltaMs <= 36) {
      // Asymmetrischer EMA: konvergiert schneller zu hohen Display-Hz (120/240/360 Hz) und ignoriert einzelne GPU-Spikes
      const alpha = rawDeltaMs < displayIntervalMs ? 0.25 : 0.05;
      displayIntervalMs = displayIntervalMs * (1 - alpha) + rawDeltaMs * alpha;
    }

    const hasCap = Number.isFinite(targetFps) && targetFps > 0;
    const targetIntervalMs = hasCap ? 1000 / targetFps : 0;
    const maxDt = hasCap ? Math.max(0.05, Math.min(0.25, (targetIntervalMs / 1000) * 1.25)) : 0.05;

    // Native VSync-Pass-Through: niemals einen Frame durch Jitter verwerfen!
    if (!hasCap || targetIntervalMs <= displayIntervalMs * 1.12) {
      budgetMs = 0;
      const dt = Math.min(Math.max((now - lastRenderAt) / 1000, 0.001), maxDt);
      lastRenderAt = now;
      return { shouldRender: true, dt };
    }

    budgetMs += rawDeltaMs;
    if (budgetMs < targetIntervalMs - 2.0) {
      return { shouldRender: false, dt: 0 };
    }

    budgetMs = Math.min(budgetMs - targetIntervalMs, targetIntervalMs * 0.5);
    const dt = Math.min(Math.max((now - lastRenderAt) / 1000, 0.001), maxDt);
    lastRenderAt = now;
    return { shouldRender: true, dt };
  }

  function reset(now = 0) {
    lastRafAt = now;
    lastRenderAt = now;
    budgetMs = 0;
  }

  return {
    step,
    reset,
    getDisplayIntervalMs: () => displayIntervalMs,
  };
}
