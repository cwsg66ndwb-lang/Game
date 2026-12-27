// Pure platformer physics. Units are pixels and frames (fixed 60 Hz step).
const Physics = (function () {
  const T = 16;
  const C = {
    TILE: T,
    ACC: 0.12, RUN_ACC: 0.17, MAX: 1.4, RUN_MAX: 2.3,
    FRICTION: 0.12, AIR_DRAG: 0.03,
    GRAVITY: 0.28, MAX_FALL: 5,
    JUMP_V: -5.4, JUMP_CUT: -2,
    COYOTE: 6, BUFFER: 6
  };

  function createBody(x, y, w, h) {
    return { x: x, y: y, w: w, h: h, vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, jumpPrev: false, facing: 1 };
  }

  // solid(tx, ty) -> boolean for tile coordinates.
  function moveX(b, dx, solid) {
    b.x += dx;
    if (dx === 0) return false;
    const ty0 = Math.floor(b.y / T), ty1 = Math.floor((b.y + b.h - 0.001) / T);
    if (dx > 0) {
      const tx = Math.floor((b.x + b.w - 0.001) / T);
      for (let ty = ty0; ty <= ty1; ty++) if (solid(tx, ty)) { b.x = tx * T - b.w; b.vx = 0; return true; }
    } else {
      const tx = Math.floor(b.x / T);
      for (let ty = ty0; ty <= ty1; ty++) if (solid(tx, ty)) { b.x = (tx + 1) * T; b.vx = 0; return true; }
    }
    return false;
  }

  function moveY(b, dy, solid) {
    b.y += dy;
    if (dy === 0) return false;
    const tx0 = Math.floor(b.x / T), tx1 = Math.floor((b.x + b.w - 0.001) / T);
    if (dy > 0) {
      const ty = Math.floor((b.y + b.h - 0.001) / T);
      for (let tx = tx0; tx <= tx1; tx++) if (solid(tx, ty)) { b.y = ty * T - b.h; b.vy = 0; b.onGround = true; return true; }
    } else {
      const ty = Math.floor(b.y / T);
      for (let tx = tx0; tx <= tx1; tx++) if (solid(tx, ty)) { b.y = (ty + 1) * T; b.vy = 0; return true; }
    }
    return false;
  }

  // input: { left, right, jump, run }. Returns { jumped }.
  function step(b, input, solid) {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const acc = input.run ? C.RUN_ACC : C.ACC;
    const max = input.run ? C.RUN_MAX : C.MAX;
    if (dir !== 0) {
      b.facing = dir;
      const skid = b.vx !== 0 && Math.sign(b.vx) !== dir;
      b.vx += dir * (skid ? acc + C.FRICTION : acc);
      if (Math.abs(b.vx) > max) b.vx = dir * max;
    } else {
      const f = b.onGround ? C.FRICTION : C.AIR_DRAG;
      if (Math.abs(b.vx) <= f) b.vx = 0; else b.vx -= Math.sign(b.vx) * f;
    }

    const edge = !!input.jump && !b.jumpPrev;
    if (edge) b.buffer = C.BUFFER; else if (b.buffer > 0) b.buffer--;
    if (b.onGround) b.coyote = C.COYOTE; else if (b.coyote > 0) b.coyote--;
    let jumped = false;
    if (b.buffer > 0 && b.coyote > 0) {
      b.vy = C.JUMP_V; b.coyote = 0; b.buffer = 0; b.onGround = false; jumped = true;
    }
    if (!input.jump && b.vy < C.JUMP_CUT) b.vy = C.JUMP_CUT;
    b.jumpPrev = !!input.jump;

    b.vy = Math.min(b.vy + C.GRAVITY, C.MAX_FALL);
    b.onGround = false;
    moveX(b, b.vx, solid);
    moveY(b, b.vy, solid);
    return { jumped: jumped };
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Change body height keeping the feet in place. Growing fails (returns false)
  // when the extra height would embed the body in a ceiling.
  function resize(b, newH, solid) {
    if (newH === b.h) return true;
    const bottom = b.y + b.h, ny = bottom - newH;
    if (newH > b.h) {
      const tx0 = Math.floor(b.x / T), tx1 = Math.floor((b.x + b.w - 0.001) / T);
      const ty0 = Math.floor(ny / T), ty1 = Math.floor((b.y - 0.001) / T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (solid(tx, ty)) return false;
    }
    b.y = ny; b.h = newH;
    return true;
  }

  return { C: C, createBody: createBody, moveX: moveX, moveY: moveY, step: step, overlap: overlap, resize: resize };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Physics;
