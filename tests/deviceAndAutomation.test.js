import { describe, expect, it } from 'vitest';
import {
  BELT_NETWORK_LAYOUT,
  JUNCTION_HALF,
  buildRibbonStripGeometry,
  computeJunctionOpenSides,
  subdivideRoundedPath,
} from '../src/automation.js';
import { WORLD_CONFIG } from '../src/world.js';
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

  it('verbindet alle 4 Glas-Weichen-Kammern bündig ohne überlappende OG-Strecken oder Rolltreppen-Kollisionen', () => {
    const { egRoutes, ogRoutes, junctions } = BELT_NETWORK_LAYOUT;
    expect(junctions.map((j) => j.id)).toEqual([
      'junc_eg_right',
      'junc_eg_left',
      'junc_og_center',
      'junc_og_right',
    ]);

    const byId = Object.fromEntries([...egRoutes, ...ogRoutes].map((r) => [r.id, r]));
    const jById = Object.fromEntries(junctions.map((j) => [j.id, j]));

    // Exakte bündige Anschlüsse im Abstand JUNCTION_HALF an allen 4 Weichen
    expect(byId.egRightTrunk.points.at(-1)).toEqual([jById.junc_eg_right.x, jById.junc_eg_right.z + JUNCTION_HALF]);
    expect(byId.kiosk.points[0]).toEqual([jById.junc_eg_right.x + JUNCTION_HALF, jById.junc_eg_right.z]);
    expect(byId.electronics.points[0]).toEqual([jById.junc_eg_right.x, jById.junc_eg_right.z - JUNCTION_HALF]);

    expect(byId.egLeftTrunk.points.at(-1)).toEqual([jById.junc_eg_left.x, jById.junc_eg_left.z + JUNCTION_HALF]);
    expect(byId.sneaker.points[0]).toEqual([jById.junc_eg_left.x - JUNCTION_HALF, jById.junc_eg_left.z]);
    expect(byId.gucci.points[0]).toEqual([jById.junc_eg_left.x, jById.junc_eg_left.z - JUNCTION_HALF]);

    expect(byId.ogTrunk.points.at(-1)).toEqual([jById.junc_og_center.x, jById.junc_og_center.z + JUNCTION_HALF]);
    expect(byId.ogRightTrunk.points[0]).toEqual([jById.junc_og_center.x + JUNCTION_HALF, jById.junc_og_center.z]);
    expect(byId.island.points[0]).toEqual([jById.junc_og_center.x - JUNCTION_HALF, jById.junc_og_center.z]);

    expect(byId.ogRightTrunk.points.at(-1)).toEqual([jById.junc_og_right.x, jById.junc_og_right.z + JUNCTION_HALF]);
    expect(byId.supercar.points[0]).toEqual([jById.junc_og_right.x + JUNCTION_HALF, jById.junc_og_right.z]);
    expect(byId.space.points[0]).toEqual([jById.junc_og_right.x, jById.junc_og_right.z - JUNCTION_HALF]);

    // Keine doppelt überlagerten OG-Segmente mehr (eindeutige Segment-Schlüssel)
    const ogSegKeys = new Set();
    for (const route of ogRoutes) {
      for (let i = 0; i < route.points.length - 1; i++) {
        const a = route.points[i];
        const b = route.points[i + 1];
        const key = [a, b].map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).sort().join('->');
        expect(ogSegKeys.has(key)).toBe(false);
        ogSegKeys.add(key);
      }
    }

    // EG-Trichter-Bögen kollidieren nicht mit den Rolltreppen-Rechtecken (inkl. halber Tunnelbreite)
    const hitEscalator = (x, z, rampX) =>
      x > rampX.min - JUNCTION_HALF &&
      x < rampX.max + JUNCTION_HALF &&
      z > WORLD_CONFIG.rampEndZ - JUNCTION_HALF &&
      z < WORLD_CONFIG.rampBottomSafetyZ + JUNCTION_HALF;
    for (const id of ['egRightTrunk', 'egLeftTrunk']) {
      const { pts } = subdivideRoundedPath(byId[id].points, 0.85, 10);
      for (const [x, z] of pts) {
        expect(hitEscalator(x, z, WORLD_CONFIG.leftRampX)).toBe(false);
        expect(hitEscalator(x, z, WORLD_CONFIG.rightRampX)).toBe(false);
      }
    }

    // Dynamische Seitenöffnungen der Weichen-Kammern prüfen
    expect(computeJunctionOpenSides('junc_eg_right', { kiosk: true })).toEqual({
      visible: true,
      north: false,
      south: true,
      east: true,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_eg_right', { kiosk: true, electronics: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: true,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_eg_left', { gucci: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: false,
      west: false,
    });
    expect(computeJunctionOpenSides('junc_og_center', { supercar: true, island: true })).toEqual({
      visible: true,
      north: false,
      south: true,
      east: true,
      west: true,
    });
    expect(computeJunctionOpenSides('junc_og_right', { space: true })).toEqual({
      visible: true,
      north: true,
      south: true,
      east: false,
      west: false,
    });
  });
});
