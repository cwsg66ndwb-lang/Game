// 16-bit style pixel art generated in code and cached on offscreen canvases.
const Sprites = (function () {
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function fromRows(rows, pal, flip) {
    const w = 16, h = rows.length, c = mk(w, h), x = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const r = (rows[y] + '                ').slice(0, w);
      for (let i = 0; i < w; i++) {
        const k = r[i];
        if (k === '.' || k === ' ' || !pal[k]) continue;
        x.fillStyle = pal[k];
        x.fillRect(flip ? w - 1 - i : i, y, 1, 1);
      }
    }
    return c;
  }
  function both(rows, pal) { return [fromRows(rows, pal, false), fromRows(rows, pal, true)]; }

  // ---- Player ----
  const PP = { R: '#e03c28', S: '#fcbc88', K: '#5c3410', B: '#2850d8', Y: '#fcd838', W: '#ffffff', D: '#3c2008' };
  const head = [
    '....RRRRRR......',
    '...RRRRRRRRR....',
    '...KKKSSKS......',
    '..KSKSSSKSSS....',
    '..KSKKSSSKSSS...',
    '..KKSSSSKKKK....',
    '....SSSSSSS.....',
    '...RRBRRRB......'
  ];
  const bodyA = [
    '..RRRBRRBRRR....',
    '.RRRRBBBBRRRR...',
    '.SSRBYBBYBRSS...',
    '.SSBBBBBBBBSS...'
  ];
  const legs = {
    idle: ['...BBBBBBBB.....', '...BBB..BBB.....', '..DDDD..DDDD....', '..DDDD..DDDD....'],
    run1: ['...BBBBBBBB.....', '..BBB....BBB....', '.DDDD.....DDD...', '.DDD............'],
    run2: ['...BBBBBBBB.....', '....BBBBBB......', '....DDDDDD......', '....DDDDDD......'],
    jump: ['..BBBBBBBBB.....', '.BBB.....BBB....', '.DDD......DDD...', '................']
  };
  const player = {};
  Object.keys(legs).forEach(function (k) {
    player[k] = both(head.concat(bodyA, legs[k]), PP);
  });

  // ---- Enemies ----
  const GP = { B: '#a85820', D: '#702c08', W: '#ffffff', K: '#101010', S: '#f0b878' };
  const gHead = [
    '................',
    '.....BBBBBB.....',
    '...BBBBBBBBBB...',
    '..BBBBBBBBBBBB..',
    '.BBWWWBBBBWWWBB.',
    '.BBWKWBBBBWKWBB.',
    '.BBBBBBBBBBBBBB.',
    '..DDBBBBBBBBDD..',
    '....SSSSSSSS....',
    '...SSSSSSSSSS...'
  ];
  const walker = [
    fromRows(gHead.concat(['...SSSSSSSSSS...', '..KKKK....KKKK..', '..KKKKK..KKKKK..', '................']), GP),
    fromRows(gHead.concat(['...SSSSSSSSSS...', '...KKKK..KKKK...', '..KKKKK..KKKKK..', '................']), GP)
  ];
  const walkerFlat = fromRows(['', '', '', '', '', '', '', '', '', '', '', '', '', '..BBBBBBBBBBBB..', '.BWKBBBBBBKWBB..', '..KKKKKKKKKKKK..'], GP);

  const SP = { G: '#808890', L: '#c8d0d8', R: '#d83030', K: '#101010', W: '#ffffff', D: '#505860' };
  const sBase = [
    '.....L....L.....',
    '...L.LL..LL.L...',
    '..LLLGGLLGGLLL..',
    '..LGGGGGGGGGGL..',
    '.LGGWWGGGGWWGGL.',
    '.GGGWKGGGGWKGGG.',
    '.GGGGGGRRGGGGGG.',
    '.GGGGGRRRRGGGGG.',
    '..DDGGGGGGGGDD..',
    '...GGGGGGGGGG...'
  ];
  const spiky = [
    fromRows(sBase.concat(['..KKKK....KKKK..', '.KKKKK....KKKKK.']), SP),
    fromRows(sBase.concat(['...KKKK..KKKK...', '..KKKKK..KKKKK..']), SP)
  ];

  const BP = { P: '#7838b8', L: '#a868e8', W: '#ffffff', R: '#ff3838', K: '#201030' };
  const bat = [
    fromRows([
      '................', '................', '.PP..........PP.', '.PPP........PPP.', '..PPP..PP..PPP..',
      '..PPPPPPPPPPPP..', '...PPPWPPWPPP...', '....PPRPPRPP....', '.....PPPPPP.....', '......P..P......'
    ], BP),
    fromRows([
      '................', '................', '................', '................', '................',
      'PP..PPPPPPPP..PP', 'PPPPPPWPPWPPPPPP', '.PPPPPPRPRPPPPP.', '..PPP.PPPP.PPP..', '................'
    ], BP)
  ];

  // ---- Tiles ----
  function noise(seed) { let s = seed; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function dirtTile() {
    const c = mk(16, 16), x = c.getContext('2d'), r = noise(7);
    x.fillStyle = '#b86830'; x.fillRect(0, 0, 16, 16);
    for (let i = 0; i < 26; i++) { x.fillStyle = r() < 0.5 ? '#8c4818' : '#d08848'; x.fillRect((r() * 15) | 0, (r() * 15) | 0, 2, 1); }
    x.fillStyle = '#6c3410'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    return c;
  }
  function grassTile() {
    const c = dirtTile(), x = c.getContext('2d');
    x.fillStyle = '#38b030'; x.fillRect(0, 0, 16, 5);
    x.fillStyle = '#68e048'; x.fillRect(0, 0, 16, 2);
    x.fillStyle = '#208020';
    for (let i = 0; i < 16; i += 2) x.fillRect(i, 5, 1, 2 + (i % 4 === 0 ? 1 : 0));
    x.fillStyle = '#186818'; x.fillRect(0, 4, 16, 1);
    return c;
  }
  function brickTile() {
    const c = mk(16, 16), x = c.getContext('2d');
    x.fillStyle = '#d05830'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#601c08';
    x.fillRect(0, 0, 16, 1); x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1);
    x.fillRect(7, 1, 1, 6); x.fillRect(3, 8, 1, 7); x.fillRect(11, 8, 1, 7);
    x.fillStyle = '#f08858';
    x.fillRect(0, 1, 7, 1); x.fillRect(8, 1, 8, 1); x.fillRect(0, 8, 3, 1); x.fillRect(4, 8, 7, 1); x.fillRect(12, 8, 4, 1);
    return c;
  }
  function coinFrames() {
    const out = [];
    [6, 4, 2, 4].forEach(function (w) {
      const c = mk(16, 16), x = c.getContext('2d'), ox = 8 - w;
      x.fillStyle = '#a06000'; x.fillRect(ox, 2, w * 2, 12);
      x.fillStyle = '#fcd838'; x.fillRect(ox + 1, 3, w * 2 - 2, 10);
      x.fillStyle = '#fff8a0'; x.fillRect(ox + 1, 3, Math.max(1, w - 1), 3);
      if (w > 3) { x.fillStyle = '#c88800'; x.fillRect(7, 5, 2, 6); }
      out.push(c);
    });
    return out;
  }
  function flagTiles() {
    const pole = mk(16, 16), px = pole.getContext('2d');
    px.fillStyle = '#e8e8e8'; px.fillRect(7, 0, 2, 16);
    px.fillStyle = '#909090'; px.fillRect(8, 0, 1, 16);
    const flag = mk(16, 16), fx = flag.getContext('2d');
    fx.fillStyle = '#e83030'; fx.beginPath(); fx.moveTo(9, 1); fx.lineTo(16, 5); fx.lineTo(9, 9); fx.fill();
    fx.fillStyle = '#ffffff'; fx.fillRect(10, 4, 2, 2);
    const top = mk(16, 16), tx = top.getContext('2d');
    tx.drawImage(pole, 0, 0);
    tx.fillStyle = '#fcd838'; tx.fillRect(5, 0, 6, 5); tx.fillStyle = '#fff8a0'; tx.fillRect(6, 1, 2, 2);
    return { pole: pole, flag: flag, top: top };
  }

  // ---- Backdrop ----
  function cloud(w) {
    const c = mk(w, 24), x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(4, 12, w - 8, 10); x.fillRect(8, 6, 14, 8); x.fillRect(w / 2 - 2, 2, 16, 12); x.fillRect(w - 22, 8, 14, 8);
    x.fillStyle = '#d0e4f8'; x.fillRect(4, 20, w - 8, 2);
    return c;
  }
  function hills(color, light, w, h) {
    const c = mk(w, h), x = c.getContext('2d');
    for (let i = 0; i < w; i++) {
      const top = h - 10 - Math.round((Math.sin(i / w * Math.PI * 4) * 0.5 + 0.5) * (h - 14));
      x.fillStyle = color; x.fillRect(i, top, 1, h - top);
      x.fillStyle = light; x.fillRect(i, top, 1, 2);
    }
    return c;
  }
  function stars() {
    const c = mk(256, 144), x = c.getContext('2d'), r = noise(99);
    for (let i = 0; i < 50; i++) { x.fillStyle = r() < 0.3 ? '#ffe880' : '#ffffff'; x.fillRect((r() * 256) | 0, (r() * 90) | 0, 1, 1); }
    return c;
  }

  const themes = {
    day: { sky: ['#5c94fc', '#8cb8fc'], far: ['#4ca0a8', '#6cc0c0'], near: ['#38a038', '#60d060'], clouds: true },
    sunset: { sky: ['#6038a0', '#f89850'], far: ['#8c3060', '#b84878'], near: ['#583070', '#784890'], clouds: true },
    night: { sky: ['#080820', '#202058'], far: ['#202048', '#303068'], near: ['#181838', '#282858'], clouds: false }
  };

  let built = null;
  function build() {
    if (built) return built;
    const t = { player: player, walker: walker, walkerFlat: walkerFlat, spiky: spiky, bat: bat };
    t.dirt = dirtTile(); t.grass = grassTile(); t.brick = brickTile(); t.coin = coinFrames();
    t.flag = flagTiles();
    t.clouds = [cloud(48), cloud(32), cloud(40)];
    t.hills = {};
    Object.keys(themes).forEach(function (k) {
      t.hills[k] = { far: hills(themes[k].far[0], themes[k].far[1], 256, 90), near: hills(themes[k].near[0], themes[k].near[1], 192, 60) };
    });
    t.stars = stars();
    t.themes = themes;
    built = t;
    return t;
  }

  return { build: build };
})();
