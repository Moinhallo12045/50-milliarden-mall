/**
 * Deterministische Entscheidungslogik für Menü-Navigation, Tastenkürzel (Esc / F / Tab / U)
 * und Schutz gegen `Escape` ↔ `PointerLock`-Race-Conditions.
 */

export const PAUSE_ESC_DEBOUNCE_MS = 260;
export const RESUME_UNLOCK_GRACE_MS = 400;

/**
 * Prüft, ob das aktuell fokussierte Element echte Texteingaben entgegennimmt
 * (Textfelder / Textareas). Slider (`range`), Checkboxen und Buttons blockieren
 * keine Menü-Tasten wie `Escape`!
 */
export function isTextEditingElement(activeEl) {
  if (!activeEl || typeof activeEl.tagName !== 'string') return false;
  const tag = activeEl.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = String(activeEl.type || 'text').toLowerCase();
    return !['range', 'checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return Boolean(activeEl.isContentEditable);
}

/**
 * Prüft, ob PointerLock in der aktuellen Phase / Gerätekonfiguration erlaubt ist.
 * Der Original-Cursor bleibt in allen In-Game-Menüs und im Spiel gecaptured – nur Haupt- und Pause-Menü geben ihn frei.
 */
export function shouldAllowPointerLock({
  phase,
  openSubModal = null,
  useTouchControls = false,
  needsLandscape = false,
}) {
  if (useTouchControls || needsLandscape) return false;
  if (phase === 'paused' || phase === 'title') return false;
  if (openSubModal === 'firstRunIntro' || openSubModal === 'skilltreeTour') return false;
  return true;
}

/**
 * Prüft, ob der gestylte In-Game-Cursor angezeigt werden soll.
 * Aktiv immer bei aktivem PointerLock außerhalb von Haupt-, Pause-Menü & Cutscenes, sofern wir nicht im freien 3D-Look sind.
 */
export function shouldShowVirtualCursor({
  phase,
  openSubModal = null,
  isPointerLocked = false,
  useTouchControls = false,
  needsLandscape = false,
}) {
  if (!isPointerLocked || useTouchControls || needsLandscape) return false;
  if (phase === 'paused' || phase === 'title' || phase === 'intro' || phase === 'busted') return false;
  if (phase === 'playing' && !openSubModal) return false;
  return true;
}

/**
 * Entscheidet, ob ein `pointerlockchange`-Unlock das Pause-Menü öffnen darf.
 */
export function shouldPauseOnPointerUnlock({
  phase,
  openSubModal = null,
  wasPointerLocked,
  wasProgrammatic,
  nowMs,
  ignoreUnlockPauseUntil,
}) {
  if (openSubModal) return false;
  if (phase !== 'playing') return false;
  if (!wasPointerLocked || wasProgrammatic) return false;
  if (nowMs < ignoreUnlockPauseUntil) return false;
  return true;
}

/**
 * Bestimmt die Reaktion auf einen unerwarteten (nicht-programmatischen) PointerLock-Unlock
 * (z. B. wenn der Browser `Escape` zum Freigeben des PointerLocks abfängt).
 */
export function resolvePointerUnlockAction({
  phase,
  openSubModal = null,
  skilltreeContext = 'police',
  wasPointerLocked = false,
  wasProgrammatic = false,
  hasFocus = true,
  isHidden = false,
  nowMs = 0,
  ignoreUnlockPauseUntil = 0,
}) {
  if (!wasPointerLocked || wasProgrammatic) {
    return { type: 'noop' };
  }
  if (phase === 'playing' && !openSubModal) {
    if (nowMs < ignoreUnlockPauseUntil) return { type: 'noop' };
    return { type: 'openPause' };
  }
  if (!hasFocus || isHidden) {
    return { type: 'noop' };
  }
  if (openSubModal && phase !== 'paused') {
    return { type: 'closeSubModal', modal: openSubModal };
  }
  if (phase === 'upgrades') {
    return { type: 'closeUpgrades' };
  }
  if (phase === 'slotmachine') {
    return { type: 'closeSlotmachine' };
  }
  if (phase === 'secretDeal') {
    return { type: 'closeSecretDeal' };
  }
  if (phase === 'prestige' && skilltreeContext === 'title') {
    return { type: 'returnToMainMenu' };
  }
  return { type: 'noop' };
}

/**
 * Bestimmt eindeutig die Aktion für einen `keydown`-Event in Menüs & im Spiel.
 * Garantiert:
 * - `Esc` schließt immer genau die oberste Menü-Ebene und öffnet niemals unbeabsichtigt Pause.
 * - Ein doppeltes `Esc` kurz nach PointerLock-Unlock (< 260 ms) flackert Pause nicht sofort wieder zu.
 * - `[F]`, `[Tab]` und `[U]` verhalten sich symmetrisch (öffnen & schließen dasselbe Menü).
 */
export function resolveMenuKeyAction({
  code,
  repeat = false,
  phase,
  skilltreeContext = 'police',
  activeZoneType = null,
  isPointerLocked = false,
  openSubModal = null, // 'relicDoc' | 'event' | 'crewRoles' | 'collection' | 'feedback' | 'credits' | 'settings' | 'howto' | null
  isTextInputFocused = false,
  nowMs = 0,
  lastPauseOpenedAt = 0,
  lastUnlockCloseAt = 0,
}) {
  // 1. Escape schließt oberste Ebene – auch wenn ein Slider, Button oder eine Checkbox fokussiert ist!
  if (code === 'Escape') {
    if (repeat) return { type: 'noop', preventDefault: true };

    if (lastUnlockCloseAt > 0 && nowMs - lastUnlockCloseAt < PAUSE_ESC_DEBOUNCE_MS) {
      return { type: 'noop', preventDefault: true };
    }

    if (openSubModal) {
      return { type: 'closeSubModal', modal: openSubModal, preventDefault: true };
    }
    if (phase === 'intro') {
      return { type: 'skipCutscene', preventDefault: true };
    }
    if (phase === 'busted') {
      return { type: 'skipBusted', preventDefault: true };
    }
    if (phase === 'upgrades') {
      return { type: 'closeUpgrades', fromKeyboard: true, preventDefault: true };
    }
    if (phase === 'slotmachine') {
      return { type: 'closeSlotmachine', fromKeyboard: true, preventDefault: true };
    }
    if (phase === 'secretDeal') {
      return { type: 'closeSecretDeal', fromKeyboard: true, preventDefault: true };
    }
    if (phase === 'paused') {
      // Schutz gegen Doppel-Event: Browser löst erst pointerlockchange (-> paused) und wenige ms später keydown(Escape) aus!
      if (nowMs - lastPauseOpenedAt < PAUSE_ESC_DEBOUNCE_MS) {
        return { type: 'noop', preventDefault: true };
      }
      return { type: 'resumePlaying', fromKeyboard: true, preventDefault: true };
    }
    if (phase === 'prestige' && skilltreeContext === 'title') {
      return { type: 'returnToMainMenu', preventDefault: true };
    }
    if (phase === 'playing') {
      // Wenn PointerLock aktiv ist, übernimmt pointerlockchange sauber das Pausieren.
      if (isPointerLocked) {
        return { type: 'noop', preventDefault: false };
      }
      return { type: 'openPause', preventDefault: true };
    }
    return { type: 'noop', preventDefault: false };
  }

  // Echte Text-Eingaben (Feedback-Text, Bot-Name) schlucken alle weiteren Spiel-Tasten
  if (isTextInputFocused) {
    return { type: 'ignore', preventDefault: false };
  }

  // [C]: Trophäen- & Sammel-Buch öffnen/schließen
  if (code === 'KeyC' && !repeat) {
    if (openSubModal === 'collection') {
      return { type: 'closeSubModal', modal: 'collection', preventDefault: true };
    }
    if (!openSubModal && (phase === 'playing' || phase === 'title' || phase === 'paused' || phase === 'upgrades' || phase === 'prestige')) {
      return { type: 'openCollection', preventDefault: true };
    }
  }

  // Bei mehrstufigen Einführungen (Erststart-Briefing & Skilltree-Führung) schalten Space & Enter weiter
  if (
    (openSubModal === 'firstRunIntro' || openSubModal === 'skilltreeTour') &&
    !repeat &&
    (code === 'Space' || code === 'Enter')
  ) {
    return { type: 'advanceSubModal', modal: openSubModal, preventDefault: true };
  }

  // Bei offenem Erst-Event- oder Akten-Modal schließen auch Space & Enter das Modal direkt
  if (
    (openSubModal === 'event' || openSubModal === 'relicDoc') &&
    !repeat &&
    (code === 'Space' || code === 'Enter')
  ) {
    return { type: 'closeSubModal', modal: openSubModal, preventDefault: true };
  }

  // Bei offenem Untermenü keine Spiel-Hotkeys durchreichen – Ausnahme: Skilltree-Führung sperrt niemals das Verlassen per [U]/[Tab]/[F]
  if (openSubModal) {
    if (openSubModal === 'skilltreeTour' && !repeat) {
      if (code === 'Tab' || code === 'KeyU') {
        if (phase === 'upgrades') {
          return { type: 'closeUpgrades', fromKeyboard: true, preventDefault: code === 'Tab' };
        }
        if (phase === 'prestige' && skilltreeContext === 'title') {
          return { type: 'returnToMainMenu', preventDefault: code === 'Tab' };
        }
      }
      if (code === 'KeyF' && phase === 'upgrades') {
        return { type: 'closeUpgrades', fromKeyboard: true, preventDefault: false };
      }
    }
    return { type: 'noop', preventDefault: code === 'Tab' };
  }

  // Intro & Zugriffs-Sequenz überspringen
  if (phase === 'intro') {
    if (!repeat && (code === 'Space' || code === 'Enter')) {
      return { type: 'skipCutscene', preventDefault: true };
    }
    return { type: 'noop', preventDefault: false };
  }

  if (phase === 'busted') {
    if (!repeat && (code === 'Space' || code === 'Enter')) {
      return { type: 'skipBusted', preventDefault: true };
    }
    return { type: 'noop', preventDefault: false };
  }

  // Tab / U: Skilltree symmetrisch öffnen & schließen
  if (code === 'Tab' || code === 'KeyU') {
    if (repeat) return { type: 'noop', preventDefault: code === 'Tab' };
    if (phase === 'playing') {
      return { type: 'openUpgrades', preventDefault: code === 'Tab' };
    }
    if (phase === 'upgrades') {
      return { type: 'closeUpgrades', fromKeyboard: true, preventDefault: code === 'Tab' };
    }
    if (phase === 'prestige' && skilltreeContext === 'title') {
      return { type: 'returnToMainMenu', preventDefault: code === 'Tab' };
    }
    return { type: 'noop', preventDefault: code === 'Tab' };
  }

  // [F]: Symmetrisches Öffnen & Schließen für Terminal, Slotmachine und Geheim-Vertrag
  if (code === 'KeyF' && !repeat) {
    if (phase === 'playing') {
      if (activeZoneType === 'terminal') {
        return { type: 'openUpgrades', preventDefault: false };
      }
      if (activeZoneType === 'slotmachine') {
        return { type: 'openSlotmachine', preventDefault: false };
      }
      if (activeZoneType === 'secretDeal') {
        return { type: 'openSecretDeal', preventDefault: false };
      }
    } else if (phase === 'upgrades') {
      return { type: 'closeUpgrades', fromKeyboard: true, preventDefault: false };
    } else if (phase === 'slotmachine') {
      return { type: 'closeSlotmachine', fromKeyboard: true, preventDefault: false };
    } else if (phase === 'secretDeal') {
      return { type: 'closeSecretDeal', fromKeyboard: true, preventDefault: false };
    }
  }

  // [Q] Turbo (nur im Spiel)
  if (code === 'KeyQ' && !repeat && phase === 'playing') {
    return { type: 'activateTurbo', preventDefault: false };
  }

  // [M] Stummschalten (überall außer in Textfeldern/Untermenüs)
  if (code === 'KeyM' && !repeat) {
    return { type: 'toggleMute', preventDefault: false };
  }

  // Alle anderen Tasten nur im Spiel an die Bewegungssteuerung weitergeben
  if (phase === 'playing') {
    return { type: 'gameKey', preventDefault: false };
  }

  return { type: 'noop', preventDefault: false };
}
