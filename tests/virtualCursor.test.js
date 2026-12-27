import { describe, expect, it, vi } from 'vitest';
import {
  clampCursorPosition,
  computeRangeSliderValue,
  createVirtualCursor,
} from '../src/virtualCursor.js';

function createClassList() {
  const set = new Set();
  return {
    add: (...cls) => cls.forEach((c) => set.add(c)),
    remove: (...cls) => cls.forEach((c) => set.delete(c)),
    toggle: (c, force) => {
      if (force === undefined) {
        if (set.has(c)) {
          set.delete(c);
          return false;
        }
        set.add(c);
        return true;
      }
      if (force) set.add(c);
      else set.delete(c);
      return Boolean(force);
    },
    contains: (c) => set.has(c),
  };
}

function createFakeElement(
  tagName,
  {
    type = '',
    min = '',
    max = '',
    step = '',
    rect = null,
    matchesSelector = false,
    closestMap = null,
    overflowY = '',
    isConnected = true,
  } = {},
) {
  const listeners = new Map();
  const classList = createClassList();
  const attrs = new Map();
  const el = {
    tagName,
    type,
    min,
    max,
    step,
    value: '0',
    disabled: false,
    isConnected,
    overflowY,
    scrollTop: 0,
    scrollHeight: 0,
    clientHeight: 0,
    parentElement: null,
    style: {},
    classList,
    _className: '',
    get className() {
      return this._className;
    },
    set className(val) {
      this._className = String(val);
      for (const part of String(val).split(/\s+/).filter(Boolean)) {
        classList.add(part);
      }
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    append: () => {},
    appendChild: () => {},
    remove: () => {},
    focus: vi.fn(),
    blur: vi.fn(),
    click: vi.fn(),
    getBoundingClientRect: () => rect ?? { left: 0, top: 0, width: 200, height: 20 },
    closest: (sel) => {
      if (closestMap) {
        for (const [key, val] of Object.entries(closestMap)) {
          if (sel.includes(key)) return val;
        }
      }
      return matchesSelector && sel.includes('button') ? el : null;
    },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener: (ev, fn) => {
      if (!listeners.has(ev)) return;
      listeners.set(ev, listeners.get(ev).filter((f) => f !== fn));
    },
    dispatchEvent: (ev) => {
      const list = listeners.get(ev.type) ?? [];
      for (const fn of list) fn(ev);
      return !ev.defaultPrevented;
    },
  };
  return el;
}

function createFakeEnv() {
  const winListeners = new Map();
  let hoveredEl = null;
  const body = createFakeElement('BODY');
  const win = {
    innerWidth: 1280,
    innerHeight: 720,
    performance: { now: () => nowMs },
    Event: class FakeEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.bubbles = Boolean(init.bubbles);
        this.cancelable = Boolean(init.cancelable);
        this.defaultPrevented = false;
      }
      preventDefault() {
        this.defaultPrevented = true;
      }
      stopImmediatePropagation() {
        this.stopped = true;
      }
    },
    MouseEvent: class FakeMouseEvent {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
        this.defaultPrevented = false;
      }
      preventDefault() {
        this.defaultPrevented = true;
      }
      stopImmediatePropagation() {
        this.stopped = true;
      }
    },
    getComputedStyle: (target) => ({ overflowY: target?.overflowY || '' }),
    WheelEvent: class FakeWheelEvent {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
        this.defaultPrevented = false;
      }
      preventDefault() {
        this.defaultPrevented = true;
      }
      stopImmediatePropagation() {
        this.stopped = true;
      }
    },
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    removeEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) return;
      winListeners.set(ev, winListeners.get(ev).filter((f) => f !== fn));
    },
    emit(ev, targetObj) {
      const eventObj = targetObj && targetObj.type === undefined ? { type: ev, ...targetObj } : targetObj;
      const list = winListeners.get(ev) ?? [];
      for (const fn of list) fn(eventObj);
    },
  };
  let nowMs = 1000;
  const doc = {
    body,
    activeElement: null,
    createElement: (tag) => createFakeElement(tag),
    createElementNS: (_ns, tag) => createFakeElement(tag),
    elementFromPoint: () => hoveredEl,
  };
  return {
    win,
    doc,
    setHovered: (el) => {
      hoveredEl = el;
    },
    advanceTime: (ms) => {
      nowMs += ms;
    },
  };
}

describe('virtualCursor – In-Game-Cursor & Event-Bridge', () => {
  it('klemmt Koordinaten in den Viewport und berechnet Range-Slider-Werte exakt', () => {
    expect(clampCursorPosition(-20, 999, 1280, 720)).toEqual({ x: 0, y: 719 });
    expect(clampCursorPosition(500, 300, 1280, 720)).toEqual({ x: 500, y: 300 });
    expect(
      computeRangeSliderValue({
        clientX: 150,
        rect: { left: 100, width: 200 },
        min: 0,
        max: 1,
        step: 0.05,
      }),
    ).toBeCloseTo(0.25, 5);
  });

  it('zentriert beim Aktivieren, bewegt 1:1, spiegelt .vc-hover und klickt/doppelklickt korrekt', () => {
    const env = createFakeEnv();
    const btn = createFakeElement('BUTTON', { matchesSelector: true });
    const dblSpy = vi.fn();
    btn.addEventListener('dblclick', dblSpy);
    env.setHovered(btn);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    expect(vc.isActive()).toBe(true);
    expect(vc.getPosition()).toEqual({ x: 640, y: 360 });
    expect(env.doc.body.classList.contains('virtual-cursor-active')).toBe(true);
    expect(btn.classList.contains('vc-hover')).toBe(true);

    // 1:1 Pixelbewegung
    env.win.emit('mousemove', {
      isTrusted: true,
      movementX: 25,
      movementY: -10,
      buttons: 0,
      stopImmediatePropagation: vi.fn(),
    });
    expect(vc.getPosition()).toEqual({ x: 665, y: 350 });

    // Zwei schnelle Linksklicks -> 2× click + 1× dblclick
    for (let i = 0; i < 2; i++) {
      env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
      env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
      env.advanceTime(120);
    }
    expect(btn.click).toHaveBeenCalledTimes(2);
    expect(dblSpy).toHaveBeenCalledTimes(1);

    // Nicht-vertraute Events werden ignoriert (keine Endlosschleife!)
    const prevPos = vc.getPosition();
    env.win.emit('mousemove', { isTrusted: false, movementX: 50, movementY: 50, stopImmediatePropagation: vi.fn() });
    expect(vc.getPosition()).toEqual(prevPos);

    // Deaktivieren bereinigt .vc-hover
    vc.setActive(false);
    expect(btn.classList.contains('vc-hover')).toBe(false);
    expect(env.doc.body.classList.contains('virtual-cursor-active')).toBe(false);
    vc.destroy();
  });

  it('steuert Range-Slider per Drag und leitet Wheel-Events ans Element unter dem Cursor weiter', () => {
    const env = createFakeEnv();
    const slider = createFakeElement('INPUT', {
      type: 'range',
      min: '0',
      max: '100',
      step: '5',
      rect: { left: 540, top: 350, width: 200, height: 20 },
    });
    const inputSpy = vi.fn();
    const changeSpy = vi.fn();
    const wheelSpy = vi.fn((e) => e.preventDefault());
    slider.addEventListener('input', inputSpy);
    slider.addEventListener('change', changeSpy);
    slider.addEventListener('wheel', wheelSpy);
    env.setHovered(slider);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true }); // x = 640 -> exakt 50 % auf [540..740]

    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    expect(slider.value).toBe('50');
    expect(inputSpy).toHaveBeenCalledTimes(1);

    env.win.emit('mousemove', { isTrusted: true, movementX: 50, movementY: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    expect(slider.value).toBe('75');
    expect(inputSpy).toHaveBeenCalledTimes(2);

    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(changeSpy).toHaveBeenCalledTimes(1);

    const preventSpy = vi.fn();
    env.win.emit('wheel', { isTrusted: true, deltaX: 0, deltaY: -120, deltaMode: 0, preventDefault: preventSpy, stopImmediatePropagation: vi.fn() });
    expect(preventSpy).toHaveBeenCalledTimes(1);
    expect(wheelSpy).toHaveBeenCalledTimes(1);

    vc.destroy();
  });

  it('feuert mouseenter/mouseleave beim Hover-Wechsel und bei setActive(false)', () => {
    const env = createFakeEnv();
    const nodeA = createFakeElement('BUTTON', { matchesSelector: true });
    const nodeB = createFakeElement('BUTTON', { matchesSelector: true });
    const events = [];
    for (const [name, el] of [['A', nodeA], ['B', nodeB]]) {
      el.addEventListener('mouseenter', (e) => events.push(`${name}:enter:${e.bubbles}`));
      el.addEventListener('mouseleave', (e) => events.push(`${name}:leave:${e.bubbles}`));
    }

    env.setHovered(nodeA);
    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    expect(events).toEqual(['A:enter:false']);

    env.setHovered(nodeB);
    env.win.emit('mousemove', { isTrusted: true, movementX: 4, movementY: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(events).toEqual(['A:enter:false', 'A:leave:false', 'B:enter:false']);

    vc.setActive(false);
    expect(events).toEqual(['A:enter:false', 'A:leave:false', 'B:enter:false', 'B:leave:false']);
    vc.destroy();
  });

  it('klickt beim Abrutschen vom .skill-node auf den Hintergrund trotzdem den gedrückten Knoten', () => {
    const env = createFakeEnv();
    const node = createFakeElement('BUTTON', { matchesSelector: true });
    const bg = createFakeElement('DIV');
    env.setHovered(node);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });

    // Leichtes Abrutschen (6 px) auf den Hintergrund
    env.setHovered(bg);
    env.win.emit('mousemove', { isTrusted: true, movementX: 6, movementY: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });

    expect(node.click).toHaveBeenCalledTimes(1);
    expect(bg.click).not.toHaveBeenCalled();
    vc.destroy();
  });

  it('klickt denselben .skill-node auch bei leichtem Zucken (12 px) ohne Board-Drag', () => {
    const env = createFakeEnv();
    const node = createFakeElement('BUTTON', { matchesSelector: true });
    env.setHovered(node);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousemove', { isTrusted: true, movementX: 12, movementY: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });

    expect(node.click).toHaveBeenCalledTimes(1);
    vc.destroy();
  });

  it('sendet pointercancel bei setActive(false) und window.blur während gedrückter Maustaste', () => {
    const env = createFakeEnv();
    const node = createFakeElement('BUTTON', { matchesSelector: true });
    const cancelSpy = vi.fn();
    node.addEventListener('pointercancel', cancelSpy);
    env.setHovered(node);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    vc.setActive(false);
    expect(cancelSpy).toHaveBeenCalledTimes(1);

    vc.setActive(true, { center: true });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('blur', {});
    expect(cancelSpy).toHaveBeenCalledTimes(2);
    vc.destroy();
  });

  it('löst nach einem Range-Slider-Drag change aus, aber kein zusätzliches click()', () => {
    const env = createFakeEnv();
    const slider = createFakeElement('INPUT', {
      type: 'range',
      min: '0',
      max: '100',
      step: '1',
      rect: { left: 540, top: 350, width: 200, height: 20 },
    });
    const changeSpy = vi.fn();
    slider.addEventListener('change', changeSpy);
    env.setHovered(slider);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });

    expect(changeSpy).toHaveBeenCalledTimes(1);
    expect(slider.click).not.toHaveBeenCalled();
    vc.destroy();
  });

  it('feuert keinen dblclick auf abgehängtem Element und aktualisiert Hover auf das neu gerenderte Element', () => {
    const env = createFakeEnv();
    const oldNode = createFakeElement('BUTTON', { matchesSelector: true });
    const newNode = createFakeElement('BUTTON', { matchesSelector: true });
    const oldDblSpy = vi.fn();
    oldNode.addEventListener('dblclick', oldDblSpy);
    oldNode.click = vi.fn(() => {
      oldNode.isConnected = false;
      env.setHovered(newNode);
    });
    env.setHovered(oldNode);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    // Erster Klick ersetzt DOM
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(newNode.classList.contains('vc-hover')).toBe(true);

    // Zweiter schneller Klick auf das abgehängte alte Szenario darf kein dblclick mehr feuern
    env.advanceTime(80);
    oldNode.isConnected = true;
    env.setHovered(oldNode);
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(oldDblSpy).not.toHaveBeenCalled();
    expect(newNode.classList.contains('vc-hover')).toBe(true);
    vc.destroy();
  });

  it('überspringt overflowY: hidden beim Mausrad und scrollt den nächsten overflowY: auto-Container', () => {
    const env = createFakeEnv();
    const child = createFakeElement('DIV');
    const hiddenWrap = createFakeElement('DIV', { overflowY: 'hidden' });
    hiddenWrap.scrollHeight = 500;
    hiddenWrap.clientHeight = 200;
    const autoWrap = createFakeElement('DIV', { overflowY: 'auto' });
    autoWrap.scrollHeight = 600;
    autoWrap.clientHeight = 200;

    child.parentElement = hiddenWrap;
    hiddenWrap.parentElement = autoWrap;
    env.setHovered(child);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });
    env.win.emit('wheel', {
      isTrusted: true,
      deltaX: 0,
      deltaY: 120,
      deltaMode: 0,
      preventDefault: vi.fn(),
      stopImmediatePropagation: vi.fn(),
    });

    expect(hiddenWrap.scrollTop).toBe(0);
    expect(autoWrap.scrollTop).toBe(120);
    vc.destroy();
  });

  it('trennt Skilltree-Node/Nav-Klicks sauber vom Board-Drag, ignoriert Rechtsklick-Pressed und reicht Wheel-Modifier weiter', () => {
    const env = createFakeEnv();
    const board = createFakeElement('DIV');
    const navBar = createFakeElement('DIV');
    const skillNodeClosest = { '#skilltree-board': board };
    const skillNode = createFakeElement('BUTTON', {
      matchesSelector: true,
      closestMap: skillNodeClosest,
    });
    skillNodeClosest['.skill-node'] = skillNode;
    const navBtn = createFakeElement('BUTTON', {
      matchesSelector: true,
      closestMap: {
        '#skilltree-board': board,
        '.skilltree-nav-bar': navBar,
      },
    });

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });

    // 1. Auf einem .skill-node innerhalb #skilltree-board löst Zucken von 12 px (<= 16 px) keinen Board-Drag aus
    env.setHovered(skillNode);
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousemove', { isTrusted: true, movementX: 12, movementY: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(skillNode.click).toHaveBeenCalledTimes(1);

    // 2. Auf einem Button in .skilltree-nav-bar innerhalb #skilltree-board verhindert selbst leichtes Zucken (11 px) keinen Klick
    env.setHovered(navBtn);
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousemove', { isTrusted: true, movementX: 11, movementY: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(navBtn.click).toHaveBeenCalledTimes(1);

    // 3. Rechtsklick (button: 2) stört keinen gedrückten Linksklick
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousedown', { isTrusted: true, button: 2, buttons: 3, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 2, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(navBtn.click).toHaveBeenCalledTimes(2);

    // 4. Wheel reicht ctrlKey/shiftKey weiter (z. B. Pinch-to-Zoom im Skilltree)
    let capturedWheel = null;
    navBtn.addEventListener('wheel', (e) => {
      capturedWheel = e;
      e.preventDefault();
    });
    env.win.emit('wheel', {
      isTrusted: true,
      deltaX: 0,
      deltaY: -60,
      deltaMode: 0,
      ctrlKey: true,
      shiftKey: true,
      altKey: false,
      metaKey: false,
      preventDefault: vi.fn(),
      stopImmediatePropagation: vi.fn(),
    });
    expect(capturedWheel?.ctrlKey).toBe(true);
    expect(capturedWheel?.shiftKey).toBe(true);
    vc.destroy();
  });

  it('verarbeitet pointerdown/pointerup-only, dedupliziert Dual-Events, erholt sich bei buttons: 0 und setzt State bei setActive(true) zurück', () => {
    const env = createFakeEnv();
    const btn = createFakeElement('BUTTON', { matchesSelector: true });
    env.setHovered(btn);

    const vc = createVirtualCursor({ doc: env.doc, win: env.win });
    vc.setActive(true, { center: true });

    // 1. Reines pointerdown/pointerup-Paar löst sauber click aus
    env.win.emit('pointerdown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('pointerup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(btn.click).toHaveBeenCalledTimes(1);

    // 2. Dual-Event (pointerdown + mousedown / pointerup + mouseup) im selben Moment feuert nur 1× click
    env.win.emit('pointerdown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('pointerup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(btn.click).toHaveBeenCalledTimes(2);

    // 3. Auto-Recovery: hängendes pressed wird bei mousemove mit buttons: 0 zurückgesetzt
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mousemove', { isTrusted: true, movementX: 2, movementY: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(btn.click).toHaveBeenCalledTimes(2);

    // 4. Sauberer Reset bei setActive(true): verworfener Alt-Press verhindert keinen neuen Klick
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    vc.setActive(true, { center: false });
    env.win.emit('mousedown', { isTrusted: true, button: 0, buttons: 1, stopImmediatePropagation: vi.fn() });
    env.win.emit('mouseup', { isTrusted: true, button: 0, buttons: 0, stopImmediatePropagation: vi.fn() });
    expect(btn.click).toHaveBeenCalledTimes(3);

    vc.destroy();
  });
});
