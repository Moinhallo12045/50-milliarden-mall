import { describe, expect, it } from 'vitest';
import {
  PAUSE_ESC_DEBOUNCE_MS,
  RESUME_UNLOCK_GRACE_MS,
  isTextEditingElement,
  resolveMenuKeyAction,
  resolvePointerUnlockAction,
  shouldAllowPointerLock,
  shouldPauseOnPointerUnlock,
  shouldShowVirtualCursor,
} from '../src/menuController.js';

describe('menuController – deterministische Menü-Navigation & Keybindings', () => {
  it('verhindert, dass Slider, Checkboxen oder Buttons das Esc-Schließen blockieren', () => {
    expect(isTextEditingElement({ tagName: 'INPUT', type: 'range' })).toBe(false);
    expect(isTextEditingElement({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(isTextEditingElement({ tagName: 'BUTTON' })).toBe(false);
    expect(isTextEditingElement({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(isTextEditingElement({ tagName: 'TEXTAREA' })).toBe(true);
  });

  it('schließt mit Esc immer genau das aktive Menü und springt niemals ungewollt in Pause', () => {
    // Terminal / Skilltree schließen -> direkt ins Spiel (nicht Pause)
    expect(
      resolveMenuKeyAction({ code: 'Escape', phase: 'upgrades', nowMs: 1000 }),
    ).toMatchObject({ type: 'closeUpgrades', fromKeyboard: true, preventDefault: true });

    // Slotmachine schließen -> direkt ins Spiel
    expect(
      resolveMenuKeyAction({ code: 'Escape', phase: 'slotmachine', nowMs: 1000 }),
    ).toMatchObject({ type: 'closeSlotmachine', fromKeyboard: true, preventDefault: true });

    // Hauptmenü -> Skilltree -> Esc -> zurück ins Hauptmenü
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'prestige',
        skilltreeContext: 'title',
        nowMs: 1000,
      }),
    ).toMatchObject({ type: 'returnToMainMenu', preventDefault: true });

    // Untermenü (Einstellungen) schließen trotz fokussiertem Slider -> nur Untermenü schließen
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'paused',
        openSubModal: 'settings',
        isTextInputFocused: false,
        nowMs: 1000,
      }),
    ).toMatchObject({ type: 'closeSubModal', modal: 'settings', preventDefault: true });

    // Auch bei fokussiertem Feedback-Textfeld schließt Esc das Feedback-Modal sauber
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'title',
        openSubModal: 'feedback',
        isTextInputFocused: true,
        nowMs: 1000,
      }),
    ).toMatchObject({ type: 'closeSubModal', modal: 'feedback', preventDefault: true });
  });

  it('schließt Pause mit Esc ohne sofortiges Wiederöffnen & ignoriert Doppel-Events', () => {
    // Doppel-Escape 20 ms nach PointerLock-Unlock -> Pause bleibt stabil offen (kein Flackern!)
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'paused',
        nowMs: 1020,
        lastPauseOpenedAt: 1000,
      }),
    ).toMatchObject({ type: 'noop', preventDefault: true });

    // Reguläres Esc in der Pause nach Debounce -> Pause schließen & weiterspielen!
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'paused',
        nowMs: 1000 + PAUSE_ESC_DEBOUNCE_MS + 10,
        lastPauseOpenedAt: 1000,
      }),
    ).toMatchObject({ type: 'resumePlaying', fromKeyboard: true, preventDefault: true });

    // Nach dem Schließen eines Menüs blockiert die Grace-Zeit versehentliches Wieder-Pausieren
    expect(
      shouldPauseOnPointerUnlock({
        phase: 'playing',
        wasPointerLocked: true,
        wasProgrammatic: false,
        nowMs: 1100,
        ignoreUnlockPauseUntil: 1000 + RESUME_UNLOCK_GRACE_MS,
      }),
    ).toBe(false);

    // Nach Ablauf der Grace-Zeit pausiert ein echter Nutzer-Unlock wieder regulär
    expect(
      shouldPauseOnPointerUnlock({
        phase: 'playing',
        wasPointerLocked: true,
        wasProgrammatic: false,
        nowMs: 1000 + RESUME_UNLOCK_GRACE_MS + 50,
        ignoreUnlockPauseUntil: 1000 + RESUME_UNLOCK_GRACE_MS,
      }),
    ).toBe(true);
  });

  it('behandelt [U], [F] am Terminal, [E] und andere Tasten korrekt und überspringt Zugriffs-Sequenz', () => {
    expect(
      resolveMenuKeyAction({ code: 'KeyF', phase: 'playing', activeZoneType: 'terminal' }).type,
    ).toBe('openUpgrades');
    // [F] schließt den Skilltree nicht mehr (Verlassen über [Esc] / [U])
    expect(resolveMenuKeyAction({ code: 'KeyF', phase: 'upgrades' }).type).toBe('noop');
    // [Tab] ist komplett frei
    expect(resolveMenuKeyAction({ code: 'Tab', phase: 'playing' }).type).toBe('gameKey');
    expect(resolveMenuKeyAction({ code: 'Tab', phase: 'upgrades' }).type).toBe('noop');
    // [E] stellt Korb/Wagen/Hubwagen ab oder nimmt ihn wieder auf
    expect(resolveMenuKeyAction({ code: 'KeyE', phase: 'playing' }).type).toBe('toggleCarrierPark');

    expect(
      resolveMenuKeyAction({ code: 'KeyF', phase: 'playing', activeZoneType: 'slotmachine' }).type,
    ).toBe('openSlotmachine');
    expect(resolveMenuKeyAction({ code: 'KeyF', phase: 'slotmachine' }).type).toBe(
      'closeSlotmachine',
    );

    expect(
      resolveMenuKeyAction({ code: 'KeyF', phase: 'playing', activeZoneType: 'secretDeal' }).type,
    ).toBe('openSecretDeal');
    expect(resolveMenuKeyAction({ code: 'KeyF', phase: 'secretDeal' }).type).toBe('closeSecretDeal');
    expect(resolveMenuKeyAction({ code: 'Escape', phase: 'secretDeal' }).type).toBe(
      'closeSecretDeal',
    );

    // Trophäen- & Sammel-Buch per [C] öffnen & schließen (und per [Esc] schließen)
    expect(resolveMenuKeyAction({ code: 'KeyC', phase: 'playing' }).type).toBe('openCollection');
    expect(resolveMenuKeyAction({ code: 'KeyC', phase: 'title' }).type).toBe('openCollection');
    expect(
      resolveMenuKeyAction({ code: 'KeyC', phase: 'playing', openSubModal: 'collection' }),
    ).toMatchObject({ type: 'closeSubModal', modal: 'collection', preventDefault: true });
    expect(
      resolveMenuKeyAction({ code: 'Escape', phase: 'playing', openSubModal: 'collection' }),
    ).toMatchObject({ type: 'closeSubModal', modal: 'collection', preventDefault: true });

    expect(resolveMenuKeyAction({ code: 'Tab', phase: 'upgrades' }).type).toBe('noop');
    expect(resolveMenuKeyAction({ code: 'KeyU', phase: 'upgrades' }).type).toBe('closeUpgrades');
    expect(
      resolveMenuKeyAction({ code: 'KeyU', phase: 'prestige', skilltreeContext: 'title' }).type,
    ).toBe('returnToMainMenu');

    expect(resolveMenuKeyAction({ code: 'Space', phase: 'busted' }).type).toBe('skipBusted');
    expect(resolveMenuKeyAction({ code: 'Escape', phase: 'busted' }).type).toBe('skipBusted');
  });

  it('lässt bei offenem Untermenü keine Spiel-Hotkeys (U / F / Q / WASD) durch und löst kein [1]–[5]-QuickBuy mehr aus', () => {
    for (const code of ['KeyW', 'KeyF', 'KeyU', 'Tab', 'KeyQ', 'Digit1', 'KeyM']) {
      expect(
        resolveMenuKeyAction({ code, phase: 'paused', openSubModal: 'settings' }).type,
      ).toBe('noop');
    }
    for (const code of ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']) {
      expect(resolveMenuKeyAction({ code, phase: 'upgrades' }).type).toBe('noop');
      expect(resolveMenuKeyAction({ code, phase: 'prestige' }).type).toBe('noop');
      expect(resolveMenuKeyAction({ code, phase: 'playing' }).type).toBe('gameKey');
    }
  });

  it('schließt Erst-Event- und Akten-Modals sauber per Esc, Space oder Enter und blockiert Spiel-Hotkeys', () => {
    for (const modal of ['event', 'relicDoc']) {
      for (const code of ['Escape', 'Space', 'Enter']) {
        expect(
          resolveMenuKeyAction({ code, phase: 'playing', openSubModal: modal }),
        ).toMatchObject({ type: 'closeSubModal', modal, preventDefault: true });
      }
      for (const code of ['KeyW', 'KeyF', 'KeyU', 'KeyC', 'KeyQ', 'Tab']) {
        expect(
          resolveMenuKeyAction({ code, phase: 'playing', openSubModal: modal }).type,
        ).toBe('noop');
      }
    }

    // Crew-Aufgaben-Panel schließt sauber per Esc und blockiert Spiel-Hotkeys
    expect(
      resolveMenuKeyAction({ code: 'Escape', phase: 'paused', openSubModal: 'crewRoles' }),
    ).toMatchObject({ type: 'closeSubModal', modal: 'crewRoles', preventDefault: true });
    expect(
      resolveMenuKeyAction({ code: 'KeyU', phase: 'paused', openSubModal: 'crewRoles' }).type,
    ).toBe('noop');

    // Automatisierungs-Erklärungen im Skilltree/Terminal (openSubModal: 'event') schließen nur das Modal, nicht den Skilltree
    for (const phase of ['upgrades', 'prestige']) {
      for (const code of ['Escape', 'Space', 'Enter']) {
        expect(
          resolveMenuKeyAction({ code, phase, openSubModal: 'event' }),
        ).toMatchObject({ type: 'closeSubModal', modal: 'event', preventDefault: true });
      }
      for (const code of ['KeyU', 'Tab', 'KeyF']) {
        expect(
          resolveMenuKeyAction({ code, phase, openSubModal: 'event' }).type,
        ).toBe('noop');
      }
      expect(shouldShowVirtualCursor({ phase, openSubModal: 'event', isPointerLocked: true })).toBe(true);
    }
  });

  it('erlaubt PointerLock in Spiel und In-Game-Menüs, gibt ihn in Haupt- & Pause-Menü frei und steuert den virtuellen In-Game-Cursor', () => {
    for (const phase of ['intro', 'playing', 'upgrades', 'slotmachine', 'secretDeal', 'busted', 'prestige', 'victory', 'secretEnding']) {
      expect(shouldAllowPointerLock({ phase })).toBe(true);
    }
    expect(shouldAllowPointerLock({ phase: 'title' })).toBe(false);
    expect(shouldAllowPointerLock({ phase: 'paused' })).toBe(false);
    expect(shouldAllowPointerLock({ phase: 'playing', openSubModal: 'firstRunIntro' })).toBe(false);
    expect(shouldAllowPointerLock({ phase: 'upgrades', openSubModal: 'skilltreeTour' })).toBe(false);
    expect(shouldAllowPointerLock({ phase: 'playing', useTouchControls: true })).toBe(false);
    expect(shouldAllowPointerLock({ phase: 'title', needsLandscape: true })).toBe(false);

    // Virtueller Cursor: nur sichtbar bei aktivem PointerLock außerhalb von Haupt-, Pause-Menü, Cutscenes & freiem 3D-Look
    expect(shouldShowVirtualCursor({ phase: 'playing', isPointerLocked: true })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'intro', isPointerLocked: true })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'busted', isPointerLocked: true })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'paused', isPointerLocked: true })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'title', isPointerLocked: false })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'title', isPointerLocked: true })).toBe(false);
    expect(shouldShowVirtualCursor({ phase: 'upgrades', isPointerLocked: true })).toBe(true);
    expect(shouldShowVirtualCursor({ phase: 'prestige', isPointerLocked: true })).toBe(true);
    expect(shouldShowVirtualCursor({ phase: 'playing', openSubModal: 'collection', isPointerLocked: true })).toBe(true);
    expect(shouldShowVirtualCursor({ phase: 'upgrades', isPointerLocked: true, useTouchControls: true })).toBe(false);

    // shouldPauseOnPointerUnlock pausiert nicht, solange ein Sub-Modal offen ist
    expect(
      shouldPauseOnPointerUnlock({
        phase: 'playing',
        openSubModal: 'collection',
        wasPointerLocked: true,
        wasProgrammatic: false,
        nowMs: 2000,
        ignoreUnlockPauseUntil: 0,
      }),
    ).toBe(false);
  });

  it('löst unerwartete PointerLock-Unlocks sauber je nach Menü-Ebene auf und schützt vor Doppel-Escape', () => {
    expect(
      resolvePointerUnlockAction({
        phase: 'playing',
        wasPointerLocked: true,
        wasProgrammatic: false,
        nowMs: 2000,
      }),
    ).toEqual({ type: 'openPause' });

    expect(
      resolvePointerUnlockAction({
        phase: 'playing',
        openSubModal: 'relicDoc',
        wasPointerLocked: true,
        wasProgrammatic: false,
      }),
    ).toEqual({ type: 'closeSubModal', modal: 'relicDoc' });

    expect(
      resolvePointerUnlockAction({
        phase: 'upgrades',
        wasPointerLocked: true,
        wasProgrammatic: false,
      }),
    ).toEqual({ type: 'closeUpgrades' });

    expect(
      resolvePointerUnlockAction({
        phase: 'slotmachine',
        wasPointerLocked: true,
        wasProgrammatic: false,
      }),
    ).toEqual({ type: 'closeSlotmachine' });

    expect(
      resolvePointerUnlockAction({
        phase: 'secretDeal',
        wasPointerLocked: true,
        wasProgrammatic: false,
      }),
    ).toEqual({ type: 'closeSecretDeal' });

    expect(
      resolvePointerUnlockAction({
        phase: 'prestige',
        skilltreeContext: 'title',
        wasPointerLocked: true,
        wasProgrammatic: false,
      }),
    ).toEqual({ type: 'returnToMainMenu' });

    // Fokusverlust / Tab-Wechsel / programmatischer Unlock schließen kein Menü
    expect(
      resolvePointerUnlockAction({
        phase: 'upgrades',
        wasPointerLocked: true,
        wasProgrammatic: false,
        hasFocus: false,
      }),
    ).toEqual({ type: 'noop' });
    expect(
      resolvePointerUnlockAction({
        phase: 'upgrades',
        wasPointerLocked: true,
        wasProgrammatic: false,
        isHidden: true,
      }),
    ).toEqual({ type: 'noop' });
    expect(
      resolvePointerUnlockAction({
        phase: 'playing',
        wasPointerLocked: true,
        wasProgrammatic: true,
      }),
    ).toEqual({ type: 'noop' });

    // Doppel-Escape kurz nach Unlock-Close wird unterdrückt
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'playing',
        nowMs: 1080,
        lastUnlockCloseAt: 1000,
      }),
    ).toMatchObject({ type: 'noop', preventDefault: true });
    expect(
      resolveMenuKeyAction({
        code: 'Escape',
        phase: 'playing',
        nowMs: 1000 + PAUSE_ESC_DEBOUNCE_MS + 10,
        lastUnlockCloseAt: 1000,
      }),
    ).toMatchObject({ type: 'openPause', preventDefault: true });
  });

  it('steuert Erststart-Briefing und Skilltree-Führung sauber über Space, Enter und Esc ohne Aussperrung', () => {
    for (const modal of ['firstRunIntro', 'skilltreeTour']) {
      expect(
        resolveMenuKeyAction({
          code: 'Space',
          phase: modal === 'firstRunIntro' ? 'playing' : 'prestige',
          openSubModal: modal,
        }),
      ).toMatchObject({ type: 'advanceSubModal', modal, preventDefault: true });

      expect(
        resolveMenuKeyAction({
          code: 'Enter',
          phase: modal === 'firstRunIntro' ? 'playing' : 'upgrades',
          openSubModal: modal,
        }),
      ).toMatchObject({ type: 'advanceSubModal', modal, preventDefault: true });

      expect(
        resolveMenuKeyAction({
          code: 'Escape',
          phase: modal === 'firstRunIntro' ? 'playing' : 'prestige',
          openSubModal: modal,
        }),
      ).toMatchObject({ type: 'closeSubModal', modal, preventDefault: true });

      // Während beider Führungen werden keine Bewegungstasten durchgereicht
      expect(
        resolveMenuKeyAction({
          code: 'KeyW',
          phase: 'playing',
          openSubModal: modal,
        }).type,
      ).toBe('noop');
    }

    // Im Erststart-Briefing bleiben U/Tab blockiert
    expect(
      resolveMenuKeyAction({
        code: 'KeyU',
        phase: 'upgrades',
        openSubModal: 'firstRunIntro',
      }).type,
    ).toBe('noop');
    expect(
      resolveMenuKeyAction({
        code: 'Tab',
        phase: 'upgrades',
        openSubModal: 'firstRunIntro',
      }),
    ).toMatchObject({ type: 'noop', preventDefault: false });

    // Die Skilltree-Führung sperrt das Verlassen per [U] niemals aus ([Tab] und [F] bleiben frei/blockiert)
    expect(
      resolveMenuKeyAction({
        code: 'KeyU',
        phase: 'upgrades',
        openSubModal: 'skilltreeTour',
      }),
    ).toMatchObject({ type: 'closeUpgrades', fromKeyboard: true });
    expect(
      resolveMenuKeyAction({
        code: 'Tab',
        phase: 'upgrades',
        openSubModal: 'skilltreeTour',
      }),
    ).toMatchObject({ type: 'noop', preventDefault: false });
    expect(
      resolveMenuKeyAction({
        code: 'KeyF',
        phase: 'upgrades',
        openSubModal: 'skilltreeTour',
      }),
    ).toMatchObject({ type: 'noop' });
    expect(
      resolveMenuKeyAction({
        code: 'KeyU',
        phase: 'prestige',
        skilltreeContext: 'title',
        openSubModal: 'skilltreeTour',
      }),
    ).toMatchObject({ type: 'returnToMainMenu' });
  });
});
