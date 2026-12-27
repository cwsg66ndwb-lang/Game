// Game loop, entities, camera, HUD and state machine.
(function () {
  const W = 256, H = 144, T = Physics.C.TILE, STEP = 1000 / 60;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const spr = Sprites.build();

  // states: title, play, dying, gameover, complete, win
  let mode = 'title', paused = false;
  let levelIndex = 0, lives = 3, score = 0, coins = 0;
  let level, grid, player, enemies, camX, tick = 0, timer = 0;
  let pu, yarns = [], items = [], prevThrow = false;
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
    yarns = [];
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
    const want = pu.big ? BIG_H : SMALL_H;
    if (player.h !== want) Physics.resize(player, want, solid);   // growth waits if a ceiling is in the way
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
      if (wasShield && !Powerups.isShielded(pu)) GameAudio.play('hurt');
      collectCoins(); collectItems(); syncSize();
      if (Input.state.throw && !prevThrow) throwYarn();
      prevThrow = Input.state.throw;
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
  function drawBackdrop() {
    const th = spr.themes[Levels.levels[levelIndex].theme];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!th.clouds) ctx.drawImage(spr.stars, 0, 0);
    const key = Levels.levels[levelIndex].theme;
    const far = spr.hills[key].far, near = spr.hills[key].near;
    const fo = -Math.floor(camX * 0.25) % 256;
    for (let x = fo - 256; x < W; x += 256) if (x + 256 > 0) ctx.drawImage(far, x, H - 90 - 32);
    const no = -Math.floor(camX * 0.5) % 192;
    for (let x = no - 192; x < W; x += 192) if (x + 192 > 0) ctx.drawImage(near, x, H - 60 - 16);
    if (th.clouds) {
      for (let i = 0; i < 6; i++) {
        const c = spr.clouds[i % 3], span = 340;
        let x = ((i * 130 - camX * 0.15) % span + span) % span - 60;
        ctx.drawImage(c, Math.floor(x), 8 + (i * 17) % 40);
      }
    }
  }

  function drawTiles() {
    const x0 = Math.floor(camX / T), x1 = x0 + Math.ceil(W / T) + 1;
    const cx = Math.floor(camX), frame = Math.floor(tick / 8) % 4;
    for (let ty = 0; ty < level.height; ty++) for (let tx = x0; tx <= x1 && tx < level.width; tx++) {
      const c = grid[ty][tx], px = tx * T - cx, py = ty * T;
      if (c === '#') ctx.drawImage(ty > 0 && grid[ty - 1][tx] === '#' ? spr.dirt : spr.grass, px, py);
      else if (c === 'B') ctx.drawImage(spr.brick, px, py);
      else if (c === 'o') ctx.drawImage(spr.coin[frame], px, py + Math.round(Math.sin(tick / 12 + tx) * 1));
    }
  }

  // Cardboard box goal. back: interior and open flaps; front: front panel and closed lid.
  function drawBox(front) {
    const bx = level.box.tx * T - Math.floor(camX), by = level.box.ty * T;
    if (bx < -T || bx > W) return;
    const closed = mode === 'complete' && timer >= 30;
    if (!front) {
      ctx.fillStyle = '#5a3a1c'; ctx.fillRect(bx + 1, by + 2, 14, 14);
      if (!closed) {
        ctx.fillStyle = '#c8934f';
        ctx.fillRect(bx - 1, by - 1, 5, 3); ctx.fillRect(bx + 12, by - 1, 5, 3);
      }
      return;
    }
    ctx.fillStyle = '#c8934f'; ctx.fillRect(bx + 1, by + (closed ? 1 : 7), 14, closed ? 15 : 9);
    ctx.fillStyle = '#a5733a'; ctx.fillRect(bx + 1, by + 15, 14, 1);
    ctx.fillStyle = '#e3b574'; ctx.fillRect(bx + 1, by + (closed ? 1 : 7), 14, 1);
    if (closed) { ctx.fillStyle = '#a5733a'; ctx.fillRect(bx + 7, by + 1, 2, 15); }
  }

  function drawEnemies() {
    const cx = Math.floor(camX);
    const f = Math.floor(tick / 10) % 2;
    enemies.forEach(function (e) {
      const px = Math.floor(e.x) - cx - 2, py = Math.floor(e.y) - 2 - (e.type === 'b' ? 0 : 0);
      if (px < -20 || px > W + 20) return;
      if (!e.alive) {
        if (e.type === 'e' && e.squash < 30) ctx.drawImage(spr.walkerFlat, px, py);
        return;
      }
      if (e.type === 'e') ctx.drawImage(spr.walker[f], px, py);
      else if (e.type === 's') ctx.drawImage(spr.spiky[f], px, py + 1);
      else ctx.drawImage(spr.bat[f], px, py - 2);
    });
  }

  // Placeholder black cat walking upright (FEAT-002 replaces with sprite art).
  function drawPlayer() {
    if (mode === 'complete' && player.entering && timer >= 30) return;
    if (pu.hurtFrames > 0 && Math.floor(tick / 3) % 2) return;
    const cx = Math.floor(camX), f = player.facing, h = player.h;
    const x = Math.floor(player.x) - cx, y = Math.floor(player.y);
    const walking = player.onGround && Math.abs(player.vx) > 0.2;
    const step = walking ? Math.floor(tick / 6) % 2 : 0;
    ctx.save();
    if (mode === 'complete' && player.entering) {
      const s = Math.max(0.1, 1 - timer / 30);
      ctx.translate(x + player.w / 2, y + h); ctx.scale(s, s); ctx.translate(-(x + player.w / 2), -(y + h));
    }
    const ink = '#15151c', rim = '#3a3a52';
    // body
    ctx.fillStyle = ink; ctx.fillRect(x + 1, y + 7, 8, h - 11);
    // head and ears
    ctx.fillRect(x, y + 1, 10, 7);
    ctx.fillRect(x, y - 1, 3, 3); ctx.fillRect(x + 7, y - 1, 3, 3);
    // legs
    ctx.fillRect(x + 1, y + h - 4, 3, 4 - (step ? 1 : 0)); ctx.fillRect(x + 6, y + h - 4, 3, 4 - (step ? 0 : 1));
    // tail
    ctx.fillRect(f > 0 ? x - 3 : x + 10, y + h - 9, 3, 2); ctx.fillRect(f > 0 ? x - 3 : x + 10, y + h - 12, 2, 4);
    // eyes
    ctx.fillStyle = '#ffe14a';
    ctx.fillRect(x + (f > 0 ? 5 : 2), y + 3, 2, 2); ctx.fillRect(x + (f > 0 ? 8 : 5) - (f > 0 ? 0 : 0), y + 3, 1, 2);
    ctx.fillStyle = rim; ctx.fillRect(x + 1, y + 7, 8, 1);
    // bell on collar when shielded
    if (Powerups.isShielded(pu)) { ctx.fillStyle = '#ffd34e'; ctx.fillRect(x + 4, y + 8, 3, 3); }
    ctx.restore();
    if (Powerups.isShielded(pu) && !(pu.shieldFrames < 120 && Math.floor(tick / 5) % 2)) {
      ctx.strokeStyle = 'rgba(120,220,255,0.85)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x + 5, y + h / 2, 10, h / 2 + 3, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(120,220,255,0.18)'; ctx.fill();
    }
  }

  function drawItems() {
    const cx = Math.floor(camX);
    items.forEach(function (it) {
      if (it.taken) return;
      const x = it.x - cx, y = it.y + Math.round(Math.sin(tick / 15 + it.x) * 1.5);
      if (x < -16 || x > W) return;
      if (it.type === 'fish') {
        ctx.fillStyle = '#6fc3ff'; ctx.fillRect(x + 3, y + 5, 9, 6); ctx.fillRect(x + 12, y + 4, 3, 8);
        ctx.fillStyle = '#000'; ctx.fillRect(x + 5, y + 7, 1, 1);
      } else if (it.type === 'bell') {
        ctx.fillStyle = '#ffd34e'; ctx.fillRect(x + 4, y + 3, 8, 8); ctx.fillRect(x + 3, y + 9, 10, 3);
        ctx.fillStyle = '#a07800'; ctx.fillRect(x + 7, y + 12, 2, 2);
      } else {
        ctx.fillStyle = '#e8404a'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffb0b0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 8, y + 8, 3, 0.5, 4); ctx.stroke();
      }
    });
  }

  function drawYarns() {
    const cx = Math.floor(camX);
    yarns.forEach(function (y) {
      const x = Math.floor(y.x) - cx + 3, yy = Math.floor(y.y) + 3;
      ctx.fillStyle = '#e8404a'; ctx.beginPath(); ctx.arc(x, yy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd0d0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, yy, 2, tick / 4, tick / 4 + 3); ctx.stroke();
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
