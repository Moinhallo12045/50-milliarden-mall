import * as THREE from 'three';
import { getBillStyle } from './economy.js';
import { drawTintedUELogo, onUELogoReady } from './ueLogo.js';

function makeCashBundleTopTexture(style) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, 512, 256);

    // Euro-Banknoten-Grundfarbe
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, 512, 256);

    // Doppelter Banknoten-Rahmen
    ctx.strokeStyle = style.bandColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 452, 196);

    // Dezentes Guilloche-Oval in der Mitte
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.beginPath();
    ctx.ellipse(256, 128, 136, 84, 0, 0, Math.PI * 2);
    ctx.fill();

    // Banderole (Bündel-Streifen)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(74, 0, 56, 256);
    ctx.fillStyle = style.bandColor;
    ctx.fillRect(80, 0, 44, 256);

    // Echtes ue-Logo prominent auf der Oberseite
    drawTintedUELogo(ctx, 286, 128, 212, 124, style.bandColor, 0.96);

    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

function makeCashBundleSideTexture(style) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render() {
    ctx.clearRect(0, 0, 256, 96);

    // Geschichtete Schein-Kanten in abgestimmter Euro-Farbe (kein flacher Block!)
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, 256, 96);

    // Feine horizontale Schein-Lagen
    for (let y = 6; y < 96; y += 10) {
      ctx.fillStyle = y % 20 === 6 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, y, 256, 3);
    }

    // Außen-Kanten oben & unten für saubere Stapel-Trennung
    ctx.fillStyle = style.bandColor;
    ctx.fillRect(0, 0, 256, 5);
    ctx.fillRect(0, 91, 256, 5);

    // Umlaufende Papier-Banderole in der Mitte der Seite + ue-Logo direkt auf der Seite!
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(88, 0, 80, 96);
    ctx.fillStyle = style.bandColor;
    ctx.fillRect(92, 0, 4, 96);
    ctx.fillRect(160, 0, 4, 96);

    drawTintedUELogo(ctx, 128, 48, 56, 38, style.bandColor, 0.96);

    tex.needsUpdate = true;
  }

  render();
  onUELogoReady(render);
  return tex;
}

const bundleMatCache = new Map();

/**
 * Liefert ein gecachtes 6-Seiten-Material-Array ([+X,-X,+Y,-Y,+Z,-Z]) für realistische
 * Euro-Geldbündel mit gestapelten Schein-Kanten & ue-Logo auf Ober-, Unter- UND allen 4 Seiten!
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

  const topTex = makeCashBundleTopTexture(style);
  const sideTex = makeCashBundleSideTexture(style);

  const topMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: topTex,
    emissive: style.color,
    emissiveIntensity: 0.16,
    roughness: 0.34,
    metalness: 0.08,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: sideTex,
    emissive: style.color,
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.06,
  });

  // BoxGeometry Material-Reihenfolge: +X, -X, +Y (Top), -Y (Bottom), +Z, -Z
  const mats = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
  bundleMatCache.set(key, mats);
  return mats;
}
