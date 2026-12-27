// All the Foley follows the player's gestures. No downloads or timers are needed.
(() => {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx, master, noise, inflater;
  let muted = false, paused = false;

  function sync() {
    if (master) master.gain.setTargetAtTime(muted || paused ? 0 : .91, ctx.currentTime, .008);
  }
  function unlock() {
    if (!ctx && Context) {
      try { ctx = new Context({ latencyHint: 'interactive' }); }
      catch { return; }
      master = ctx.createGain();
      master.gain.value = muted || paused ? 0 : .91;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; ++i) samples[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state !== 'running' && !paused) ctx.resume().catch(() => {});
  }

  const active = () => ctx && !muted && !paused;
  const random = (a, b) => a + (b - a) * Math.random();

  // Small transients with an attack and exponential tails, scheduled on the audio clock.
  function play(src, out, t, length, volume, pan = 0, attack = .003) {
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + attack);
    amp.gain.exponentialRampToValueAtTime(.0001, t + length);
    out.connect(amp);
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      amp.connect(stereo).connect(master);
    } else amp.connect(master);
    src.start(t);
    src.stop(t + length + .005);
  }
  function bend(t, from, to, length, volume, pan, type = 'sine', attack) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length * .72);
    play(osc, osc, t, length, volume, pan, attack);
  }
  function air(t, from, to, length, volume, pan = 0, q = 1, attack) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.playbackRate.value = random(.86, 1.12);
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    src.connect(filter);
    play(src, filter, t, length, volume, pan, attack);
  }

  function inflate(t) {
    bend(t, 130, 275, .14, .17);
    air(t, 300, 2400, .2, .23);
    const hiss = ctx.createBufferSource(), resonator = ctx.createBiquadFilter();
    hiss.buffer = noise;
    hiss.loop = true;
    resonator.type = 'bandpass';
    resonator.Q.value = 2;
    const rubber = ctx.createOscillator(), flutter = ctx.createOscillator();
    const wobble = ctx.createGain(), pressure = ctx.createGain(), whistle = ctx.createGain();
    rubber.type = 'triangle';
    rubber.frequency.value = 125;
    whistle.gain.value = .17;
    pressure.gain.value = 0;
    pressure.gain.setTargetAtTime(.28, t, .025);
    hiss.connect(resonator).connect(pressure);
    flutter.connect(wobble).connect(rubber.frequency);
    rubber.connect(whistle).connect(pressure);
    pressure.connect(master);
    [hiss, rubber, flutter].forEach(node => node.start(t));
    inflater = { hiss, resonator, rubber, flutter, wobble, pressure, gear: 1, beat: t, squeak: t + .09 };
  }
  function charge(p, wager = false) {
    if (!active() || !Number.isFinite(p)) return;
    p = Math.max(0, Math.min(p, 1));
    const t = ctx.currentTime;
    if (!inflater) inflate(t);
    const f = inflater;
    f.resonator.frequency.setTargetAtTime(530 + 2850 * p, t, .036);
    f.rubber.frequency.setTargetAtTime(115 + 600 * p * p, t, .026);
    f.wobble.gain.setTargetAtTime(12 + 48 * p, t, .036);
    f.flutter.frequency.setTargetAtTime(4 + 18 * p * p, t, .036);
    // The two small metallic snaps mark the multiplier thresholds.
    const gear = wager ? (p >= .84 ? 2 : 1) : (p >= .94 ? 3 : p >= .80 ? 2 : 1);
    if (gear > f.gear) {
      f.gear = gear;
      const top = gear === 3;
      air(t, 4700, 780, .072, .23);
      bend(t, top ? 2090 : 1410, top ? 1840 : 1050, .124, .107, 0, 'triangle');
      if (top) air(t + .039, 3400, 1200, .093, .23);
    }
    if (t > f.squeak) {
      const pitch = (290 + 620 * p) * random(.96, 1.05);
      bend(t, pitch, pitch * 1.66, .115, .055, 0, 'triangle', .018);
      air(t, pitch * 2, pitch * 3, .12, .15, 0, 4);
      f.squeak = t + .25 - .138 * p;
    }
    if (p > .59 && t >= f.beat) {
      bend(t, 142, 49, .18, .21);
      bend(t + .091, 122, 51, .13, .15);
      f.beat = t + .45 - .22 * p;
    }
  }
  function idle() {
    if (!inflater) return;
    const t = ctx.currentTime;
    const { pressure, hiss, rubber, flutter } = inflater;
    pressure.gain.setTargetAtTime(0, t, .007);
    [hiss, rubber, flutter].forEach(node => node.stop(t + .05));
    inflater = null;
  }

  function coins(t, count) {
    for (let i = 0; i < count; ++i) {
      const pan = random(-.65, .65), pitch = random(1310, 2260);
      const time = t + (.038 * i + .003 * i * i) + random(0, .012);
      air(time, 4500, 1100, .065, .13, pan);
      bend(time, pitch * 1.018, pitch, .29, .055, pan);
      bend(time, pitch * 2.67, pitch * 2.67, .14, .026, pan);
    }
  }
  function hit(quality) {
    idle();
    if (!active()) return;
    const t = ctx.currentTime;
    bend(t, 335, 85, .12, .23);
    air(t, 3300, 730, .14, .22);
    if (quality === 'low') {
      bend(t + .04, 485, 176, .33, .11, 0, 'triangle');
      coins(t + .12, 1);
      return;
    }
    const big = quality === 'perfect';
    bend(t + .022, 430, big ? 1430 : 940, .19, .115, 0, 'triangle', .017);
    air(t + .05, 670, 7000, .32, .27, 0, 1.6, .03);
    coins(t + .06, big ? 8 : 4);
    if (big) {
      bend(t + .074, 160, 55, .32, .22);
      bend(t + .12, 1203, 1200, .62, .064);
      bend(t + .12, 1211, 1209, .57, .046);
    }
  }
  function pop() {
    idle();
    if (!active()) return;
    const t = ctx.currentTime;
    air(t, 5900, 470, .158, .55, 0, .55, .001);
    bend(t, 715, 42, .17, .27, 0, 'triangle', .001);
    bend(t + .02, 154, 34, .47, .32);
    air(t + .008, 920, 85, .47, .54);
    // Wildly flapping balloon neck after the initial snap.
    for (let i = 0; i < 10; i++) {
      const at = t + .135 + i * .027 + .0026 * i * i;
      const pitch = 610 * Math.pow(.83, i);
      const pan = .45 * Math.sin(i * .87);
      bend(at, pitch, pitch * .56, .116, .10, pan, 'triangle');
      air(at, pitch * 3.8, pitch * 1.2, .09, .27, pan);
    }
    bend(t + .79, 215, 63, .21, .2);
  }
  function applause(t) {
    // Offset the transients sporadically across the stereo field.
    for (let i = 0; i < 36; i++) {
      const at = t + random(.02, 1.08);
      const pan = random(-.84, .84);
      air(at, random(820, 1590), 410, .11, .135, pan, .71, .001);
      air(at + .014, random(900, 2310), 480, .098, .095, pan, .75, .001);
    }
    for (const pan of [-.75, .62]) {
      const at = t + (pan > 0 ? .45 : .12);
      air(at, 4200, 660, .065, .28, pan);
      air(at + .078, 2500, 1200, .108, .24, pan);
      bend(at + .09, 2700, 3600, .22, .022, pan);
    }
  }
  function finish(win) {
    idle();
    if (!active()) return;
    const t = ctx.currentTime;
    if (win) {
      air(t, 350, 4600, .67, .3, 0, 1, .13);
      bend(t + .08, 145, 1420, .45, .107, 0, 'triangle', .07);
      coins(t + .14, 12);
      applause(t + .11);
    } else {
      air(t, 1250, 90, .72, .24);
      bend(t, 360, 54, .73, .122, 0, 'triangle', .03);
      bend(t + .55, 184, 48, .23, .16);
    }
  }
  function click() {
    if (!active()) return;
    bend(ctx.currentTime, 720, 286, .068, .105);
    air(ctx.currentTime, 4200, 860, .061, .113);
  }
  function start() {
    idle();
    unlock();
  }
  function pause(value) {
    paused = !!value;
    if (paused) idle();
    else if (ctx) unlock();
    sync();
  }
  function mute(value) {
    muted = !!value;
    if (muted) idle();
    else if (ctx) unlock();
    sync();
  }
  window.SFX = { unlock, mute, pause, start, charge, hit, pop, finish, click, idle };
})();
