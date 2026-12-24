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

function createFakeElement(tagName, { type = '', min = '', max = '', step = '', rect = null, matchesSelector = false } = {}) {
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
    closest: (sel) => (matchesSelector && sel.includes('button') ? el : null),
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
      const list = winListeners.get(ev) ?? [];
      for (const fn of list) fn(targetObj);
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
});
