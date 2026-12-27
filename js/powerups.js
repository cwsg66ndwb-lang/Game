// Pure power-up logic: fish (big), cat bell (shield), ball of yarn (throwable).
// Fixed 60 Hz steps. Shield lasts exactly SHIELD_FRAMES steps.
const Powerups = (function () {
  const Phys = (typeof module !== 'undefined' && module.exports) ? require('./physics.js') : Physics;

  const SHIELD_FRAMES = 600;   // 10 seconds at 60 Hz
  const HURT_FRAMES = 90;      // brief invulnerability after shrinking
  const THROW_COOLDOWN = 20;
  const MAX_YARNS = 3;
  const YARN = { SIZE: 6, SPEED: 2.2, BOUNCE_V: -3.2, MAX_BOUNCES: 6, LIFETIME: 300, FALL_LIMIT: 170 };

  function createState() {
    return { big: false, shieldFrames: 0, hurtFrames: 0, hasYarn: false, cooldown: 0, pendingGrow: false };
  }

  function collect(state, type) {
    if (type === 'fish') state.big = true;
    else if (type === 'bell') state.shieldFrames = SHIELD_FRAMES;   // refresh, never stack
    else if (type === 'yarn') state.hasYarn = true;
  }

  // Call after trying to grow. Big only counts once the body really grew; otherwise the
  // fish stays pending and growth is retried when there is headroom.
  function settleGrowth(state, grew) {
    if (!state.big && !state.pendingGrow) return;
    state.big = !!grew;
    state.pendingGrow = !grew;
  }

  function tick(state) {
    if (state.shieldFrames > 0) state.shieldFrames--;
    if (state.hurtFrames > 0) state.hurtFrames--;
    if (state.cooldown > 0) state.cooldown--;
  }

  function isShielded(state) { return state.shieldFrames > 0; }

  // Returns 'shield' (blocked), 'none' (hurt invulnerability), 'shrink' or 'dead'.
  function hit(state) {
    if (state.shieldFrames > 0) return 'shield';
    if (state.hurtFrames > 0) return 'none';
    if (state.big) { state.big = false; state.hurtFrames = HURT_FRAMES; return 'shrink'; }
    return 'dead';
  }

  function canThrow(state, activeCount) {
    return state.hasYarn && state.cooldown <= 0 && activeCount < MAX_YARNS;
  }

  function startThrow(state) { state.cooldown = THROW_COOLDOWN; }

  function createYarn(x, y, dir) {
    return { x: x, y: y, w: YARN.SIZE, h: YARN.SIZE, vx: dir * YARN.SPEED, vy: -1.5, onGround: false,
             bounces: 0, age: 0, dead: false, dir: dir };
  }

  // Gravity, ground bounce, wall reversal. Sets y.dead when expired or fallen out.
  function updateYarn(y, solid) {
    if (y.dead) return;
    y.age++;
    y.vy = Math.min(y.vy + Phys.C.GRAVITY, Phys.C.MAX_FALL);
    const wall = Phys.moveX(y, y.vx, solid);
    if (wall) { y.vx = -y.dir * YARN.SPEED; y.dir = -y.dir; }
    y.vx = y.dir * YARN.SPEED;
    const vyBefore = y.vy;
    y.onGround = false;
    Phys.moveY(y, y.vy, solid);
    if (y.onGround && vyBefore > 0) { y.vy = YARN.BOUNCE_V; y.bounces++; y.bounced = true; } else y.bounced = false;
    if (y.bounces >= YARN.MAX_BOUNCES || y.age >= YARN.LIFETIME || y.y > YARN.FALL_LIMIT) y.dead = true;
  }

  const api = {
    SHIELD_FRAMES: SHIELD_FRAMES, HURT_FRAMES: HURT_FRAMES, THROW_COOLDOWN: THROW_COOLDOWN,
    MAX_YARNS: MAX_YARNS, YARN: YARN,
    createState: createState, collect: collect, settleGrowth: settleGrowth, tick: tick, isShielded: isShielded, hit: hit,
    canThrow: canThrow, startThrow: startThrow, createYarn: createYarn, updateYarn: updateYarn
  };
  return api;
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Powerups;
