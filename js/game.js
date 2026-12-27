// Game loop, entities, camera, HUD and state machine.
(function () {
  const W = 256, H = 144, T = Physics.C.TILE, STEP = 1000 / 60, S = Sprites.SCALE;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const spr = Sprites.build();
  // Sprites are authored at 2x; draw them at logical size on the 2x canvas.
  function blit(img, x, y) { ctx.drawImage(img, x, y, img.width / S, img.height / S); }

  // states: title, play, dying, gameover, complete, win
  let mode = 'title', paused = false;
  let levelIndex = 0, lives = 3, score = 0, coins = 0;
  let level, grid, player, enemies, camX, tick = 0, timer = 0;
  let pu, yarns = [], items = [];
  const BIG_H = 22, SMALL_H = 14;

  function solid(tx, ty) {
    if (tx < 0 || tx >= level.width) return true;     // invisible side walls
    if (ty < 0 || ty >= level.height) return false;   // open top and pits
    return Levels.isSolidChar(grid[ty][tx]);
  }

  function loadLevel(i) {
    levelIndex = i;
    level = Levels.parse(Levels.levels[i].rows);
    grid = level.grid;
    const ph = pu.big ? BIG_H : SMALL_H;
    player = Physics.createBody(level.start.tx * T + 3, (level.start.ty + 1) * T - ph, 10, ph);
    player.dead = false;
    yarns = []; Input.consumeThrow();
    items = level.items.map(function (it) { return { type: it.type, x: it.tx * T, y: it.ty * T, taken: false }; });
    enemies = level.enemies.map(function (e) {
      const b = Physics.createBody(e.tx * T + 2, e.ty * T + 2, 12, 12);
      b.type = e.type; b.alive = true; b.squash = 0; b.dir = -1; b.baseY = b.y; b.originX = b.x; b.active = false;
      if (e.type === 'b') { b.h = 10; b.w = 12; }
      return b;
    });
    camX = 0; timer = 0;
  }

  function newGame() { lives = 3; score = 0; coins = 0; pu = Powerups.createState(); loadLevel(0); mode = 'play'; }

  function kill() {
    if (player.dead) return;
    player.dead = true; player.vy = -4.5; player.vx = 0; timer = 0;
    mode = 'dying'; lives--;
    GameAudio.play('hurt');
  }

  function updateEnemy(e) {
    if (!e.alive) { e.squash++; return; }
    if (!e.active) { if (Math.abs(e.x - (camX + W / 2)) < W) e.active = true; else return; }
    if (e.type === 'b') {
      e.x += e.dir * 0.5;
      if (Math.abs(e.x - e.originX) > 36) e.dir = -e.dir;
      e.y = e.baseY + Math.sin(tick / 20) * 12;
      return;
    }
    const speed = e.type === 's' ? 0.3 : 0.45;
    e.vx = e.dir * speed;
    e.vy = Math.min(e.vy + Physics.C.GRAVITY, Physics.C.MAX_FALL);
    e.onGround = false;
    const hit = Physics.moveX(e, e.vx, solid);
    Physics.moveY(e, e.vy, solid);
    if (hit) e.dir = -e.dir;
    else if (e.onGround) {
      // turn around at ledges so walkers stay on their platform
      const ax = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
      if (!solid(Math.floor(ax / T), Math.floor((e.y + e.h + 1) / T))) e.dir = -e.dir;
    }
    if (e.y > H + 40) e.alive = false;
  }

  function collectCoins() {
    const x0 = Math.floor(player.x / T), x1 = Math.floor((player.x + player.w - 1) / T);
    const y0 = Math.floor(player.y / T), y1 = Math.floor((player.y + player.h - 1) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (grid[ty] && grid[ty][tx] === 'o') { grid[ty][tx] = '.'; coins++; score += 100; GameAudio.play('coin'); }
    }
  }

  function collectItems() {
    items.forEach(function (it) {
      if (it.taken) return;
      if (!Physics.overlap(player, { x: it.x + 2, y: it.y + 2, w: 12, h: 12 })) return;
      it.taken = true; score += 500;
      Powerups.collect(pu, it.type);
      GameAudio.play(it.type === 'bell' ? 'shield' : 'powerup');
    });
  }

  function syncSize() {
    if (pu.big || pu.pendingGrow) {
      // big only counts once the body really grew; a ceiling keeps the fish pending and growth is retried
      Powerups.settleGrowth(pu, player.h === BIG_H || Physics.resize(player, BIG_H, solid));
    } else if (player.h !== SMALL_H) Physics.resize(player, SMALL_H, solid);
  }

  function throwYarn() {
    if (!Powerups.canThrow(pu, yarns.length)) return;
    Powerups.startThrow(pu);
    yarns.push(Powerups.createYarn(player.x + player.w / 2 - 3 + player.facing * 6, player.y + player.h / 2 - 3, player.facing));
    GameAudio.play('throw');
  }

  function updateYarns() {
    yarns.forEach(function (y) {
      Powerups.updateYarn(y, solid);
      if (y.bounced) GameAudio.play('bounce');
      if (y.x < camX - 40 || y.x > camX + W + 40) y.dead = true;
      if (y.dead) return;
      enemies.forEach(function (e) {
        if (y.dead || !e.alive || !e.active || !Physics.overlap(y, e)) return;
        e.alive = false; e.squash = 0; y.dead = true;
        score += 200; GameAudio.play('stomp');
      });
    });
    yarns = yarns.filter(function (y) { return !y.dead; });
  }

  function enterBox() {
    mode = 'complete'; timer = 0; score += 500; GameAudio.play('win');
    player.vx = 0; player.entering = true;
  }

  function update() {
    tick++;
    if (mode === 'play') {
      const ev = Physics.step(player, Input.state, solid);
      if (ev.jumped) GameAudio.play('jump');
      const wasShield = Powerups.isShielded(pu);
      Powerups.tick(pu);
      if (wasShield && !Powerups.isShielded(pu)) GameAudio.play('shieldEnd');
      const wantThrow = Input.consumeThrow() && pu.hasYarn;   // a tap latched before a yarn pickup is dropped
      collectCoins(); collectItems(); syncSize();
      if (wantThrow) throwYarn();
      enemies.forEach(updateEnemy);
      updateYarns();
      enemies.forEach(function (e) {
        if (!e.alive || !e.active || mode !== 'play') return;
        if (!Physics.overlap(player, e)) return;
        const stompable = e.type !== 's';
        if (stompable && player.vy > 0 && (player.y + player.h) - e.y < 9) {
          e.alive = false; e.squash = 0;
          player.vy = Input.state.jump ? -5 : -3.4;
          score += 200; GameAudio.play('stomp');
        } else {
          const r = Powerups.hit(pu);
          if (r === 'dead') kill();
          else if (r === 'shrink') { GameAudio.play('hurt'); syncSize(); }
        }
      });
      if (player.y > H + 16) kill();
      if (mode === 'play' && Math.abs(player.x + player.w / 2 - (level.box.tx * T + T / 2)) < 6 &&
          player.y + player.h > level.box.ty * T && player.y < (level.box.ty + 1) * T) enterBox();
    } else if (mode === 'dying') {
      timer++;
      player.vy = Math.min(player.vy + Physics.C.GRAVITY, Physics.C.MAX_FALL);
      player.y += player.vy;
      if (timer > 90) {
        if (lives <= 0) { mode = 'gameover'; GameAudio.play('gameover'); } else { pu = Powerups.createState(); loadLevel(levelIndex); mode = 'play'; }
      }
    } else if (mode === 'complete') {
      timer++;
      if (player.entering && timer < 30) {
        const bx = level.box.tx * T + T / 2;
        player.x += (bx - (player.x + player.w / 2)) * 0.15;
      }
      player.vx *= 0.9;
      player.vy = Math.min(player.vy + Physics.C.GRAVITY, Physics.C.MAX_FALL);
      player.onGround = false;
      Physics.moveY(player, player.vy, solid);
    }
    const target = player.x + player.w / 2 - W / 2;
    camX += (target - camX) * 0.15;
    camX = Math.max(0, Math.min(camX, level.width * T - W));
  }

  // ---- Rendering ----
  function tileLayer(img, speed, y) {
    const lw = img.width / S, off = -Math.floor(camX * speed) % lw;
    for (let x = off - lw; x < W; x += lw) if (x + lw > 0) blit(img, x, y);
  }

  function drawBackdrop() {
    const key = Levels.levels[levelIndex].theme, th = spr.themes[key], L = spr.layers[key];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!th.clouds) {
      const sx = -Math.floor(camX * 0.05) % W;
      for (let x = sx - W; x < W; x += W) blit(spr.stars, x, 0);
    }
    tileLayer(L.far, 0.2, 37);
    if (th.clouds) {
      for (let i = 0; i < 6; i++) {
        const c = spr.clouds[i % 3], span = 340;
        const x = ((i * 130 - camX * 0.12) % span + span) % span - 60;
        blit(c, Math.floor(x), 6 + (i * 17) % 38);
      }
    }
    tileLayer(L.mid, 0.4, 70);
    tileLayer(L.near, 0.65, 84);
  }

  function drawTiles() {
    const x0 = Math.floor(camX / T), x1 = x0 + Math.ceil(W / T) + 1;
    const cx = Math.floor(camX), frame = Math.floor(tick / 8) % 4;
    for (let ty = 0; ty < level.height; ty++) for (let tx = x0; tx <= x1 && tx < level.width; tx++) {
      const c = grid[ty][tx], px = tx * T - cx, py = ty * T;
      if (c === '#') blit(ty > 0 && grid[ty - 1][tx] === '#' ? spr.dirt : spr.grass, px, py);
      else if (c === 'B') blit(spr.brick, px, py);
      else if (c === 'o') blit(spr.coin[frame], px, py + Math.round(Math.sin(tick / 12 + tx) * 1));
    }
  }

  // Cardboard box goal. back: interior and open flaps; front: front panel (flaps fold in, then lid closes).
  function drawBox(front) {
    const bx = level.box.tx * T - Math.floor(camX), by = level.box.ty * T;
    if (bx < -T * 2 || bx > W) return;
    const stage = mode === 'complete' && player.entering ? (timer >= 30 ? 2 : timer >= 20 ? 1 : 0) : 0;
    if (!front) { if (stage === 0) blit(spr.box.back, bx - 2, by - 4); return; }
    blit(stage === 2 ? spr.box.closed : stage === 1 ? spr.box.mid : spr.box.front, bx - 2, by - 4);
  }

  function drawEnemies() {
    const cx = Math.floor(camX);
    const f = Math.floor(tick / 10) % 2;
    enemies.forEach(function (e) {
      const px = Math.floor(e.x) - cx - 2, py = Math.floor(e.y) - 2 - (e.type === 'b' ? 0 : 0);
      if (px < -20 || px > W + 20) return;
      if (!e.alive) {
        if (e.type === 'e' && e.squash < 30) blit(spr.walkerFlat, px, py);
        return;
      }
      if (e.type === 'e') blit(spr.walker[f], px, py);
      else if (e.type === 's') blit(spr.spiky[f], px, py + 1);
      else blit(spr.bat[f], px, py - 2);
    });
  }

  // Black cat, upright. Sprite is 20 logical px wide with the feet on the hitbox bottom.
  function catFrame() {
    const set = pu.big ? spr.player.big : spr.player.small;
    if (mode === 'dying' || pu.hurtFrames > 60) return set.hurt[0];
    if (mode === 'complete' && player.entering) return set.crouch[0];
    if (!player.onGround) return set.jump[0];
    if (Math.abs(player.vx) > 0.2) return set.walk[Math.floor(tick / (Input.state.run ? 4 : 6)) % 4];
    const i = Math.floor(tick / 40) % 2;
    return tick % 240 > 228 ? set.blink[0] : set.idle[i];
  }

  function drawPlayer() {
    if (mode === 'complete' && player.entering && timer >= 30) return;
    if (pu.hurtFrames > 0 && pu.hurtFrames <= 60 && Math.floor(tick / 3) % 2) return;
    const cx = Math.floor(camX), h = player.h;
    const x = Math.floor(player.x) - cx, y = Math.floor(player.y);
    const img = catFrame(), pair = player.facing > 0 ? 0 : 1;
    const iw = img[pair].width / S, ih = img[pair].height / S;
    ctx.save();
    if (mode === 'complete' && player.entering) {
      const s = Math.max(0.1, 1 - timer / 30);
      ctx.translate(x + player.w / 2, y + h); ctx.scale(s, s); ctx.translate(-(x + player.w / 2), -(y + h));
    }
    blit(img[pair], Math.round(x + player.w / 2 - iw / 2), y + h - ih);
    ctx.restore();
    if (Powerups.isShielded(pu) && !(pu.shieldFrames < 120 && Math.floor(tick / 5) % 2)) {
      const ax = x + player.w / 2, ay = y + h / 2 - 1, rx = 15, ry = h / 2 + 8, pulse = 1 + Math.sin(tick / 8) * 0.04;
      const g = ctx.createRadialGradient(ax, ay, ry * 0.4, ax, ay, ry * pulse);
      g.addColorStop(0, 'rgba(120,220,255,0.05)'); g.addColorStop(0.8, 'rgba(120,220,255,0.22)'); g.addColorStop(1, 'rgba(200,245,255,0.6)');
      ctx.save(); ctx.translate(ax, ay); ctx.scale(rx / ry, 1); ctx.translate(-ax, -ay);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ax, ay, ry * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(220,250,255,0.9)'; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(ax - ry * 0.4, ay - ry * 0.55, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawItems() {
    const cx = Math.floor(camX);
    items.forEach(function (it) {
      if (it.taken) return;
      const x = it.x - cx, y = it.y + Math.round(Math.sin(tick / 15 + it.x) * 1.5);
      if (x < -16 || x > W) return;
      const glow = ctx.createRadialGradient(x + 8, y + 8, 1, x + 8, y + 8, 11);
      glow.addColorStop(0, 'rgba(255,255,200,0.35)'); glow.addColorStop(1, 'rgba(255,255,200,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 4, y - 4, 24, 24);
      blit(it.type === 'fish' ? spr.fish : it.type === 'bell' ? spr.bell : spr.yarnItem, x, y);
    });
  }

  function drawYarns() {
    const cx = Math.floor(camX);
    yarns.forEach(function (y) {
      const img = spr.yarn[Math.floor(tick / 3) % 4];
      blit(img, Math.floor(y.x) - cx + y.w / 2 - 4.5, Math.floor(y.y) + y.h / 2 - 4.5);
    });
  }

  function text(s, x, y, size, color, align) {
    ctx.font = 'bold ' + size + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#000'; ctx.fillText(s, x + 1, y + 1);
    ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  }

  function drawHUD() {
    text('SCORE ' + String(score).padStart(6, '0'), 8, 4, 8);
    text('COINS ' + coins, 8, 14, 8, '#fcd838');
    text('LIVES ' + Math.max(lives, 0), 108, 4, 8, '#ff8080');
    text('LV ' + (levelIndex + 1) + ' ' + Levels.levels[levelIndex].name, 108, 14, 8);
    const hx = 8;
    if (Powerups.isShielded(pu)) {
      const secs = Math.ceil(pu.shieldFrames / 60);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(hx, 25, 44, 6);
      ctx.fillStyle = pu.shieldFrames < 120 ? '#ff9040' : '#78dcff';
      ctx.fillRect(hx + 1, 26, Math.round(42 * pu.shieldFrames / Powerups.SHIELD_FRAMES), 4);
      text('BELL ' + secs + 's', hx + 48, 24, 8, '#78dcff');
    }
    if (pu.big) { text('BIG', 8, 34, 8, '#6fc3ff'); }
    if (pu.hasYarn) { text('YARN', 36, 34, 8, '#ff8090'); }
  }

  function banner(title, sub, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 40, W, 64);
    text(title, W / 2, 50, 18, color, 'center');
    text(sub, W / 2, 80, 8, '#fff', 'center');
  }

  function render() {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    drawBackdrop(); drawTiles(); drawItems(); drawBox(false); drawEnemies(); drawYarns(); drawPlayer(); drawBox(true); drawHUD();
    if (mode === 'gameover') banner('GAME OVER', 'Tap to try again', '#ff6060');
    else if (mode === 'complete' && timer > 40) {
      const last = levelIndex === Levels.levels.length - 1;
      banner('LEVEL CLEAR!', last ? 'Tap to finish' : 'Tap for next level', '#ffd34e');
    } else if (mode === 'win') banner('YOU WIN!', 'Score ' + score + '  Tap to play again', '#80ff80');
    else if (paused) banner('PAUSED', 'Tap pause to resume', '#fff');
  }

  // ---- Loop ----
  let last = 0, acc = 0, started = false;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    let dt = now - last; last = now;
    if (dt > 250) dt = 250;
    const yb = document.getElementById('yarnBtn');
    if (yb) yb.classList.toggle('dim', !pu.hasYarn);
    if (started && !paused) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) { update(); acc -= STEP; n++; }
      if (n === 5) acc = 0;
    }
    render();
  }

  function setPaused(p) {
    if (!started || mode === 'title') return;
    paused = p;
    Input.reset();
    Input.consumeThrow();
    if (p) { GameAudio.suspend(); } else { GameAudio.resume(); last = 0; acc = 0; }
  }

  function onAction() {
    if (!started || paused) return;
    if (mode === 'gameover') newGame();
    else if (mode === 'complete' && timer > 40) {
      if (levelIndex + 1 < Levels.levels.length) { loadLevel(levelIndex + 1); mode = 'play'; }
      else { mode = 'win'; }
    } else if (mode === 'win') newGame();
  }

  function begin() {
    GameAudio.init();            // inside the user gesture
    GameAudio.startMusic();
    document.getElementById('start').classList.add('hidden');
    started = true; newGame();
  }

  // ---- Wiring ----
  Input.init();
  Input.on('pause', function () { setPaused(!paused); });
  Input.on('action', onAction);
  pu = Powerups.createState();
  loadLevel(0);

  document.getElementById('startBtn').addEventListener('click', begin);
  canvas.addEventListener('pointerdown', onAction);
  document.getElementById('pauseBtn').addEventListener('click', function () { setPaused(!paused); });
  const muteBtn = document.getElementById('muteBtn');
  muteBtn.addEventListener('click', function () {
    GameAudio.init();
    GameAudio.setMuted(!GameAudio.isMuted());
    muteBtn.style.opacity = GameAudio.isMuted() ? '0.5' : '1';
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (started && mode !== 'title') setPaused(true); }
  });
  window.addEventListener('pagehide', function () { if (started) setPaused(true); });
  requestAnimationFrame(frame);
})();
