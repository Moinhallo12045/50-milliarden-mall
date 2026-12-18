import { describe, expect, it } from 'vitest';
import { buildRibbonStripGeometry, subdivideRoundedPath } from '../src/automation.js';
import {
  detectDeviceProfile,
  isDocumentFullscreen,
  isFullscreenSupported,
  isIOSorIPadOS,
  requestMobileFullscreen,
  toggleMobileFullscreen,
} from '../src/deviceInput.js';

describe('Geräte-Weiche (Phone / Tablet / Desktop) & abgerundete Fließband-Kurven', () => {
  it('erkennt Phone (Querformat-Pflicht), Tablet (Touch ohne Lock) & Desktop (WASD/Maus) inkl. manuellem Override', () => {
    // Smartphone im Hochformat -> Touch + Querformat-Overlay aktiv!
    const phonePortrait = detectDeviceProfile({
      width: 390,
      height: 844,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile',
    });
    expect(phonePortrait).toMatchObject({
      deviceType: 'phone',
      useTouchControls: true,
      needsLandscape: true,
    });

    // Smartphone im Querformat -> Touch ohne Overlay
    const phoneLandscape = detectDeviceProfile({
      width: 844,
      height: 390,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile',
    });
    expect(phoneLandscape).toMatchObject({
      deviceType: 'phone',
      useTouchControls: true,
      needsLandscape: false,
    });

    // Tablet im Hochformat -> Touch-Controls, KEIN erzwungener Landscape-Lock
    const tabletPortrait = detectDeviceProfile({
      width: 768,
      height: 1024,
      coarsePointer: true,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)',
    });
    expect(tabletPortrait).toMatchObject({
      deviceType: 'tablet',
      useTouchControls: true,
      needsLandscape: false,
    });

    // Desktop -> klassisch Maus & WASD
    const desktop = detectDeviceProfile({
      width: 1440,
      height: 900,
      coarsePointer: false,
      maxTouchPoints: 0,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    });
    expect(desktop).toMatchObject({
      deviceType: 'desktop',
      useTouchControls: false,
      needsLandscape: false,
    });

    // Manuelle Übersteuerung (Touch auf Desktop / Desktop auf Tablet)
    expect(
      detectDeviceProfile({ width: 1440, height: 900, inputOverride: 'touch' }).useTouchControls,
    ).toBe(true);
    expect(
      detectDeviceProfile({
        width: 1024,
        height: 768,
        coarsePointer: true,
        maxTouchPoints: 5,
        inputOverride: 'desktop',
      }).useTouchControls,
    ).toBe(false);
  });

  it('rundet 90°-Fließband-Ecken in glatte Bézier-Bögen ohne Sprünge ab', () => {
    const raw = [
      [0, -4.2],
      [7.4, -4.2],
      [7.4, -18.0],
      [12.2, -18.0],
    ];
    const { pts, corners } = subdivideRoundedPath(raw, 0.78, 6);
    expect(corners).toHaveLength(2);
    expect(pts.length).toBeGreaterThan(raw.length + 8);
    expect(pts[0]).toEqual(raw[0]);
    expect(pts[pts.length - 1]).toEqual(raw[raw.length - 1]);

    // Keine scharfe Ecke [7.4, -4.2] bleibt exakt als harter 90°-Knick erhalten
    const hasExactSharpCorner = pts.some(
      ([x, z]) => Math.abs(x - 7.4) < 1e-6 && Math.abs(z - -4.2) < 1e-6,
    );
    expect(hasExactSharpCorner).toBe(false);

    // Alle Oberseiten-Normalen der Fließband-Geometrie müssen nach oben (+Y) zeigen (kein Back-Face-Culling!)
    const geo = buildRibbonStripGeometry(pts, 0.07, 0.34, 0.06, 1.35);
    const normAttr = geo.attributes.normal;
    const topVertCount = pts.length * 2;
    for (let i = 0; i < topVertCount; i++) {
      expect(normAttr.getY(i)).toBeGreaterThan(0.95);
    }
    geo.dispose();
  });

  it('handhabt Mobile-Fullscreen-API (request, toggle, exit) und Fallbacks ohne Fehler', async () => {
    expect(isFullscreenSupported(null)).toBe(false);
    expect(isDocumentFullscreen(null)).toBe(false);

    let fsEl = null;
    const fakeDoc = {
      fullscreenEnabled: true,
      get fullscreenElement() {
        return fsEl;
      },
      documentElement: {
        requestFullscreen: async () => {
          fsEl = fakeDoc.documentElement;
        },
      },
      exitFullscreen: async () => {
        fsEl = null;
      },
    };

    expect(isFullscreenSupported(fakeDoc, { userAgent: 'Android Chrome', platform: 'Linux', maxTouchPoints: 5 })).toBe(true);
    // Auf iPadOS (Desktop-UA „Macintosh“ + Multi-Touch) und iOS darf Web-Fullscreen NICHT getriggert werden („Typing in Fullscreen“-Bug)!
    expect(
      isIOSorIPadOS({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe(true);
    expect(
      isFullscreenSupported(fakeDoc, {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe(false);
    expect(await requestMobileFullscreen({ doc: fakeDoc })).toBe(true);
    expect(isDocumentFullscreen(fakeDoc)).toBe(true);
    expect(await toggleMobileFullscreen({ doc: fakeDoc })).toBe(true);
    expect(isDocumentFullscreen(fakeDoc)).toBe(false);
  });
});
