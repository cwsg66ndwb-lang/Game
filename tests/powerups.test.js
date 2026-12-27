const test = require('node:test');
const assert = require('node:assert');
const PU = require('../js/powerups.js');
const P = require('../js/physics.js');
const L = require('../js/levels.js');

const T = P.C.TILE;

test('bell shield lasts exactly 600 ticks', () => {
  const s = PU.createState();
  PU.collect(s, 'bell');
  assert.strictEqual(PU.SHIELD_FRAMES, 600);
  for (let i = 0; i < 599; i++) PU.tick(s);
  assert.ok(PU.isShielded(s), 'still on after 599 ticks');
  PU.tick(s);
  assert.ok(!PU.isShielded(s), 'off after 600 ticks');
});

test('collecting a bell again refreshes without stacking', () => {
  const s = PU.createState();
  PU.collect(s, 'bell');
  for (let i = 0; i < 300; i++) PU.tick(s);
  PU.collect(s, 'bell');
  assert.strictEqual(s.shieldFrames, 600);
  PU.collect(s, 'bell');
  assert.strictEqual(s.shieldFrames, 600);
});

test('fish makes the cat big and yarn enables throwing', () => {
  const s = PU.createState();
  assert.ok(!s.big && !s.hasYarn);
  PU.collect(s, 'fish'); PU.collect(s, 'yarn');
  assert.ok(s.big && s.hasYarn);
});

test('hit: shield blocks, big shrinks then is briefly invulnerable, small dies', () => {
  const sh = PU.createState(); PU.collect(sh, 'bell'); PU.collect(sh, 'fish');
  assert.strictEqual(PU.hit(sh), 'shield');
  assert.ok(sh.big);

  const s = PU.createState(); PU.collect(s, 'fish');
  assert.strictEqual(PU.hit(s), 'shrink');
  assert.ok(!s.big);
  assert.strictEqual(PU.hit(s), 'none');
  for (let i = 0; i < PU.HURT_FRAMES; i++) PU.tick(s);
  assert.strictEqual(PU.hit(s), 'dead');
});

test('throw requires yarn, respects cooldown and the active cap', () => {
  const s = PU.createState();
  assert.ok(!PU.canThrow(s, 0));
  PU.collect(s, 'yarn');
  assert.ok(PU.canThrow(s, 0));
  PU.startThrow(s);
  assert.ok(!PU.canThrow(s, 0));
  for (let i = 0; i < PU.THROW_COOLDOWN; i++) PU.tick(s);
  assert.ok(PU.canThrow(s, PU.MAX_YARNS - 1));
  assert.ok(!PU.canThrow(s, PU.MAX_YARNS));
});

// floor at row 5, wall at column 12
const solid = (tx, ty) => ty >= 5 || tx >= 12 || tx < 0;

test('yarn bounces off the ground and keeps moving', () => {
  const y = PU.createYarn(20, 5 * T - 40, 1);
  let bounced = false, maxY = 0;
  for (let i = 0; i < 80 && !bounced; i++) {
    PU.updateYarn(y, solid);
    if (y.bounced) bounced = true;
    maxY = Math.max(maxY, y.y);
  }
  assert.ok(bounced, 'bounced');
  assert.ok(y.vy < 0, 'moving upward after bounce');
  assert.ok(y.y + y.h <= 5 * T + 0.01);
  assert.ok(y.x > 20);
});

test('yarn reverses direction at a wall', () => {
  const y = PU.createYarn(150, 5 * T - 20, 1);
  for (let i = 0; i < 60; i++) PU.updateYarn(y, solid);
  assert.strictEqual(y.dir, -1);
  assert.ok(y.vx < 0);
});

test('yarn expires by lifetime, bounce count and falling out', () => {
  const y = PU.createYarn(20, 5 * T - 20, 1);
  const open = (tx, ty) => tx < 0 || tx > 10000 ? true : false;
  for (let i = 0; i < PU.YARN.LIFETIME + 1 && !y.dead; i++) PU.updateYarn(y, (tx, ty) => ty >= 5 && ty < 6);
  assert.ok(y.dead);
  const f = PU.createYarn(20, 10, 1);
  for (let i = 0; i < 200 && !f.dead; i++) PU.updateYarn(f, open);
  assert.ok(f.dead && f.y > 100);
});

test('every level has a reachable box, and items of every kind exist', () => {
  const kinds = new Set();
  L.levels.forEach((lv) => {
    const p = L.parse(lv.rows);
    assert.ok(p.box, 'box present');
    assert.ok(!L.isSolidChar(p.grid[p.box.ty][p.box.tx]), 'box not inside solid');
    assert.ok(L.isSolidChar(p.grid[p.box.ty + 1][p.box.tx]), 'box stands on ground');
    assert.ok(!lv.rows.join('').includes('F'), 'no flag chars');
    assert.strictEqual((lv.rows.join('').match(/X/g) || []).length, 1);
    assert.ok(p.items.length >= 2);
    p.items.forEach((it) => {
      kinds.add(it.type);
      assert.ok(!L.isSolidChar(p.grid[it.ty][it.tx]));
    });
  });
  assert.deepStrictEqual([...kinds].sort(), ['bell', 'fish', 'yarn']);
  const first = L.parse(L.levels[0].rows);
  const fish = first.items.find((i) => i.type === 'fish');
  assert.ok(fish && fish.tx < 20, 'fish early in level 1');
});

test('fish under a low ceiling stays pending until growth succeeds', () => {
  const s = PU.createState();
  PU.collect(s, 'fish');
  PU.settleGrowth(s, false);
  assert.strictEqual(s.big, false);
  assert.strictEqual(s.pendingGrow, true);
  assert.strictEqual(PU.hit(s), 'dead');
  const s2 = PU.createState();
  PU.collect(s2, 'fish');
  PU.settleGrowth(s2, false);
  PU.settleGrowth(s2, true);
  assert.strictEqual(s2.big, true);
  assert.strictEqual(s2.pendingGrow, false);
  assert.strictEqual(PU.hit(s2), 'shrink');
  PU.settleGrowth(s2, true);   // no-op once small again
  assert.strictEqual(s2.big, false);
});
