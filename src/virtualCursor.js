/**
 * Virtueller In-Game-Cursor (50-Milliarden-Mall-Stil) für aktives PointerLock in Menüs.
 * Hält den echten OS-Cursor außerhalb des Pause-Menüs gecaptured und leitet Klicks,
 * Doppelklicks, Dragging (z. B. Skilltree-Karte), Slider und Mausrad 1:1 weiter.
 */

export const VIRTUAL_POINTER_ID = 9001;
const MAX_MOVE_DELTA = 220;
const CLICK_DRAG_THRESHOLD_PX = 14;
const DBLCLICK_MAX_DELAY_MS = 320;
const DBLCLICK_MAX_DIST_PX = 8;

export const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'label',
  '[role="button"]',
  '[role="tab"]',
  '.skill-node',
  '.tree-pill',
  '.tree-zoom-btn',
  '.save-slot-card',
  '.title-tip-plaque',
  '.shop-stage-btn',
  '.crew-role-pill',
  '.slot-bet-btn',
].join(', ');

export function clampCursorPosition(x, y, width, height) {
  const maxX = Math.max(0, (Number(width) || 1) - 1);
  const maxY = Math.max(0, (Number(height) || 1) - 1);
  const cx = Number.isFinite(x) ? x : maxX / 2;
  const cy = Number.isFinite(y) ? y : maxY / 2;
  return {
    x: Math.min(maxX, Math.max(0, cx)),
    y: Math.min(maxY, Math.max(0, cy)),
  };
}

export function computeRangeSliderValue({ clientX, rect, min = 0, max = 100, step = 1 }) {
  const width = rect && Number.isFinite(rect.width) ? rect.width : 0;
  const left = rect && Number.isFinite(rect.left) ? rect.left : 0;
  const minVal = Number.isFinite(Number(min)) ? Number(min) : 0;
  const maxVal = Number.isFinite(Number(max)) ? Number(max) : 100;
  const rawStep = Number(step);
  const ratio = width > 0 ? Math.min(1, Math.max(0, (clientX - left) / width)) : 0;
  let next = minVal + ratio * (maxVal - minVal);
  if (Number.isFinite(rawStep) && rawStep > 0) {
    next = minVal + Math.round((next - minVal) / rawStep) * rawStep;
    const decimals = String(rawStep).includes('.') ? String(rawStep).split('.')[1].length : 0;
    next = Number(next.toFixed(Math.min(6, decimals)));
  }
  return Math.min(maxVal, Math.max(minVal, next));
}

function isTextInputElement(el) {
  if (!el || typeof el.tagName !== 'string') return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = String(el.type || 'text').toLowerCase();
    return !['range', 'checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return Boolean(el.isContentEditable);
}

function isRangeInput(el) {
  return Boolean(
    el &&
      typeof el.tagName === 'string' &&
      el.tagName.toUpperCase() === 'INPUT' &&
      String(el.type || '').toLowerCase() === 'range',
  );
}

function isDisabledElement(el) {
  if (!el) return false;
  if (el.disabled === true) return true;
  if (typeof el.getAttribute === 'function' && el.getAttribute('aria-disabled') === 'true') {
    return true;
  }
  return false;
}

function createPointerOrMouseEvent(win, type, init) {
  const PointerCtor = win?.PointerEvent;
  if (typeof PointerCtor === 'function') {
    return new PointerCtor(type, {
      bubbles: true,
      cancelable: true,
      pointerId: VIRTUAL_POINTER_ID,
      pointerType: 'mouse',
      isPrimary: true,
      ...init,
    });
  }
  const MouseCtor = win?.MouseEvent ?? globalThis.MouseEvent;
  return new MouseCtor(type, {
    bubbles: true,
    cancelable: true,
    ...init,
  });
}

function createMouseEvent(win, type, init) {
  const MouseCtor = win?.MouseEvent ?? globalThis.MouseEvent;
  return new MouseCtor(type, {
    bubbles: true,
    cancelable: true,
    ...init,
  });
}

function createWheelEvent(win, init) {
  const WheelCtor = win?.WheelEvent ?? globalThis.WheelEvent;
  return new WheelCtor('wheel', {
    bubbles: true,
    cancelable: true,
    ...init,
  });
}

function createBasicEvent(win, type) {
  const EventCtor = win?.Event ?? globalThis.Event;
  return new EventCtor(type, { bubbles: true });
}

function buildCursorElement(doc) {
  const root = doc.createElement('div');
  root.id = 'virtual-cursor';
  root.className = 'virtual-cursor hidden';
  root.setAttribute('aria-hidden', 'true');

  const svgNs = 'http://www.w3.org/2000/svg';
  const arrowSvg = doc.createElementNS(svgNs, 'svg');
  arrowSvg.setAttribute('class', 'vc-arrow');
  arrowSvg.setAttribute('viewBox', '0 0 28 28');
  arrowSvg.setAttribute('width', '28');
  arrowSvg.setAttribute('height', '28');

  const shadowPath = doc.createElementNS(svgNs, 'path');
  shadowPath.setAttribute('d', 'M5 4L23 13.5L14.5 16L11 24.5L5 4Z');
  shadowPath.setAttribute('fill', 'rgba(7, 18, 13, 0.55)');
  shadowPath.setAttribute('transform', 'translate(1.2, 1.8)');

  const bodyPath = doc.createElementNS(svgNs, 'path');
  bodyPath.setAttribute('d', 'M4 3L22 12.5L13.5 15L10 23.5L4 3Z');
  bodyPath.setAttribute('fill', '#14422f');
  bodyPath.setAttribute('stroke', '#e5b95c');
  bodyPath.setAttribute('stroke-width', '2.1');
  bodyPath.setAttribute('stroke-linejoin', 'round');

  const shinePath = doc.createElementNS(svgNs, 'path');
  shinePath.setAttribute('d', 'M6.8 6.8L16.5 12.1L12.1 13.4L6.8 6.8Z');
  shinePath.setAttribute('fill', 'rgba(248, 224, 152, 0.48)');

  arrowSvg.append(shadowPath, bodyPath, shinePath);

  const ibeamSvg = doc.createElementNS(svgNs, 'svg');
  ibeamSvg.setAttribute('class', 'vc-ibeam');
  ibeamSvg.setAttribute('viewBox', '0 0 20 26');
  ibeamSvg.setAttribute('width', '20');
  ibeamSvg.setAttribute('height', '26');

  const beamPath = doc.createElementNS(svgNs, 'path');
  beamPath.setAttribute('d', 'M6 4H14M10 4V22M6 22H14');
  beamPath.setAttribute('fill', 'none');
  beamPath.setAttribute('stroke', '#e5b95c');
  beamPath.setAttribute('stroke-width', '2.4');
  beamPath.setAttribute('stroke-linecap', 'round');

  const beamInner = doc.createElementNS(svgNs, 'path');
  beamInner.setAttribute('d', 'M6.5 4H13.5M10 4V22M6.5 22H13.5');
  beamInner.setAttribute('fill', 'none');
  beamInner.setAttribute('stroke', '#14422f');
  beamInner.setAttribute('stroke-width', '1.1');
  beamInner.setAttribute('stroke-linecap', 'round');

  ibeamSvg.append(beamPath, beamInner);
  root.append(arrowSvg, ibeamSvg);
  return root;
}

export function createVirtualCursor({
  doc = globalThis.document,
  win = globalThis.window,
  getViewportSize = null,
} = {}) {
  const getSize = () => {
    if (typeof getViewportSize === 'function') return getViewportSize();
    return {
      width: win?.innerWidth || 1280,
      height: win?.innerHeight || 720,
    };
  };

  const cursorEl = buildCursorElement(doc);
  doc.body?.appendChild?.(cursorEl);

  const initialSize = getSize();
  let x = Math.round(initialSize.width / 2);
  let y = Math.round(initialSize.height / 2);
  let active = false;
  let pressed = false;
  let wasBoardDrag = false;
  let downX = 0;
  let downY = 0;
  let downTarget = null;
  let activeRangeInput = null;
  let hoveredInteractive = null;
  let lastClickTime = 0;
  let lastClickX = 0;
  let lastClickY = 0;
  let lastTrustedDownAt = -Infinity;
  let lastTrustedDownButton = -1;
  let lastTrustedDownType = '';
  let lastTrustedUpAt = -Infinity;
  let lastTrustedUpButton = -1;
  let lastTrustedUpType = '';
  const DUAL_EVENT_DEDUP_MS = 35;

  function applyTransform() {
    cursorEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  function dispatchHoverTransition(prevEl, nextEl) {
    if (prevEl) {
      prevEl.classList?.remove('vc-hover');
      prevEl.dispatchEvent?.(
        createMouseEvent(win, 'mouseout', {
          bubbles: true,
          clientX: x,
          clientY: y,
          relatedTarget: nextEl ?? null,
        }),
      );
      prevEl.dispatchEvent?.(
        createMouseEvent(win, 'mouseleave', {
          bubbles: false,
          clientX: x,
          clientY: y,
          relatedTarget: nextEl ?? null,
        }),
      );
    }
    if (nextEl) {
      nextEl.classList?.add('vc-hover');
      nextEl.dispatchEvent?.(
        createMouseEvent(win, 'mouseover', {
          bubbles: true,
          clientX: x,
          clientY: y,
          relatedTarget: prevEl ?? null,
        }),
      );
      nextEl.dispatchEvent?.(
        createMouseEvent(win, 'mouseenter', {
          bubbles: false,
          clientX: x,
          clientY: y,
          relatedTarget: prevEl ?? null,
        }),
      );
    }
  }

  function clearHover() {
    if (hoveredInteractive) {
      const prevEl = hoveredInteractive;
      hoveredInteractive = null;
      dispatchHoverTransition(prevEl, null);
    }
    cursorEl.classList.remove('is-hovering', 'is-text');
  }

  function updateHoverState(target = null) {
    if (!active) {
      clearHover();
      return;
    }
    const el = target ?? doc.elementFromPoint?.(x, y) ?? null;
    const interactive = el?.closest?.(INTERACTIVE_SELECTOR) ?? null;
    const nextInteractive = interactive && !isDisabledElement(interactive) ? interactive : null;
    if (nextInteractive !== hoveredInteractive) {
      const prevEl = hoveredInteractive;
      hoveredInteractive = nextInteractive;
      dispatchHoverTransition(prevEl, nextInteractive);
    }
    cursorEl.classList.toggle('is-hovering', Boolean(hoveredInteractive));
    cursorEl.classList.toggle('is-text', Boolean(el && isTextInputElement(el)));
  }

  function cancelActivePointer() {
    if (!pressed && !activeRangeInput && !downTarget) return;
    const prevTarget = downTarget;
    pressed = false;
    wasBoardDrag = false;
    downTarget = null;
    cursorEl.classList.remove('is-pressed', 'is-dragging');
    if (activeRangeInput) {
      activeRangeInput.dispatchEvent(createBasicEvent(win, 'change'));
      activeRangeInput = null;
    }
    (prevTarget ?? win)?.dispatchEvent?.(
      createPointerOrMouseEvent(win, 'pointercancel', {
        clientX: x,
        clientY: y,
        button: 0,
        buttons: 0,
      }),
    );
  }

  function updateRangeFromCursor(rangeEl) {
    if (!rangeEl || typeof rangeEl.getBoundingClientRect !== 'function') return;
    const rect = rangeEl.getBoundingClientRect();
    const nextVal = computeRangeSliderValue({
      clientX: x,
      rect,
      min: rangeEl.min === '' ? 0 : rangeEl.min,
      max: rangeEl.max === '' ? 100 : rangeEl.max,
      step: rangeEl.step === '' ? 1 : rangeEl.step,
    });
    rangeEl.value = String(nextVal);
    rangeEl.dispatchEvent(createBasicEvent(win, 'input'));
  }

  function setPosition(nextX, nextY) {
    const size = getSize();
    const clamped = clampCursorPosition(nextX, nextY, size.width, size.height);
    x = clamped.x;
    y = clamped.y;
    applyTransform();
    if (active) updateHoverState();
  }

  function center() {
    const size = getSize();
    setPosition(size.width / 2, size.height / 2);
  }

  function setActive(nextActive, { center: shouldCenter = false } = {}) {
    const enabled = Boolean(nextActive);
    if (shouldCenter && enabled) {
      const size = getSize();
      x = Math.round(size.width / 2);
      y = Math.round(size.height / 2);
    }
    if (active === enabled) {
      if (enabled && shouldCenter) {
        applyTransform();
        updateHoverState();
      }
      return;
    }
    active = enabled;
    doc.body?.classList?.toggle('virtual-cursor-active', active);
    cursorEl.classList.toggle('hidden', !active);
    if (active) {
      cancelActivePointer();
      lastClickTime = 0;
      lastTrustedDownAt = -Infinity;
      lastTrustedDownButton = -1;
      lastTrustedDownType = '';
      lastTrustedUpAt = -Infinity;
      lastTrustedUpButton = -1;
      lastTrustedUpType = '';
      cursorEl.classList.remove('is-pressed', 'is-dragging');
      applyTransform();
      updateHoverState();
    } else {
      cancelActivePointer();
      cursorEl.classList.remove('is-pressed', 'is-dragging');
      clearHover();
    }
  }

  function blockTrustedWhileActive(e) {
    if (!active || !e.isTrusted) return;
    e.stopImmediatePropagation();
    if (e.type === 'click' || e.type === 'dblclick') {
      e.preventDefault();
    }
  }

  function handleMouseMove(e) {
    if (!active || !e.isTrusted) return;
    e.stopImmediatePropagation();
    const rawDx = Number.isFinite(e.movementX) ? e.movementX : 0;
    const rawDy = Number.isFinite(e.movementY) ? e.movementY : 0;
    const dx = Math.max(-MAX_MOVE_DELTA, Math.min(MAX_MOVE_DELTA, rawDx));
    const dy = Math.max(-MAX_MOVE_DELTA, Math.min(MAX_MOVE_DELTA, rawDy));
    if (dx !== 0 || dy !== 0) {
      const size = getSize();
      const clamped = clampCursorPosition(x + dx, y + dy, size.width, size.height);
      x = clamped.x;
      y = clamped.y;
      applyTransform();
    }

    if (pressed && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      cancelActivePointer();
    }

    const target = doc.elementFromPoint?.(x, y) ?? null;
    if (activeRangeInput) {
      updateRangeFromCursor(activeRangeInput);
    }

    const moveTarget = target ?? win;
    moveTarget?.dispatchEvent?.(
      createPointerOrMouseEvent(win, 'pointermove', {
        clientX: x,
        clientY: y,
        buttons: e.buttons ?? (pressed ? 1 : 0),
        movementX: dx,
        movementY: dy,
      }),
    );
    moveTarget?.dispatchEvent?.(
      createMouseEvent(win, 'mousemove', {
        clientX: x,
        clientY: y,
        buttons: e.buttons ?? (pressed ? 1 : 0),
        movementX: dx,
        movementY: dy,
      }),
    );

    const isBoardDragTarget =
      Boolean(downTarget?.closest?.('#skilltree-board')) &&
      !downTarget?.closest?.('.skilltree-nav-bar, .skilltree-zoom-controls');
    const boardDragThreshold = downTarget?.closest?.('.skill-node') ? 16 : 8;
    const isDraggingBoard =
      pressed &&
      isBoardDragTarget &&
      Math.hypot(x - downX, y - downY) > boardDragThreshold;
    if (isDraggingBoard) {
      wasBoardDrag = true;
    }
    cursorEl.classList.toggle('is-dragging', isDraggingBoard);
    updateHoverState(target);
  }

  function handleMouseDown(e) {
    if (!active || !e.isTrusted) return;
    e.stopImmediatePropagation();
    const button = e.button ?? 0;
    const now = win?.performance?.now ? win.performance.now() : Date.now();
    const evType = e.type || '';
    if (
      button === lastTrustedDownButton &&
      evType &&
      lastTrustedDownType &&
      evType !== lastTrustedDownType &&
      now - lastTrustedDownAt <= DUAL_EVENT_DEDUP_MS
    ) {
      return;
    }
    lastTrustedDownAt = now;
    lastTrustedDownButton = button;
    lastTrustedDownType = evType;
    lastTrustedUpAt = -Infinity;
    lastTrustedUpButton = -1;
    lastTrustedUpType = '';
    const isPrimary = button === 0;
    if (isPrimary) {
      pressed = true;
      wasBoardDrag = false;
      downX = x;
      downY = y;
      cursorEl.classList.add('is-pressed');
    }

    if (pressed && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      cancelActivePointer();
    }

    const target = doc.elementFromPoint?.(x, y) ?? null;
    if (isPrimary) {
      downTarget = target;
    }

    const prevFocused = doc.activeElement;
    if (isPrimary && prevFocused && prevFocused !== target && isTextInputElement(prevFocused)) {
      prevFocused.blur?.();
    }

    if (isPrimary && isRangeInput(target) && !isDisabledElement(target)) {
      activeRangeInput = target;
      updateRangeFromCursor(target);
    } else if (isPrimary && isTextInputElement(target) && !isDisabledElement(target)) {
      target.focus?.();
    }

    const dispatchTarget = target ?? win;
    dispatchTarget?.dispatchEvent?.(
      createPointerOrMouseEvent(win, 'pointerdown', {
        clientX: x,
        clientY: y,
        button,
        buttons: e.buttons ?? (isPrimary ? 1 : 0),
      }),
    );
    dispatchTarget?.dispatchEvent?.(
      createMouseEvent(win, 'mousedown', {
        clientX: x,
        clientY: y,
        button,
        buttons: e.buttons ?? (isPrimary ? 1 : 0),
      }),
    );
    updateHoverState(target);
  }

  function handleMouseUp(e) {
    if (!active || !e.isTrusted) return;
    e.stopImmediatePropagation();
    const button = e.button ?? 0;
    const nowUp = win?.performance?.now ? win.performance.now() : Date.now();
    const evTypeUp = e.type || '';
    if (
      button === lastTrustedUpButton &&
      evTypeUp &&
      lastTrustedUpType &&
      evTypeUp !== lastTrustedUpType &&
      nowUp - lastTrustedUpAt <= DUAL_EVENT_DEDUP_MS
    ) {
      return;
    }
    lastTrustedUpAt = nowUp;
    lastTrustedUpButton = button;
    lastTrustedUpType = evTypeUp;
    lastTrustedDownAt = -Infinity;
    lastTrustedDownButton = -1;
    lastTrustedDownType = '';
    const isPrimary = button === 0;
    const wasPressed = isPrimary ? pressed : false;
    const hadRangeDrag = isPrimary ? Boolean(activeRangeInput) : false;
    const boardWasDragged = isPrimary ? wasBoardDrag : false;
    if (isPrimary) {
      pressed = false;
      wasBoardDrag = false;
      cursorEl.classList.remove('is-pressed', 'is-dragging');
    }

    const upTarget = doc.elementFromPoint?.(x, y) ?? downTarget ?? null;
    if (isPrimary && activeRangeInput) {
      activeRangeInput.dispatchEvent(createBasicEvent(win, 'change'));
      activeRangeInput = null;
    }

    const dispatchTarget = upTarget ?? win;
    dispatchTarget?.dispatchEvent?.(
      createPointerOrMouseEvent(win, 'pointerup', {
        clientX: x,
        clientY: y,
        button,
        buttons: e.buttons ?? 0,
      }),
    );
    dispatchTarget?.dispatchEvent?.(
      createMouseEvent(win, 'mouseup', {
        clientX: x,
        clientY: y,
        button,
        buttons: e.buttons ?? 0,
      }),
    );

    const dragDist = Math.hypot(x - downX, y - downY);
    const upInteractive = upTarget?.closest?.(INTERACTIVE_SELECTOR) ?? null;
    const downInteractive = downTarget?.closest?.(INTERACTIVE_SELECTOR) ?? null;
    const sameInteractive = Boolean(downInteractive && downInteractive === upInteractive);

    if (
      wasPressed &&
      isPrimary &&
      !hadRangeDrag &&
      !boardWasDragged &&
      (dragDist <= CLICK_DRAG_THRESHOLD_PX || sameInteractive)
    ) {
      const clickEl =
        upInteractive ??
        (dragDist <= CLICK_DRAG_THRESHOLD_PX ? downInteractive : null) ??
        upTarget ??
        downTarget;
      if (clickEl && !isDisabledElement(clickEl)) {
        if (typeof clickEl.click === 'function') {
          clickEl.click();
        } else {
          clickEl.dispatchEvent?.(
            createMouseEvent(win, 'click', {
              clientX: x,
              clientY: y,
              button: 0,
            }),
          );
        }
      }
      const now = win?.performance?.now ? win.performance.now() : Date.now();
      if (
        now - lastClickTime <= DBLCLICK_MAX_DELAY_MS &&
        Math.hypot(x - lastClickX, y - lastClickY) <= DBLCLICK_MAX_DIST_PX
      ) {
        const dblTarget = upTarget ?? clickEl;
        if (dblTarget && dblTarget.isConnected !== false) {
          dblTarget.dispatchEvent?.(
            createMouseEvent(win, 'dblclick', {
              clientX: x,
              clientY: y,
              button: 0,
            }),
          );
        }
        lastClickTime = 0;
      } else {
        lastClickTime = now;
        lastClickX = x;
        lastClickY = y;
      }
    }

    if (isPrimary) {
      downTarget = null;
    }
    updateHoverState();
  }

  function handleWheel(e) {
    if (!active || !e.isTrusted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (pressed && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      cancelActivePointer();
    }

    const target = doc.elementFromPoint?.(x, y) ?? null;
    if (!target) return;
    const synth = createWheelEvent(win, {
      clientX: x,
      clientY: y,
      deltaX: e.deltaX ?? 0,
      deltaY: e.deltaY ?? 0,
      deltaMode: e.deltaMode ?? 0,
      ctrlKey: Boolean(e.ctrlKey),
      shiftKey: Boolean(e.shiftKey),
      altKey: Boolean(e.altKey),
      metaKey: Boolean(e.metaKey),
    });
    const notCancelled = target.dispatchEvent(synth);
    if (notCancelled && !synth.defaultPrevented && (e.deltaY ?? 0) !== 0) {
      let cur = target;
      while (cur) {
        if (
          typeof cur.scrollHeight === 'number' &&
          typeof cur.clientHeight === 'number' &&
          cur.scrollHeight > cur.clientHeight + 1
        ) {
          const overflowY = win?.getComputedStyle?.(cur)?.overflowY;
          if (!overflowY || overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
            cur.scrollTop += e.deltaY;
            break;
          }
        }
        cur = cur.parentElement;
      }
    }
  }

  function handleBlur() {
    if (active) {
      cancelActivePointer();
    }
  }

  function handleResize() {
    setPosition(x, y);
  }

  win.addEventListener('pointerdown', handleMouseDown, true);
  win.addEventListener('pointermove', blockTrustedWhileActive, true);
  win.addEventListener('pointerup', handleMouseUp, true);
  win.addEventListener('click', blockTrustedWhileActive, true);
  win.addEventListener('dblclick', blockTrustedWhileActive, true);
  win.addEventListener('mousemove', handleMouseMove, true);
  win.addEventListener('mousedown', handleMouseDown, true);
  win.addEventListener('mouseup', handleMouseUp, true);
  win.addEventListener('wheel', handleWheel, { capture: true, passive: false });
  win.addEventListener('blur', handleBlur);

  function destroy() {
    setActive(false);
    win.removeEventListener('pointerdown', handleMouseDown, true);
    win.removeEventListener('pointermove', blockTrustedWhileActive, true);
    win.removeEventListener('pointerup', handleMouseUp, true);
    win.removeEventListener('click', blockTrustedWhileActive, true);
    win.removeEventListener('dblclick', blockTrustedWhileActive, true);
    win.removeEventListener('mousemove', handleMouseMove, true);
    win.removeEventListener('mousedown', handleMouseDown, true);
    win.removeEventListener('mouseup', handleMouseUp, true);
    win.removeEventListener('wheel', handleWheel, true);
    win.removeEventListener('blur', handleBlur);
    cursorEl.remove?.();
  }

  return {
    element: cursorEl,
    setActive,
    center,
    setPosition,
    isActive: () => active,
    getPosition: () => ({ x, y }),
    handleResize,
    destroy,
  };
}
