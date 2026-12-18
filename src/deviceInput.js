/**
 * Automatische (und manuell übersteuerbare) Geräte-Weiche für Phone / Tablet / Desktop:
 * - Phone: Virtuelle Touch-Controls + Querformat-Hinweis im Hochformat
 * - Tablet: Virtuelle Touch-Controls ohne erzwungenes Querformat
 * - Desktop: Klassisch WASD + Maus (PointerLock)
 */
export function detectDeviceProfile({
  width = 1280,
  height = 800,
  coarsePointer = false,
  maxTouchPoints = 0,
  userAgent = '',
  inputOverride = 'auto', // 'auto' | 'desktop' | 'touch'
} = {}) {
  const w = Math.max(1, Number(width) || 1280);
  const h = Math.max(1, Number(height) || 800);
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);
  const ua = String(userAgent || '');

  const isPhoneUA = /iphone|ipod|android.*mobile|windows phone|mobile/i.test(ua) && !/ipad|tablet/i.test(ua);
  const isTabletUA = /ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua);
  const hasTouch = Boolean(coarsePointer || (Number(maxTouchPoints) || 0) > 0);

  let deviceType = 'desktop';
  if (isPhoneUA || (hasTouch && !isTabletUA && minDim <= 540 && maxDim <= 960)) {
    deviceType = 'phone';
  } else if (isTabletUA || (hasTouch && minDim <= 1024)) {
    deviceType = 'tablet';
  }

  let useTouchControls = deviceType === 'phone' || deviceType === 'tablet';
  if (inputOverride === 'touch') useTouchControls = true;
  else if (inputOverride === 'desktop') useTouchControls = false;

  const needsLandscape = deviceType === 'phone' && h > w;

  return {
    deviceType,
    useTouchControls,
    needsLandscape,
    isPortrait: h > w,
  };
}

export function readRuntimeDeviceProfile(inputOverride = 'auto') {
  if (typeof window === 'undefined') {
    return detectDeviceProfile({ inputOverride });
  }
  const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  return detectDeviceProfile({
    width: window.innerWidth,
    height: window.innerHeight,
    coarsePointer,
    maxTouchPoints: navigator?.maxTouchPoints ?? 0,
    userAgent: navigator?.userAgent ?? '',
    inputOverride,
  });
}
