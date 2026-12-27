// 32-bit style art generated entirely in code and cached on offscreen canvases.
// Every sprite is authored at 2x the logical resolution (a 16px tile is 32px here).
// Game code draws them at half size on a 512x288 canvas scaled by 2, so hitboxes
// and physics stay in the original 256x144 logical units.
const Sprites = (function () {
  const SCALE = 2;
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function make(w, h, fn) { const c = mk(w, h), x = c.getContext('2d'); fn(x, w, h); return c; }
  function mirror(src) {
    return make(src.width, src.height, function (x, w) { x.translate(w, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); });
  }
  function both(w, h, fn) { const a = make(w, h, fn); return [a, mirror(a)]; }
  function noise(seed) { let s = seed; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function vgrad(x, y0, y1, stops) {
    const g = x.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); });
    return g;
  }
  function hgrad(x, x0, x1, stops) {
    const g = x.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); });
    return g;
  }
  function rrect(x, rx, ry, w, h, r) {
    x.beginPath();
    x.moveTo(rx + r, ry); x.lineTo(rx + w - r, ry); x.quadraticCurveTo(rx + w, ry, rx + w, ry + r);
    x.lineTo(rx + w, ry + h - r); x.quadraticCurveTo(rx + w, ry + h, rx + w - r, ry + h);
    x.lineTo(rx + r, ry + h); x.quadraticCurveTo(rx, ry + h, rx, ry + h - r);
    x.lineTo(rx, ry + r); x.quadraticCurveTo(rx, ry, rx + r, ry); x.closePath();
  }
  function ell(x, cx, cy, rx, ry) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); }
  function tri(x, a, b, c, d, e, f) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.lineTo(e, f); x.closePath(); }

  // ---- Black cat (upright). Sprite cell: 40 wide, 36 tall (+16 when big), feet at the bottom. ----
  const CAT_W = 40;
  function drawCat(x, W, H, p) {
    const cx = W / 2, ex = p.ex || 0, c = p.crouch || 0, bob = p.bob || 0;
    const RIM = p.hurt ? '#ffd0d0' : '#8c9ad0';
    const dark = p.hurt ? '#7a2438' : '#0a0a10', mid = p.hurt ? '#a03a50' : '#1b1b28', lite = p.hurt ? '#e08090' : '#323a5c';
    function fur(x0, x1) { return hgrad(x, x0, x1, [dark, mid, lite]); }
    function shape(fillStyle) {
      x.fillStyle = fillStyle; x.fill();
      x.strokeStyle = RIM; x.globalAlpha = 0.65; x.lineWidth = 1; x.stroke(); x.globalAlpha = 1;
    }
    const torsoBot = H - 8 + c + bob, torsoTop = torsoBot - 12 - ex, headCy = torsoTop - 3;

    // tail (sways)
    const sw = p.tail || 0;
    x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx - 7, torsoBot - 3);
    x.bezierCurveTo(cx - 17, torsoBot - 1, cx - 18 + sw, torsoBot - 12 - ex / 2, cx - 13 + sw * 1.6, torsoBot - 17 - ex / 2);
    x.strokeStyle = RIM; x.lineWidth = 6; x.globalAlpha = 0.65; x.stroke(); x.globalAlpha = 1;
    x.strokeStyle = mid; x.lineWidth = 4; x.stroke();
    // legs
    const legs = p.legs || [[0, 0], [0, 0]];
    legs.forEach(function (l, i) {
      const lx = (i === 0 ? cx - 8 : cx + 2) + l[0], top = torsoBot - 3, bot = H - l[1];
      rrect(x, lx, top, 6, Math.max(4, bot - top), 2); shape(fur(lx, lx + 6));
      rrect(x, lx - 1, bot - 3, 9, 3, 1.5); shape(dark);       // foot
    });
    // torso
    rrect(x, cx - 9, torsoTop, 18, torsoBot - torsoTop, 5); shape(fur(cx - 9, cx + 9));
    x.fillStyle = 'rgba(120,140,210,0.18)'; ell(x, cx + 2, torsoTop + (torsoBot - torsoTop) / 2, 4, (torsoBot - torsoTop) / 2 - 3); x.fill();
    // scarf with knot tail
    x.fillStyle = '#c4303a'; rrect(x, cx - 9, torsoTop - 2, 19, 4, 2); x.fill();
    x.fillStyle = '#ff7a6a'; x.fillRect(cx - 7, torsoTop - 2, 15, 1);
    x.fillStyle = '#c4303a'; tri(x, cx - 8, torsoTop, cx - 12, torsoTop + 7, cx - 6, torsoTop + 5); x.fill();
    // arms
    const arms = p.arms || [0, 0];
    arms.forEach(function (a, i) {
      const ax = i === 0 ? cx - 12 : cx + 8, ay = torsoTop + 2 + (p.armsUp ? -4 : a);
      rrect(x, ax, ay, 4, p.armsUp ? 8 : 9, 2); shape(fur(ax, ax + 4));
    });
    // head
    const hx = cx + 2;
    tri(x, hx - 8, headCy - 3, hx - 7, headCy - 13, hx - 1, headCy - 7); shape(dark);
    tri(x, hx + 1, headCy - 7, hx + 7, headCy - 13, hx + 8, headCy - 3); shape(dark);
    x.fillStyle = '#a04a6a'; tri(x, hx - 6.5, headCy - 5, hx - 6, headCy - 10, hx - 2.5, headCy - 7); x.fill();
    tri(x, hx + 2.5, headCy - 7, hx + 6, headCy - 10, hx + 6.5, headCy - 5); x.fill();
    ell(x, hx, headCy, 10, 8); shape(fur(hx - 10, hx + 10));
    // eyes
    [-4, 4].forEach(function (dx) {
      const ex0 = hx + dx + 1, ey = headCy - 1;
      if (p.hurt) {
        x.strokeStyle = '#fff'; x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(ex0 - 2, ey - 2); x.lineTo(ex0 + 2, ey + 2); x.moveTo(ex0 + 2, ey - 2); x.lineTo(ex0 - 2, ey + 2); x.stroke();
      } else if (p.blink) {
        x.fillStyle = '#d8ff48'; x.fillRect(ex0 - 2, ey, 5, 1);
      } else {
        x.save(); x.shadowColor = '#c8ff40'; x.shadowBlur = 5;
        x.fillStyle = '#d8ff48'; ell(x, ex0, ey, 2.6, 3.2); x.fill(); x.restore();
        x.fillStyle = '#101810'; ell(x, ex0 + 0.4, ey, 0.9, 2.8); x.fill();
        x.fillStyle = '#ffffff'; x.fillRect(ex0 - 2, ey - 2, 1, 1);
      }
    });
    // nose, mouth, whiskers
    x.fillStyle = '#e08098'; tri(x, hx - 1.5 + 1, headCy + 2.5, hx + 3.5, headCy + 2.5, hx + 1, headCy + 4.5); x.fill();
    x.strokeStyle = '#05050a'; x.lineWidth = 0.8;
    x.beginPath(); x.moveTo(hx + 1, headCy + 4.5); x.lineTo(hx + 1, headCy + 5.5);
    x.moveTo(hx - 1, headCy + 6.5); x.quadraticCurveTo(hx + 1, headCy + 5.5, hx + 1, headCy + 5.5);
    x.quadraticCurveTo(hx + 3, headCy + 5.5, hx + 3, headCy + 6.5); x.stroke();
    x.strokeStyle = 'rgba(225,232,255,0.85)'; x.lineWidth = 0.7;
    x.beginPath();
    [-3, 0, 3].forEach(function (d) {
      x.moveTo(hx + 8, headCy + 3 + d * 0.3); x.lineTo(hx + 16, headCy + 3 + d);
      x.moveTo(hx - 7, headCy + 3 + d * 0.3); x.lineTo(hx - 13, headCy + 3 + d);
    });
    x.stroke();
  }

  function catSet(ex) {
    const W = CAT_W, H = 36 + ex;
    const poses = {
      idle: [{ tail: -2 }, { tail: 3, bob: 1, blink: false }],
      walk: [
        { legs: [[-3, 0], [3, 2]], arms: [2, -1], tail: -3 },
        { legs: [[0, 0], [0, 0]], arms: [0, 0], tail: 0, bob: 1 },
        { legs: [[3, 2], [-3, 0]], arms: [-1, 2], tail: 3 },
        { legs: [[0, 0], [0, 0]], arms: [0, 0], tail: 0, bob: 1 }
      ],
      jump: [{ legs: [[-4, 3], [4, 4]], armsUp: true, tail: 5 }],
      hurt: [{ hurt: true, legs: [[-3, 2], [4, 1]], armsUp: true, tail: 6 }],
      crouch: [{ crouch: 6, legs: [[-3, 0], [3, 0]], tail: -4 }]
    };
    const out = {};
    Object.keys(poses).forEach(function (k) {
      out[k] = poses[k].map(function (p) {
        p.ex = ex;
        return both(W, H, function (x, w, h) { drawCat(x, w, h, p); });
      });
    });
    out.blink = [both(W, H, function (x, w, h) { drawCat(x, w, h, { ex: ex, blink: true }); })];
    out.W = W; out.H = H;
    return out;
  }

  // ---- Items (32x32 cells) ----
  function fishSprite() {
    return make(32, 32, function (x) {
      x.translate(0, 1);
      x.fillStyle = vgrad(x, 8, 24, ['#9ee4ff', '#3aa0e8', '#1c5cb0']);
      x.beginPath(); x.moveTo(4, 16); x.quadraticCurveTo(12, 6, 22, 9); x.quadraticCurveTo(26, 12, 26, 16);
      x.quadraticCurveTo(26, 20, 22, 23); x.quadraticCurveTo(12, 26, 4, 16); x.fill();
      x.fillStyle = '#2a78d0'; tri(x, 24, 16, 31, 8, 31, 24); x.fill();               // tail
      x.fillStyle = '#7ac8f4'; tri(x, 12, 9, 16, 3, 20, 9); x.fill();                  // dorsal fin
      x.fillStyle = '#f4f8ff'; ell(x, 14, 20, 8, 2.5); x.fill();                        // belly
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1;
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(15 + i * 3, 15, 3, -1.2, 1.2); x.stroke(); }
      x.fillStyle = '#fff'; ell(x, 8.5, 14, 2.4, 2.4); x.fill();
      x.fillStyle = '#05050a'; ell(x, 8.2, 14, 1.2, 1.2); x.fill();
      x.strokeStyle = '#0c3a78'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(4, 16); x.quadraticCurveTo(12, 6, 22, 9); x.quadraticCurveTo(26, 12, 26, 16);
      x.quadraticCurveTo(26, 20, 22, 23); x.quadraticCurveTo(12, 26, 4, 16); x.stroke();
    });
  }
  function bellSprite() {
    return make(32, 32, function (x) {
      x.fillStyle = '#ffe9a0'; x.strokeStyle = '#7a5200'; x.lineWidth = 1.2;
      x.fillStyle = hgrad(x, 5, 27, ['#a87400', '#ffd34e', '#fff3a8', '#ffc12e', '#9a6a00']);
      x.beginPath(); x.moveTo(6, 24); x.quadraticCurveTo(7, 12, 10, 9); x.quadraticCurveTo(16, 3, 22, 9);
      x.quadraticCurveTo(25, 12, 26, 24); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#d9a010'; rrect(x, 4, 22, 24, 4, 2); x.fill(); x.stroke();
      x.fillStyle = '#8a5e00'; ell(x, 16, 28, 3, 2.5); x.fill();
      x.fillStyle = '#ffd34e'; ell(x, 16, 5, 2.4, 2.4); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.8)'; ell(x, 12, 14, 1.6, 4.5); x.fill();
    });
  }
  function yarnBall(size, ang, withTail) {
    return make(size, size, function (x, w) {
      const r = w / 2 - 1;
      x.translate(w / 2, w / 2);
      x.fillStyle = '#0000';
      const g = x.createRadialGradient(-r * 0.35, -r * 0.4, 1, 0, 0, r);
      g.addColorStop(0, '#ff8a90'); g.addColorStop(0.6, '#e03a48'); g.addColorStop(1, '#8a1626');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
      x.save(); x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.clip(); x.rotate(ang);
      x.strokeStyle = 'rgba(255,200,205,0.65)'; x.lineWidth = 1;
      for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(0, 0, r * 0.95, r * (0.25 + 0.2 * Math.abs(i)) , i * 0.5, 0, Math.PI * 2); x.stroke(); }
      x.strokeStyle = 'rgba(100,10,25,0.5)';
      for (let i = -1; i <= 1; i += 2) { x.beginPath(); x.arc(i * r * 0.2, 0, r * 0.7, 0.4, 2.6); x.stroke(); }
      x.restore();
      x.strokeStyle = '#5c0c1c'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke();
      if (withTail) {
        x.strokeStyle = '#e03a48'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(r * 0.7, r * 0.7);
        x.bezierCurveTo(r * 1.1, r * 1.1, r * 0.3, r * 1.2, r * 0.8, r * 1.5); x.stroke();
      }
      x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(-r * 0.4, -r * 0.45, r * 0.2, 0, Math.PI * 2); x.fill();
    });
  }
  function coinFrames() {
    const out = [];
    [9, 6, 3, 6].forEach(function (rx) {
      out.push(make(32, 32, function (x) {
        x.fillStyle = hgrad(x, 16 - rx, 16 + rx, ['#a86a00', '#ffd83a', '#fff7a8', '#ffc21e', '#a86a00']);
        ell(x, 16, 16, rx, 11); x.fill();
        x.strokeStyle = '#7a4a00'; x.lineWidth = 1.2; x.stroke();
        if (rx > 4) {
          x.strokeStyle = 'rgba(160,100,0,0.7)'; x.lineWidth = 1; ell(x, 16, 16, rx - 3, 8); x.stroke();
          x.fillStyle = '#b87800'; x.fillRect(15, 11, 2, 10);
          x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(16 - rx + 3, 9, 2, 3);
        }
      }));
    });
    return out;
  }

  // ---- Cardboard box ----
  function boxSprites() {
    const BW = 40, BH = 40;     // drawn at (tile x - 2, tile y - 4) in logical units
    function body(x, closed) {
      const by = closed ? 4 : 14;
      x.fillStyle = vgrad(x, by, 36, ['#e8b878', '#c8904c', '#a06c34']);
      rrect(x, 3, by, 34, 36 - by, 2); x.fill();
      x.strokeStyle = '#6c4620'; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = 'rgba(255,230,180,0.55)'; x.fillRect(4, by + 1, 32, 1);
      x.fillStyle = 'rgba(90,50,16,0.35)'; x.fillRect(4, 34, 32, 2);
      // tape and label
      x.fillStyle = '#d8b878'; x.fillRect(17, by, 6, closed ? 32 : 22);
      x.strokeStyle = 'rgba(100,60,20,0.5)'; x.lineWidth = 1; x.strokeRect(17.5, by + 0.5, 5, closed ? 31 : 21);
      x.fillStyle = '#f4ece0'; x.fillRect(26, closed ? 20 : 24, 8, 7);
      x.fillStyle = '#6c4620'; x.fillRect(27, closed ? 22 : 26, 6, 1); x.fillRect(27, closed ? 24 : 28, 4, 1);
      // corrugation
      x.strokeStyle = 'rgba(120,76,30,0.25)';
      for (let yy = by + 5; yy < 33; yy += 4) { x.beginPath(); x.moveTo(5, yy); x.lineTo(15, yy); x.stroke(); }
    }
    return {
      back: make(BW, BH, function (x) {
        x.fillStyle = '#3a2410'; rrect(x, 4, 12, 32, 22, 2); x.fill();                 // dark interior
        x.fillStyle = '#7a5428'; tri(x, 3, 14, 0, 4, 12, 12); x.fill();                  // open flaps leaning out
        x.fillStyle = '#b08040'; tri(x, 37, 14, 40, 4, 28, 12); x.fill();
        x.strokeStyle = '#6c4620'; x.lineWidth = 1; x.stroke();
      }),
      front: make(BW, BH, function (x) { body(x, false); }),
      mid: make(BW, BH, function (x) {                                                  // flaps folding in
        body(x, false);
        x.fillStyle = '#e0b070'; x.strokeStyle = '#6c4620'; x.lineWidth = 1;
        tri(x, 3, 14, 5, 9, 20, 13); x.fill(); x.stroke();
        tri(x, 37, 14, 35, 9, 20, 13); x.fill(); x.stroke();
      }),
      closed: make(BW, BH, function (x) {
        body(x, true);
        x.fillStyle = 'rgba(60,30,10,0.35)'; x.fillRect(19, 4, 2, 32);
      })
    };
  }

  // ---- Enemies (32x32 cells, drawn into a 16x16 logical tile) ----
  function legsAt(x, f, col, y) {
    x.fillStyle = col;
    ell(x, f ? 10 : 8, y, 5, 3); x.fill(); ell(x, f ? 22 : 24, y, 5, 3); x.fill();
  }
  function walkerFrame(f) {
    return make(32, 32, function (x) {
      legsAt(x, f, '#2a1408', 28);
      x.fillStyle = vgrad(x, 4, 28, ['#d88a48', '#a85a24', '#6a3210']);
      x.beginPath(); x.moveTo(2, 24); x.quadraticCurveTo(1, 4, 16, 3); x.quadraticCurveTo(31, 4, 30, 24); x.closePath(); x.fill();
      x.strokeStyle = '#3c1c08'; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = '#f0c498'; rrect(x, 8, 19, 16, 8, 3); x.fill();
      x.fillStyle = 'rgba(255,220,180,0.45)'; ell(x, 11, 9, 5, 3); x.fill();
      x.fillStyle = '#fff'; ell(x, 11, 15, 4, 4.5); x.fill(); ell(x, 21, 15, 4, 4.5); x.fill();
      x.fillStyle = '#101010'; ell(x, 12.5, 16, 1.8, 2.4); x.fill(); ell(x, 19.5, 16, 1.8, 2.4); x.fill();
      x.strokeStyle = '#2a1004'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(6, 8); x.lineTo(14, 12); x.moveTo(26, 8); x.lineTo(18, 12); x.stroke();
    });
  }
  function walkerFlat() {
    return make(32, 32, function (x) {
      x.fillStyle = vgrad(x, 22, 30, ['#c07838', '#6a3210']);
      ell(x, 16, 27, 14, 4); x.fill();
      x.strokeStyle = '#3c1c08'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#fff'; ell(x, 11, 26, 3, 1.6); x.fill(); ell(x, 21, 26, 3, 1.6); x.fill();
    });
  }
  function spikyFrame(f) {
    return make(32, 32, function (x) {
      legsAt(x, f, '#202428', 28);
      x.fillStyle = vgrad(x, 8, 28, ['#c0c8d4', '#7c8694', '#444c58']);
      ell(x, 16, 19, 13, 10); x.fill();
      x.fillStyle = vgrad(x, 0, 12, ['#f0f4f8', '#9aa4b2']);
      for (let i = 0; i < 5; i++) { const sx = 5 + i * 5.5; tri(x, sx - 3, 12, sx, 0 + (i % 2) * 2, sx + 3, 12); x.fill(); }
      x.strokeStyle = '#2a3038'; x.lineWidth = 1; ell(x, 16, 19, 13, 10); x.stroke();
      x.fillStyle = '#fff'; ell(x, 11, 17, 3.5, 3.5); x.fill(); ell(x, 21, 17, 3.5, 3.5); x.fill();
      x.fillStyle = '#d82828'; ell(x, 12, 18, 1.8, 2); x.fill(); ell(x, 20, 18, 1.8, 2); x.fill();
      x.strokeStyle = '#101418'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(6, 12); x.lineTo(13, 15); x.moveTo(26, 12); x.lineTo(19, 15); x.stroke();
      x.fillStyle = '#d83030'; tri(x, 12, 23, 20, 23, 16, 27); x.fill();
    });
  }
  function batFrame(f) {
    return make(32, 32, function (x) {
      const up = f === 0;
      x.fillStyle = vgrad(x, 4, 24, ['#a068e0', '#6a30a8', '#3a1668']);
      x.strokeStyle = '#1c0838'; x.lineWidth = 1;
      [-1, 1].forEach(function (s) {
        const cx = 16, tipY = up ? 4 : 22, midY = up ? 14 : 24;
        x.beginPath(); x.moveTo(cx + s * 4, 14);
        x.lineTo(cx + s * 15, tipY); x.quadraticCurveTo(cx + s * 12, midY, cx + s * 10, midY + 1);
        x.quadraticCurveTo(cx + s * 8, midY + 4, cx + s * 6, midY + 2);
        x.quadraticCurveTo(cx + s * 4, midY + 5, cx + s * 3, 21); x.closePath(); x.fill(); x.stroke();
      });
      x.fillStyle = vgrad(x, 8, 26, ['#8a4cc8', '#4a2086']); ell(x, 16, 17, 6, 7); x.fill(); x.stroke();
      tri(x, 11, 12, 11, 5, 15, 11); x.fill(); x.stroke(); tri(x, 21, 12, 21, 5, 17, 11); x.fill(); x.stroke();
      x.fillStyle = '#ffec60'; ell(x, 13.5, 16, 1.9, 2.2); x.fill(); ell(x, 18.5, 16, 1.9, 2.2); x.fill();
      x.fillStyle = '#e82828'; x.fillRect(13, 16, 1, 2); x.fillRect(18, 16, 1, 2);
      x.fillStyle = '#fff'; tri(x, 13, 21, 15, 21, 14, 24); x.fill(); tri(x, 17, 21, 19, 21, 18, 24); x.fill();
    });
  }

  // ---- Tiles (32x32 cells) ----
  function dirtTile() {
    return make(32, 32, function (x) {
      const r = noise(7);
      x.fillStyle = vgrad(x, 0, 32, ['#b66c34', '#a65e2c', '#8c4a20']); x.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 40; i++) {
        x.fillStyle = r() < 0.5 ? 'rgba(80,40,10,0.35)' : 'rgba(230,170,100,0.3)';
        x.fillRect((r() * 30) | 0, (r() * 30) | 0, 2 + ((r() * 2) | 0), 1 + ((r() * 2) | 0));
      }
      for (let i = 0; i < 5; i++) {
        const px = 3 + ((r() * 24) | 0), py = 4 + ((r() * 22) | 0);
        x.fillStyle = '#6a4a38'; ell(x, px, py, 2.5, 2); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(px - 1, py - 1, 2, 1);
      }
      x.fillStyle = 'rgba(60,28,6,0.5)'; x.fillRect(0, 31, 32, 1); x.fillRect(31, 0, 1, 32);
    });
  }
  function grassTile() {
    const c = dirtTile(), x = c.getContext('2d'), r = noise(21);
    x.fillStyle = vgrad(x, 0, 11, ['#8cf060', '#48c038', '#2c9028']); x.fillRect(0, 0, 32, 10);
    x.fillStyle = '#e0ff90'; x.fillRect(0, 0, 32, 1);
    x.fillStyle = '#2c9028';
    for (let i = 0; i < 32; i += 2) {
      const h = 3 + ((r() * 4) | 0);
      tri(x, i, 9, i + 1, 9 + h, i + 2, 9); x.fill();
    }
    x.fillStyle = '#6ad048';
    for (let i = 0; i < 8; i++) x.fillRect((r() * 30) | 0, 2 + ((r() * 6) | 0), 1, 3);
    x.fillStyle = 'rgba(20,70,20,0.5)'; x.fillRect(0, 9, 32, 1);
    return c;
  }
  function brickTile() {
    return make(32, 32, function (x) {
      const r = noise(33);
      x.fillStyle = '#e0643a'; x.fillRect(0, 0, 32, 32);
      const rows = [[0, 0], [16, 8]];
      rows.forEach(function (row, ri) {
        const y0 = row[0];
        for (let bx = -16 + (ri ? 8 : 0); bx < 32; bx += 16) {
          const x0 = Math.max(0, bx), x1 = Math.min(32, bx + 16);
          x.fillStyle = vgrad(x, y0, y0 + 16, ['#f0885a', '#d85a30', '#a83a1c']); x.fillRect(x0 + 1, y0 + 1, x1 - x0 - 1, 14);
          x.fillStyle = 'rgba(255,220,190,0.6)'; x.fillRect(x0 + 1, y0 + 1, x1 - x0 - 1, 1);
          x.fillStyle = 'rgba(80,16,4,0.35)'; x.fillRect(x0 + 1, y0 + 14, x1 - x0 - 1, 1);
          for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(70,20,8,0.25)'; x.fillRect(x0 + 2 + ((r() * 11) | 0), y0 + 3 + ((r() * 9) | 0), 2, 1); }
        }
      });
      x.fillStyle = '#5c2010';
      x.fillRect(0, 0, 32, 1); x.fillRect(0, 15, 32, 1); x.fillRect(0, 31, 32, 1);
      x.fillRect(15, 1, 1, 14); x.fillRect(7, 16, 1, 15); x.fillRect(23, 16, 1, 15); x.fillRect(31, 1, 1, 14); x.fillRect(0, 1, 1, 14);
    });
  }

  // ---- Backdrop: 3 parallax layers per theme, clouds, stars ----
  function cloud(w) {
    return make(w * 2 + 48, 56, function (x, tw) {
      const cw = w * 2; x.translate(24, 0);
      x.fillStyle = 'rgba(255,255,255,0.95)';
      [[0.2, 38, 14], [0.4, 30, 18], [0.6, 28, 20], [0.8, 38, 14], [0.5, 40, 12]].forEach(function (b) {
        ell(x, cw * b[0] + 4, b[1], b[2] * 1.25, b[2]); x.fill();
      });
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = vgrad(x, 30, 54, ['rgba(255,255,255,0)', 'rgba(160,190,235,0.8)']);
      x.fillRect(-24, 30, tw, 26);
    });
  }
  function stars() {
    return make(512, 288, function (x) {
      const r = noise(99);
      for (let i = 0; i < 110; i++) {
        const big = r() < 0.12;
        x.fillStyle = r() < 0.3 ? '#ffe880' : '#ffffff'; x.globalAlpha = 0.5 + r() * 0.5;
        const sx = (r() * 512) | 0, sy = (r() * 190) | 0;
        x.fillRect(sx, sy, big ? 2 : 1, big ? 2 : 1);
        if (big) { x.fillRect(sx - 1, sy, 4, 1); x.fillRect(sx, sy - 1, 1, 4); }
      }
      x.globalAlpha = 1;
      x.fillStyle = vgrad(x, 20, 70, ['#fffbe0', '#e8e4b0']); ell(x, 420, 46, 20, 20); x.fill();
      x.fillStyle = 'rgba(160,160,120,0.35)'; ell(x, 413, 40, 5, 5); x.fill(); ell(x, 428, 54, 4, 4); x.fill(); ell(x, 424, 38, 3, 3); x.fill();
      x.fillStyle = 'rgba(255,255,230,0.12)'; ell(x, 420, 46, 32, 32); x.fill();
    });
  }
  // Periodic mountain ridge (width 512 hi-res) with lit and shaded faces, snow caps or skyline.
  function farLayer(th) {
    const W = 512, H = 214;
    return make(W, H, function (x) {
      const f = th.far, r = noise(5);
      if (th.skyline) {
        let bx = 0;
        while (bx < W) {
          const bw = Math.min(W - bx, 26 + ((r() * 30) | 0)), bh = 50 + ((r() * 90) | 0), top = H - 60 - bh;
          x.fillStyle = hgrad(x, bx, bx + bw, [f.dark, f.base]); x.fillRect(bx, top, bw, H - top);
          x.fillStyle = f.light; x.fillRect(bx, top, bw, 2);
          if (r() < 0.4) { x.fillStyle = f.dark; x.fillRect(bx + bw / 2 - 1, top - 10, 2, 10); }
          for (let wy = top + 8; wy < H - 66; wy += 10) for (let wx = bx + 4; wx < bx + bw - 5; wx += 8) {
            if (r() < 0.45) { x.fillStyle = r() < 0.7 ? '#ffd870' : '#8ac8ff'; x.fillRect(wx, wy, 3, 4); }
          }
          bx += bw + (r() * 4 | 0);
        }
      } else {
        function hAt(i) {
          const a = Math.abs(Math.sin(i * Math.PI * 3 / W + 0.4));
          return 34 + 92 * (1 - a) * (0.72 + 0.28 * Math.sin(i * Math.PI * 4 / W + 1)) ;
        }
        for (let i = 0; i < W; i++) {
          const h = hAt(i), top = H - 60 - h, lit = hAt((i + 1) % W) < h;
          x.fillStyle = lit ? f.light : f.base; x.fillRect(i, top, 1, H - top);
          if (h > 112) { x.fillStyle = lit ? f.snow : f.snowShade; x.fillRect(i, top, 1, Math.min(14, (h - 106) * 1.5)); }
        }
      }
      x.fillStyle = vgrad(x, H - 110, H, ['rgba(0,0,0,0)', th.haze]); x.fillRect(0, H - 110, W, 110);
    });
  }
  function midLayer(th) {
    const W = 384, H = 148;
    return make(W, H, function (x) {
      const m = th.mid;
      for (let i = 0; i < W; i++) {
        const top = 28 + 44 * (0.5 + 0.5 * Math.sin(i * Math.PI * 4 / W + 0.5)) * (0.75 + 0.25 * Math.sin(i * Math.PI * 6 / W));
        x.fillStyle = vgrad(x, top, H, [m[0], m[1]]); x.fillRect(i, top, 1, H - top);
        x.fillStyle = m[2]; x.fillRect(i, top, 1, 2);
      }
      const r = noise(11);
      for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect((r() * W) | 0, 50 + ((r() * 90) | 0), 5, 1); }
    });
  }
  function nearLayer(th) {
    const W = 320, H = 120;
    return make(W, H, function (x) {
      const n = th.near, r = noise(17);
      function bush(bx, by, s) {
        [[-1, 0.2], [0, -0.2], [1, 0.2]].forEach(function (b) {
          x.fillStyle = vgrad(x, by - 16 * s, by, [n[1], n[0]]);
          ell(x, bx + b[0] * 11 * s, by - 8 * s + b[1] * 6, 12 * s, 10 * s); x.fill();
        });
      }
      function tree(tx, s) {
        const base = 70;
        x.fillStyle = n[2]; x.fillRect(tx - 2 * s, base - 30 * s, 4 * s, 30 * s + 50);
        [[0, -40, 17], [-10, -30, 13], [10, -30, 13]].forEach(function (c) {
          x.fillStyle = vgrad(x, base + (c[1] - 18) * s, base + (c[1] + 18) * s, [n[1], n[0]]);
          ell(x, tx + c[0] * s, base + c[1] * s, c[2] * s, c[2] * s * 0.9); x.fill();
        });
      }
      [[30, 1], [150, 1.2], [250, 0.9]].forEach(function (t) {
        [-W, 0, W].forEach(function (o) { tree(t[0] + o, t[1]); });
      });
      for (let i = 0; i < 6; i++) {
        const bx = 20 + i * 55 + ((r() * 14) | 0);
        [-W, 0, W].forEach(function (o) { bush(bx + o, 82 + ((r() * 6) | 0), 0.8 + r() * 0.5); });
      }
      x.fillStyle = vgrad(x, 76, H, [n[0], n[0]]); x.fillRect(0, 84, W, H - 84);
      x.fillStyle = n[1]; x.fillRect(0, 84, W, 2);
    });
  }

  const themes = {
    day: {
      sky: ['#3f86e8', '#b8e0ff'], clouds: true, haze: 'rgba(184,224,255,0.75)',
      far: { base: '#5a7aa8', light: '#7a9ccc', snow: '#ffffff', snowShade: '#c4d4ec' },
      mid: ['#52b848', '#2c8a38', '#8ae070'], near: ['#1f7a2c', '#3ca83c', '#5a3818']
    },
    sunset: {
      sky: ['#3c2a82', '#ffa860'], clouds: true, haze: 'rgba(255,168,96,0.7)',
      far: { base: '#7a3a78', light: '#b85a82', snow: '#ffd0a0', snowShade: '#d89080' },
      mid: ['#8a3a68', '#4a2060', '#d86a78'], near: ['#2c1848', '#5a2c70', '#2a1030']
    },
    night: {
      sky: ['#04041a', '#26286a'], clouds: false, skyline: true, haze: 'rgba(38,40,106,0.8)',
      far: { base: '#20244e', dark: '#141838', light: '#3a4080' },
      mid: ['#262a60', '#14183c', '#4a52a0'], near: ['#0c0e28', '#1a1e48', '#080a1c']
    }
  };

  let built = null;
  function build() {
    if (built) return built;
    const t = {
      scale: SCALE,
      player: { small: catSet(0), big: catSet(16) },
      walker: [walkerFrame(0), walkerFrame(1)], walkerFlat: walkerFlat(),
      spiky: [spikyFrame(0), spikyFrame(1)], bat: [batFrame(0), batFrame(1)],
      dirt: dirtTile(), grass: grassTile(), brick: brickTile(), coin: coinFrames(),
      fish: fishSprite(), bell: bellSprite(), yarnItem: yarnBall(32, 0.3, true),
      yarn: [0, 0.8, 1.6, 2.4].map(function (a) { return yarnBall(18, a, false); }),
      box: boxSprites(),
      clouds: [cloud(52), cloud(34), cloud(42)],
      layers: {}, stars: stars(), themes: themes
    };
    Object.keys(themes).forEach(function (k) {
      t.layers[k] = { far: farLayer(themes[k]), mid: midLayer(themes[k]), near: nearLayer(themes[k]) };
    });
    built = t;
    return t;
  }

  return { build: build, SCALE: SCALE, CAT_W: CAT_W };
})();
