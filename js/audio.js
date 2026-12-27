// Web Audio chiptune SFX and simple music. The AudioContext is only created
// inside init(), which must be called from a user gesture handler.
const GameAudio = (function () {
  let ctx = null, master = null, muted = false, musicTimer = null, step = 0;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.25;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume();
  }

  function tone(freq, dur, type, opts) {
    if (!ctx || muted) return;
    opts = opts || {};
    const t0 = ctx.currentTime + (opts.delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t0 + dur);
    const vol = opts.vol || 0.5;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  const sfx = {
    jump: function () { tone(280, 0.18, 'square', { slideTo: 700 }); },
    coin: function () { tone(988, 0.07, 'square', { vol: 0.4 }); tone(1319, 0.2, 'square', { delay: 0.07, vol: 0.4 }); },
    stomp: function () { tone(300, 0.12, 'square', { slideTo: 80 }); },
    hurt: function () { tone(440, 0.5, 'sawtooth', { slideTo: 60 }); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.16, 'square', { delay: i * 0.12, vol: 0.4 }); }); },
    powerup: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.1, 'square', { delay: i * 0.06, vol: 0.4 }); }); },
    throw: function () { tone(500, 0.1, 'triangle', { slideTo: 900, vol: 0.4 }); },
    bounce: function () { tone(220, 0.06, 'triangle', { slideTo: 330, vol: 0.25 }); },
    shieldEnd: function () { tone(1500, 0.12, 'sine', { vol: 0.3 }); tone(1000, 0.12, 'sine', { delay: 0.1, vol: 0.25 }); tone(700, 0.25, 'sine', { delay: 0.2, vol: 0.2 }); },
    shield: function () { tone(1200, 0.08, 'sine', { vol: 0.4 }); tone(1800, 0.2, 'sine', { delay: 0.06, vol: 0.3 }); },
    gameover: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.3, 'triangle', { delay: i * 0.25 }); }); }
  };

  function play(name) { if (sfx[name]) sfx[name](); }

  const melody = [262, 0, 330, 0, 392, 0, 330, 0, 349, 0, 440, 0, 392, 0, 330, 0];
  const bass = [131, 131, 131, 131, 175, 175, 175, 175];
  function startMusic() {
    if (musicTimer || !ctx) return;
    musicTimer = setInterval(function () {
      if (muted || !ctx || ctx.state !== 'running') return;
      const m = melody[step % melody.length];
      if (m) tone(m, 0.16, 'square', { vol: 0.12 });
      if (step % 2 === 0) tone(bass[(step >> 1) % bass.length], 0.2, 'triangle', { vol: 0.25 });
      step++;
    }, 170);
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }

  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.25; }
  function isMuted() { return muted; }
  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { if (ctx && ctx.state !== 'running') ctx.resume(); }

  return { init: init, play: play, startMusic: startMusic, stopMusic: stopMusic, setMuted: setMuted, isMuted: isMuted, suspend: suspend, resume: resume };
})();
