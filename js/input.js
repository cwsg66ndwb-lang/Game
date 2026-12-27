// Pointer Events multi-touch controls plus keyboard fallback.
const Input = (function () {
  const state = { left: false, right: false, jump: false, run: false, throw: false };
  const pointers = new Map();   // pointerId -> action
  const keys = new Set();
  let throwQueued = false;      // latched so a very quick tap still throws once
  const handlers = { pause: null, action: null };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump',
    ShiftLeft: 'run', ShiftRight: 'run', KeyX: 'run', KeyC: 'throw', KeyF: 'throw'
  };

  function recompute() {
    state.left = state.right = state.jump = state.run = state.throw = false;
    pointers.forEach(function (act) { state[act] = true; });
    keys.forEach(function (act) { state[act] = true; });
    document.querySelectorAll('[data-act]').forEach(function (el) {
      el.classList.toggle('active', state[el.getAttribute('data-act')]);
    });
  }

  function actAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const b = el && el.closest ? el.closest('[data-act]') : null;
    return b ? b.getAttribute('data-act') : null;
  }

  function init() {
    document.querySelectorAll('[data-act]').forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        pointers.set(e.pointerId, el.getAttribute('data-act'));
        if (handlers.action && el.getAttribute('data-act') === 'jump') handlers.action(true);
        if (el.getAttribute('data-act') === 'throw') throwQueued = true;
        recompute();
      });
      el.addEventListener('pointermove', function (e) {
        if (!pointers.has(e.pointerId)) return;
        const a = actAt(e.clientX, e.clientY);
        if (a) pointers.set(e.pointerId, a); else pointers.delete(e.pointerId);
        recompute();
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
        el.addEventListener(t, function (e) { pointers.delete(e.pointerId); recompute(); });
      });
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });

    window.addEventListener('keydown', function (e) {
      if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat && handlers.pause) handlers.pause(); return; }
      if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && handlers.action) handlers.action(false);
      const a = KEYMAP[e.code];
      if (a === 'throw' && !e.repeat) throwQueued = true;
      if (a) { keys.add(a); e.preventDefault(); recompute(); }
    });
    window.addEventListener('keyup', function (e) {
      const a = KEYMAP[e.code];
      if (!a) return;
      // keep the action if another key mapped to it is still down
      keys.delete(a);
      recompute();
    });
    window.addEventListener('blur', reset);

    // Stop Safari zoom/scroll/selection gestures.
    document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('gesturechange', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function reset() { pointers.clear(); keys.clear(); throwQueued = false; recompute(); }
  function consumeThrow() { const q = throwQueued; throwQueued = false; return q; }

  return { state: state, init: init, reset: reset, consumeThrow: consumeThrow, on: function (name, fn) { handlers[name] = fn; } };
})();
