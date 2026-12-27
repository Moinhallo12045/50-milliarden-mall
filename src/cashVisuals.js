import * as THREE from 'three';
import { getBillStyle } from './economy.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

const ATLAS_W = 512;
const ATLAS_H = 384;
// Canvas-Layout (flipY = true -> v=1 ist y=0 oben, v=0 ist y=ATLAS_H unten):
// Top/Bottom: y = 0..255  -> v ∈ [0.335, 1.0]
// Sicherheits-Puffer: y = 256..275
// Seiten: y = 276..383    -> v ∈ [0.0, 0.28]
const TOP_V_MIN = 0.335;
const TOP_V_SPAN = 1.0 - TOP_V_MIN;
const SIDE_V_MAX = 0.28;

/**
 * Erzeugt eine BoxGeometry mit genau 1 Materialgruppe (1 Draw Call statt 6!),
 * deren UVs direkt auf den 512×384-Geldbündel-Atlas gemappt sind.
 */
export function createCashBundleBoxGeometry(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  if (uv) {
    // BoxGeometry Vertex-Reihenfolge: 0..3 (+X), 4..7 (-X), 8..11 (+Y Top), 12..15 (-Y Bottom), 16..19 (+Z), 20..23 (-Z)
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const isTopOrBottom = i >= 8 && i < 16;
      const mappedV = isTopOrBottom ? TOP_V_MIN + v * TOP_V_SPAN : v * SIDE_V_MAX;
      uv.setXY(i, u, mappedV);
    }
    uv.needsUpdate = true;
  }
  geo.clearGroups();
  return geo;
}

function drawBundleTopRegion(ctx, style) {
  const h = 256;
  ctx.fillStyle = style.color;
  ctx.fillRect(0, 0, ATLAS_W, h);

  // Doppelter Banknoten-Rahmen
  ctx.strokeStyle = style.bandColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, ATLAS_W - 28, h - 28);
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, ATLAS_W - 60, h - 60);

  // Dezentes Guilloche-Oval in der Mitte
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.beginPath();
  ctx.ellipse(256, 128, 136, 84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Banderole (Bündel-Streifen)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(74, 0, 56, h);
  ctx.fillStyle = style.bandColor;
  ctx.fillRect(80, 0, 44, h);

  // Echtes ue-Logo prominent auf der Oberseite
  drawTintedUELogo(ctx, 286, 128, 212, 124, style.bandColor, 0.96);
}

function drawBundleSideRegion(ctx, style) {
  const y0 = 276;
  const h = ATLAS_H - y0; // 108 px

  // Geschichtete Schein-Kanten in abgestimmter Euro-Farbe
  ctx.fillStyle = style.color;
  ctx.fillRect(0, y0, ATLAS_W, h);

  // Feine horizontale Schein-Lagen
  for (let y = 8, row = 0; y < h - 6; y += 11, row += 1) {
    ctx.fillStyle = row % 2 === 0 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(0, y0 + y, ATLAS_W, 3);
  }

  // Außen-Kanten oben & unten für saubere Stapel-Trennung
  ctx.fillStyle = style.bandColor;
  ctx.fillRect(0, y0, ATLAS_W, 6);
  ctx.fillRect(0, y0 + h - 6, ATLAS_W, 6);

  // Umlaufende Papier-Banderole in der Mitte der Seite + ue-Logo
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(176, y0, 160, h);
  ctx.fillStyle = style.bandColor;
  ctx.fillRect(184, y0, 8, h);
  ctx.fillRect(320, y0, 8, h);

  drawTintedUELogo(ctx, 256, y0 + h * 0.5, 112, 44, style.bandColor, 0.96);
}

function makeCashBundleAtlasTexture(style) {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, ATLAS_W, ATLAS_H);
    drawBundleTopRegion(ctx, style);
    // Pufferzeile gegen Mipmap-Bleeding in der Grundfarbe füllen
    ctx.fillStyle = style.bandColor;
    ctx.fillRect(0, 256, ATLAS_W, 20);
    drawBundleSideRegion(ctx, style);
    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

const bundleMatCache = new Map();

/**
 * Liefert ein einziges gecachtes Atlas-Material (1 Draw Call statt 6!) für realistische
 * Euro-Geldbündel mit gestapelten Schein-Kanten & ue-Logo auf Ober-, Unter- und allen 4 Seiten.
 */
export function getSharedCashBundleMaterials(billTierOrStyle = 0) {
  const style =
    billTierOrStyle && typeof billTierOrStyle === 'object'
      ? billTierOrStyle
      : getBillStyle(billTierOrStyle);
  const key = `${style.label}:${style.color}:${style.bandColor}`;
  if (bundleMatCache.has(key)) {
    return bundleMatCache.get(key);
  }

  const atlasTex = makeCashBundleAtlasTexture(style);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: atlasTex,
    emissive: style.color,
    emissiveIntensity: 0.15,
    roughness: 0.36,
    metalness: 0.07,
  });

  bundleMatCache.set(key, mat);
  return mat;
}
