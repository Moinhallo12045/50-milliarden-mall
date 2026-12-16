import ueLogoUrl from './assets/ue-logo.png';

let logoImage = null;
let loaded = false;
const listeners = [];

if (typeof Image !== 'undefined') {
  logoImage = new Image();
  logoImage.onload = () => {
    loaded = true;
    while (listeners.length > 0) {
      const fn = listeners.shift();
      try {
        fn(logoImage);
      } catch {
        // ignore listener errors
      }
    }
  };
  logoImage.src = ueLogoUrl;
}

export function onUELogoReady(callback) {
  // Ruft Callback NUR asynchron nach dem Bild-Load auf (verhindert Doppel-Render, wenn schon geladen!)
  if (!loaded && logoImage) {
    listeners.push(callback);
  }
}

export function drawTintedUELogo(ctx, cx, cy, maxW, maxH, tintColor = '#0f172a', alpha = 1) {
  if (!loaded || !logoImage || !logoImage.width || !logoImage.height) return false;

  const scale = Math.min(maxW / logoImage.width, maxH / logoImage.height);
  const drawW = Math.max(1, Math.round(logoImage.width * scale));
  const drawH = Math.max(1, Math.round(logoImage.height * scale));

  const off = document.createElement('canvas');
  off.width = drawW;
  off.height = drawH;
  const octx = off.getContext('2d');
  octx.drawImage(logoImage, 0, 0, drawW, drawH);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = tintColor;
  octx.fillRect(0, 0, drawW, drawH);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(off, cx - drawW / 2, cy - drawH / 2);
  ctx.restore();
  return true;
}
