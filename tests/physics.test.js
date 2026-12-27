const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/physics.js');
const L = require('../js/levels.js');

const T = P.C.TILE;
// floor: row 5 and below solid, wall at column 10
const solid = (tx, ty) => ty >= 5 || tx >= 10 || tx < 0;
const none = { left: false, right: false, jump: false, run: false };

function settle(b) { for (let i = 0; i < 30; i++) P.step(b, none, solid); }

test('gravity pulls a body down and it lands on the floor', () => {
  const b = P.createBody(32, 0, 10, 14);
  P.step(b, none, solid);
  assert.ok(b.vy > 0);
  settle(b);
  assert.strictEqual(b.y + b.h, 5 * T);
  assert.ok(b.onGround);
  assert.strictEqual(b.vy, 0);
});

test('terminal velocity is capped', () => {
  const b = P.createBody(32, -10000, 10, 14);
  for (let i = 0; i < 200; i++) P.step(b, none, () => false);
  assert.strictEqual(b.vy, P.C.MAX_FALL);
});

test('jump leaves the ground and returns', () => {
  const b = P.createBody(32, 0, 10, 14); settle(b);
  const y0 = b.y;
  const r = P.step(b, { ...none, jump: true }, solid);
  assert.ok(r.jumped);
  assert.ok(b.vy < 0 && !b.onGround);
  let top = b.y;
  for (let i = 0; i < 120; i++) { P.step(b, { ...none, jump: true }, solid); top = Math.min(top, b.y); }
  assert.ok(y0 - top > 30, 'held jump rises over 30px');
  assert.strictEqual(b.y, y0);
});

test('variable jump height: short tap is lower than held jump', () => {
  function apex(hold) {
    const b = P.createBody(32, 0, 10, 14); settle(b);
    const y0 = b.y; let top = y0;
    for (let i = 0; i < 100; i++) { P.step(b, { ...none, jump: i < hold }, solid); top = Math.min(top, b.y); }
    return y0 - top;
  }
  assert.ok(apex(2) < apex(100) - 10);
});

test('no double jump in mid-air', () => {
  const b = P.createBody(32, 0, 10, 14); settle(b);
  P.step(b, { ...none, jump: true }, solid);
  P.step(b, none, solid);
  assert.ok(!b.onGround);
  const r = P.step(b, { ...none, jump: true }, solid);
  assert.ok(!r.jumped);
});

test('coyote time allows a jump just after leaving a ledge', () => {
  const edge = (tx, ty) => ty >= 5 && tx < 3;
  const b = P.createBody(2 * T + 2, 0, 10, 14);
  for (let i = 0; i < 30; i++) P.step(b, none, edge);
  assert.ok(b.onGround);
  b.x = 3 * T + 2;                         // walk off the edge
  P.step(b, none, edge);
  assert.ok(!b.onGround);
  const r = P.step(b, { ...none, jump: true }, edge);
  assert.ok(r.jumped);
});

test('coyote time expires', () => {
  const edge = (tx, ty) => ty >= 5 && tx < 3;
  const b = P.createBody(2 * T + 2, 0, 10, 14);
  for (let i = 0; i < 30; i++) P.step(b, none, edge);
  b.x = 3 * T + 2;
  for (let i = 0; i < P.C.COYOTE + 2; i++) P.step(b, none, edge);
  assert.ok(!P.step(b, { ...none, jump: true }, edge).jumped);
});

test('walls stop horizontal movement', () => {
  const b = P.createBody(100, 0, 10, 14); settle(b);
  for (let i = 0; i < 200; i++) P.step(b, { ...none, right: true, run: true }, solid);
  assert.strictEqual(b.x + b.w, 10 * T);
  assert.strictEqual(b.vx, 0);
});

test('head bonk stops upward motion', () => {
  const low = (tx, ty) => ty >= 5 || ty === 2;
  const b = P.createBody(32, 0, 10, 14); settle(b);
  for (let i = 0; i < 30; i++) P.step(b, { ...none, jump: true }, low);
  assert.ok(b.y >= 3 * T);
});

test('acceleration is capped and running is faster', () => {
  const a = P.createBody(20, 0, 10, 14), r = P.createBody(20, 0, 10, 14);
  settle(a); settle(r);
  for (let i = 0; i < 20; i++) { P.step(a, { ...none, right: true }, solid); P.step(r, { ...none, right: true, run: true }, solid); }
  assert.ok(Math.abs(a.vx) <= P.C.MAX + 1e-9);
  assert.ok(r.vx > a.vx);
});

test('friction brings the body to rest on the ground', () => {
  const b = P.createBody(20, 0, 10, 14); settle(b);
  b.vx = 2;
  const start = b.vx;
  P.step(b, none, solid);
  assert.ok(b.vx < start && b.vx > 0);
  for (let i = 0; i < 60; i++) P.step(b, none, solid);
  assert.strictEqual(b.vx, 0);
});

test('levels: at least 3, parse cleanly with box, start and enemies', () => {
  assert.ok(L.levels.length >= 3);
  L.levels.forEach((lv) => {
    const p = L.parse(lv.rows);
    assert.ok(p.box && p.box.tx > 0 && p.box.tx < p.width);
    assert.ok(p.enemies.length > 0);
    assert.strictEqual(p.height, 9);
    lv.rows.forEach((r) => assert.strictEqual(r.length, p.width));
    assert.ok(L.isSolidChar(p.grid[L.GROUND][p.start.tx]));
    assert.ok(lv.rows.join('').includes('o'));
  });
});

test('resize keeps feet fixed and refuses to grow into a ceiling', () => {
  const ceil = (tx, ty) => ty >= 5 || ty === 3 || tx < 0 || tx > 20;
  const b = P.createBody(20, 5 * T - 14, 10, 14);
  assert.strictEqual(P.resize(b, 22, ceil), false);
  assert.strictEqual(b.h, 14);
  assert.strictEqual(b.y, 5 * T - 14);
  const open = (tx, ty) => ty >= 5;
  const c = P.createBody(20, 5 * T - 14, 10, 14);
  assert.ok(P.resize(c, 22, open));
  assert.strictEqual(c.y + c.h, 5 * T);
  assert.strictEqual(c.h, 22);
  assert.ok(P.resize(c, 14, open));
  assert.strictEqual(c.y + c.h, 5 * T);
});
