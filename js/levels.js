// Tile-map levels. Rows are strings, 9 rows tall (144px / 16px).
// Chars: . empty  # ground  B brick  o coin  F flag pole  e walker  s spiky  b bat
const Levels = (function () {
  const H = 9, GROUND = 7;

  // spec: { w, pits:[[x,w]], plats:[[x,row,w,char]], coins:[[x,row,n]], enemies:[[x,type]], flag }
  function build(spec) {
    const g = [];
    for (let y = 0; y < H; y++) g.push(new Array(spec.w).fill('.'));
    for (let x = 0; x < spec.w; x++) { g[GROUND][x] = '#'; g[GROUND + 1][x] = '#'; }
    (spec.pits || []).forEach(function (p) {
      for (let x = p[0]; x < p[0] + p[1]; x++) { g[GROUND][x] = '.'; g[GROUND + 1][x] = '.'; }
    });
    (spec.plats || []).forEach(function (p) {
      for (let x = p[0]; x < p[0] + p[2]; x++) g[p[1]][x] = p[3] || 'B';
    });
    (spec.coins || []).forEach(function (c) {
      for (let i = 0; i < c[2]; i++) g[c[1]][c[0] + i] = 'o';
    });
    (spec.enemies || []).forEach(function (e) {
      const row = e[2] !== undefined ? e[2] : GROUND - 1;
      g[row][e[0]] = e[1];
    });
    for (let y = 2; y < GROUND; y++) g[y][spec.flag] = 'F';
    return g.map(function (r) { return r.join(''); });
  }

  const levels = [
    { name: 'GREEN HILLS', theme: 'day', rows: build({
      w: 90, flag: 85,
      pits: [[24, 3], [48, 3], [66, 4]],
      plats: [[10, 5, 3], [16, 4, 4], [30, 5, 5], [38, 4, 3], [54, 5, 4], [60, 4, 3], [72, 5, 4]],
      coins: [[6, 5, 3], [10, 4, 3], [16, 3, 4], [23, 4, 5], [31, 4, 5], [47, 4, 5], [55, 4, 4], [65, 4, 6], [73, 4, 4]],
      enemies: [[14, 'e'], [28, 'e'], [42, 'e'], [45, 'e'], [58, 'e'], [78, 'e']]
    }) },
    { name: 'SUNSET RIDGE', theme: 'sunset', rows: build({
      w: 110, flag: 105,
      pits: [[18, 3], [30, 4], [44, 3], [56, 5], [78, 3], [90, 4]],
      plats: [[12, 5, 3], [22, 5, 4], [27, 4, 3], [36, 5, 4], [41, 4, 3], [58, 5, 2], [61, 4, 2], [66, 5, 4], [80, 5, 4], [92, 5, 2], [96, 4, 3]],
      coins: [[8, 6, 3], [12, 4, 3], [22, 4, 4], [28, 3, 3], [36, 4, 4], [57, 3, 4], [66, 4, 4], [80, 4, 4], [96, 3, 3]],
      enemies: [[10, 'e'], [20, 's'], [34, 'e'], [38, 'b', 4], [50, 's'], [64, 'e'], [70, 's'], [74, 'b', 4], [84, 'e'], [100, 's']]
    }) },
    { name: 'MOON CASTLE', theme: 'night', rows: build({
      w: 130, flag: 125,
      pits: [[14, 3], [26, 4], [40, 3], [52, 6], [70, 3], [82, 5], [100, 4], [112, 3]],
      plats: [[10, 5, 2], [20, 5, 3], [30, 5, 3], [34, 4, 3], [44, 5, 3], [53, 5, 2], [57, 4, 2], [62, 5, 3], [74, 5, 3], [83, 5, 2], [87, 4, 2], [92, 5, 3], [102, 5, 2], [114, 5, 3]],
      coins: [[10, 4, 2], [20, 4, 3], [34, 3, 3], [44, 4, 3], [53, 4, 2], [57, 3, 2], [74, 4, 3], [87, 3, 2], [102, 4, 2], [114, 4, 3]],
      enemies: [[8, 's'], [18, 'e'], [24, 'b', 4], [36, 'e'], [48, 's'], [62, 'b', 3], [66, 's'], [76, 'e'], [90, 'b', 4], [96, 's'], [106, 'e'], [118, 's'], [121, 'e']]
    }) }
  ];

  const SOLID = '#B';
  function isSolidChar(c) { return SOLID.indexOf(c) >= 0 && c !== ''; }

  // Returns a mutable grid plus start position and enemy spawns (enemy chars removed).
  function parse(rows) {
    const grid = rows.map(function (r) { return r.split(''); });
    const enemies = [];
    let flagX = -1;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const c = grid[y][x];
        if (c === 'e' || c === 's' || c === 'b') { enemies.push({ type: c, tx: x, ty: y }); grid[y][x] = '.'; }
        if (c === 'F' && flagX < 0) flagX = x;
      }
    }
    return { grid: grid, width: grid[0].length, height: grid.length, start: { tx: 2, ty: GROUND - 1 }, enemies: enemies, flagX: flagX };
  }

  return { levels: levels, build: build, parse: parse, isSolidChar: isSolidChar, H: H, GROUND: GROUND };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Levels;
