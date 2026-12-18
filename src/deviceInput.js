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
  const vv = window.visualViewport;
  const width = Math.round(vv?.width || window.innerWidth);
  const height = Math.round(vv?.height || window.innerHeight);
  return detectDeviceProfile({
    width,
    height,
    coarsePointer,
    maxTouchPoints: navigator?.maxTouchPoints ?? 0,
    userAgent: navigator?.userAgent ?? '',
    inputOverride,
  });
}

export function isIOSorIPadOS({
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  platform = typeof navigator !== 'undefined' ? navigator.platform : '',
  maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
} = {}) {
  const ua = String(userAgent || '');
  const plat = String(platform || '');
  if (/iphone|ipod|ipad/i.test(ua)) return true;
  // iPadOS Safari meldet sich standardmäßig als „Macintosh“ / „MacIntel“ mit Multi-Touch!
  if ((/macintosh/i.test(ua) || plat === 'MacIntel') && (Number(maxTouchPoints) || 0) > 1) {
    return true;
  }
  return false;
}

export function isFullscreenSupported(
  doc = typeof document !== 'undefined' ? document : null,
  env = undefined,
) {
  if (!doc || !doc.documentElement) return false;
  // iPadOS-/iOS-Safari blockiert Eingaben im Web-Fullscreen („Typing is not allowed in full screen“):
  // dort nutzen wir stattdessen sauberes 100dvh + viewport-fit=cover + Home-Screen-PWA!
  if (isIOSorIPadOS(env)) return false;
  const root = doc.documentElement;
  const hasRequest =
    typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function';
  if (!hasRequest) return false;
  if (doc.fullscreenEnabled === false || doc.webkitFullscreenEnabled === false) {
    return false;
  }
  return true;
}

export function isDocumentFullscreen(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return false;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function requestMobileFullscreen({
  doc = typeof document !== 'undefined' ? document : null,
  lockLandscape = false,
} = {}) {
  if (!isFullscreenSupported(doc)) return false;
  if (isDocumentFullscreen(doc)) return true;
  const root = doc.documentElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      try {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        await root.requestFullscreen();
      }
    } else if (typeof root.webkitRequestFullscreen === 'function') {
      root.webkitRequestFullscreen();
    }
    if (
      lockLandscape &&
      typeof screen !== 'undefined' &&
      screen?.orientation &&
      typeof screen.orientation.lock === 'function'
    ) {
      screen.orientation.lock('landscape').catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function exitMobileFullscreen(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || !isDocumentFullscreen(doc)) return false;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      doc.webkitExitFullscreen();
    }
    return true;
  } catch {
    return false;
  }
}

export async function toggleMobileFullscreen({
  doc = typeof document !== 'undefined' ? document : null,
  lockLandscape = false,
} = {}) {
  if (isDocumentFullscreen(doc)) {
    return exitMobileFullscreen(doc);
  }
  return requestMobileFullscreen({ doc, lockLandscape });
}
