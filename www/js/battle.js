/* =========================================================
   LUNA GUARDIAN — real-time canvas battle engine
   ========================================================= */
(function () {
  'use strict';
  var LG = window.LG;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  var B = LG.Battle = {
    W: 390, H: 448, dpr: 1,
    t: 0,
    running: false, paused: true, renderEnabled: true,
    mode: 'stage', dungeon: null, dungeonWave: 0,
    hero: { x: 0, y: 0, hp: 100, maxHp: 100, atkTimer: 0.4, castT: 0, hitT: 0, dead: false, respawn: 0, lunge: 0, atkAnim: 0 },
    enemies: [], queue: [], projs: [], parts: [], pops: [], vfx: [], events: [],
    boss: null, bossTimer: 0, bossMax: 60, raidMaxHp: 0, raidDealt: 0,
    cds: {}, charge: 0, buffs: { speed: 0, shield: 0, shieldVal: 0, frenzy: 0 },
    shake: 0, flash: 0, flashColor: '#ffffff',
    spawnT: 0, clearT: 0, waveState: 'idle', waveDelay: 0,
    amb: [], ambInit: false,
    rateT: 0, rateGoldAcc: 0, rateExpAcc: 0, rateWin: 0,
    heroScale: 1.4, unit: 1, floorY: 330, heroX: 94,
    uid: 1,
    imgs: {},
    callbacks: {},
    lastFrame: 0,
    goldBurstValue: 3, goldBurstCap: 0, goldBurstEarned: 0, goldBurstAcc: 0
  };

  B.configure = function (canvas) {
    B.canvas = canvas;
    B.ctx = canvas.getContext('2d');
    B.loadSprites();
    B.resize();
  };

  B.loadSprites = function () {
    var map = { luna: 'img/luna.webp', slime: 'img/m-slime.webp', goblin: 'img/m-goblin.webp', knight: 'img/m-knight.webp', boss: 'img/m-boss.webp' };
    Object.keys(map).forEach(function (k) {
      if (B.imgs[k]) return;
      var im = new Image();
      im.onload = function () { B.imgs[k] = im; };
      im.src = map[k];
    });
  };

  B.resize = function () {
    if (!B.canvas) return;
    var r = B.canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    B.W = r.width; B.H = r.height;
    B.dpr = Math.min(2, window.devicePixelRatio || 1);
    B.canvas.width = Math.round(B.W * B.dpr);
    B.canvas.height = Math.round(B.H * B.dpr);
    B.ctx.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
    B.unit = clamp(B.H / 448, 0.62, 1.25);
    B.heroX = B.W * 0.245;
    B.floorY = B.H - 118 * clamp(B.H / 448, 0.8, 1.1);
    B.hero.y = B.floorY - 2;
    B.hero.x = B.heroX;
    B.heroScale = clamp(B.H * 0.34, 104, 158) / 105;
  };

  /* ---------------- lifecycle ---------------- */
  B.start = function () {
    var C = LG.calc();
    B.hero.maxHp = C.maxHp;
    B.hero.hp = C.maxHp;
    B.hero.dead = false;
    B.cds = {};
    B.charge = 0;
    B.buffs = { speed: 0, shield: 0, shieldVal: 0, frenzy: 0 };
    B.clearField();
    B.mode = 'stage';
    B.beginStageWave();
    B.initAmb();
    if (!B.running) {
      B.running = true;
      B.lastFrame = performance.now();
      requestAnimationFrame(B.frame);
    }
  };

  B.setPaused = function (p) {
    B.paused = p;
    if (!p) B.lastFrame = performance.now();
  };

  B.clearField = function () {
    B.enemies.length = 0; B.queue.length = 0; B.projs.length = 0; B.events.length = 0;
    B.vfx.length = 0; B.boss = null; B.pops.length = 0;
  };

  B.initAmb = function () {
    B.amb.length = 0;
    var n = 18;
    for (var i = 0; i < n; i++) B.amb.push(newAmb(true));
    B.ambInit = true;
  };
  function newAmb(initial) {
    var ch = LG.chapter(LG.state ? LG.state.chapter : 1);
    var kind = ch.amb;
    var p = { kind: kind, x: Math.random() * B.W, y: initial ? Math.random() * B.H : -10, vx: 0, vy: 0, r: 1, a: 1, rot: Math.random() * 6.28, vr: 0, life: 0, max: 1 };
    if (kind === 'petal') { p.vx = rnd(-14, -4); p.vy = rnd(14, 30); p.r = rnd(2.2, 4.2); p.vr = rnd(-1.5, 1.5); p.x = rnd(0, B.W); p.y = initial ? rnd(-20, B.H * 0.95) : rnd(-30, -10); }
    else if (kind === 'snow') { p.vx = rnd(-10, 4); p.vy = rnd(18, 38); p.r = rnd(1.2, 2.6); p.x = rnd(0, B.W); p.y = initial ? rnd(-20, B.H * 0.95) : rnd(-30, -10); }
    else if (kind === 'sand') { p.vx = rnd(-70, -30); p.vy = rnd(2, 10); p.r = rnd(1, 2.2); p.x = initial ? rnd(0, B.W) : B.W + 10; p.y = rnd(B.H * 0.35, B.H * 0.85); }
    else { p.vx = rnd(-8, 8); p.vy = rnd(-34, -14); p.r = rnd(1.4, 2.8); p.x = rnd(0, B.W); p.y = initial ? rnd(0, B.H * 0.8) : B.H * 0.85; }
    return p;
  }

  function chapterOf() { return LG.chapter(LG.state.chapter); }

  /* ---------------- wave building ---------------- */
  B.beginStageWave = function () {
    var s = LG.state, ch = LG.chapter(s.chapter);
    var comp = LG.waveComp(s.chapter, s.wave);
    B.queue = comp.map(function (type, i) {
      return { type: type, delay: 0.17 + i * 0.42, hp: LG.enemyHp(s.chapter, s.wave, type), atk: LG.enemyAtk(s.chapter, s.wave, type), gold: LG.enemyGold(s.chapter, s.wave, type), exp: LG.enemyExp(s.chapter, s.wave, type), ch: ch, name: ch.names[type] };
    });
    B.spawnT = 0;
    B.waveState = 'fighting';
    B.clearT = 0;
    B.boss = null;
    B.dungeon = B.dungeon || null;
  };

  function makeEnemy(type, o) {
    var def = LG.ENEMY_DEF[type];
    var lane = o.lane != null ? o.lane : Math.floor(Math.random() * 3);
    var dy = lane === 0 ? -34 : lane === 1 ? -8 : 14;
    var stopOff = lane === 0 ? 104 : lane === 1 ? 118 : 134;
    var unit = B.unit;
    var size = 54 * unit * def.size;
    var shf = def.sh || 1.05;
    var e = {
      id: B.uid++, type: type, name: o.name || '', boss: type === 'boss', def: def,
      lane: lane, x: B.W + rnd(4, 34), y: B.floorY + dy * unit, stopX: B.heroX + stopOff * unit + (lane === 2 ? 8 : 0),
      hp: o.hp, maxHp: o.hp, atk: o.atk, gold: o.gold || 0, exp: o.exp || 0,
      size: size, w: size * 0.95, h: size * shf,
      flash: 0, kb: 0, slow: 0, atkTimer: def.gap * rnd(0.7, 1.3), lunge: 0, phase: Math.random() * 6.28,
      pal: o.pal || null, ch: o.ch || chapterOf(), dead: false, attackAnim: 0, filter: o.fx || null,
      golden: !!o.golden, breakable: (type === 'midboss' || type === 'boss'), breakGauge: 0, breakStun: 0, breakFlash: 0
    };
    if (e.boss) { e.y = B.floorY - 4; e.stopX = B.heroX + 128 * unit; e.h = size * shf; }
    if (e.type === 'midboss') { e.y = B.floorY - 6; e.stopX = B.heroX + 122 * unit; if (!e.pal) e.pal = e.ch.pal.knight; }
    return e;
  }

  function spawnFromQueue(dt) {
    if (!B.queue.length) return;
    B.spawnT += dt;
    while (B.queue.length && B.spawnT >= B.queue[0].delay) {
      var q = B.queue.shift();
      var e = makeEnemy(q.type, q);
      B.enemies.push(e);
    }
  }

  /* ---------------- element helpers ---------------- */
  function addPop(x, y, text, kind) {
    var big = kind === 'crit' || kind === 'break';
    var pad = big ? 96 : 52;
    var px = Math.max(pad, Math.min(B.W - pad, x));
    var life = big ? 1.0 : 0.72;
    B.pops.push({ x: px, y: y, text: text, kind: kind || 'n', life: life, max: life, vy: kind === 'crit' ? -52 : kind === 'break' ? -44 : -42, vx: kind === 'break' ? 0 : rnd(-14, 14), scale: kind === 'crit' ? 1.35 : kind === 'break' ? 1.3 : 0.9 });
    if (B.pops.length > 30) B.pops.shift();
  }
  function burst(x, y, color, n, spd, size) {
    n = n || 8;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = rnd(spd * 0.35, spd);
      B.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, life: rnd(0.25, 0.55), max: 0.55, size: rnd(size * 0.5, size), color: color, type: 'dot', grav: 150 });
    }
  }
  function coinBurst(x, y, n) {
    for (var i = 0; i < Math.min(18, n); i++) {
      B.parts.push({ x: x, y: y, vx: rnd(-52, 52), vy: rnd(-120, -55), life: rnd(0.5, 0.8), max: 0.8, size: rnd(2.2, 3.6), color: '#ffd34a', type: 'coin', grav: 300, rot: rnd(0, 6) });
    }
  }
  function ring(x, y, r0, r1, color, dur, w) {
    B.vfx.push({ kind: 'ring', x: x, y: y, r0: r0, r1: r1, color: color, life: 0, max: dur || 0.35, w: w || 3 });
  }

  /* ---------------- combat ---------------- */
  function rollDamage(base, critChance, critDmg) {
    var crit = Math.random() < critChance;
    return { dmg: Math.max(1, Math.round(base * (crit ? critDmg : 1))), crit: crit };
  }

  function hitEnemy(e, dmg, crit, kind, kb) {
    if (e.dead) return;
    var isSkill = (kind === 'skill' || kind === 'awaken');
    var broken = e.breakStun > 0;
    // BREAK! — a broken boss takes +50% bonus damage while stunned
    if (broken) dmg = Math.round(dmg * 1.5);
    // Gold Mine — golden slimes take boosted burst damage from skills
    if (e.golden && isSkill) dmg = Math.round(dmg * 1.5);
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    e.flash = 0.12;
    if (kb) e.kb = Math.min(34, e.kb + kb);
    var cx = e.x, cy = e.y - e.h * 0.55;
    if (broken && isSkill) addPop(cx + rnd(-8, 8), cy - 22, LG.fmt(dmg) + '!', 'breakdmg');
    else if (kind === 'crit' || crit) addPop(cx + rnd(-8, 8), cy - 6, 'CRIT ' + LG.fmt(dmg) + '!', 'crit');
    else if (kind === 'skill') addPop(cx + rnd(-8, 8), cy - 4, LG.fmt(dmg), 's');
    else if (kind === 'awaken') addPop(cx + rnd(-8, 8), cy - 6, LG.fmt(dmg), 'a');
    else addPop(cx + rnd(-6, 6), cy - 2, LG.fmt(dmg), 'n');
    if (kind === 'atk' || kind === 'skill') B.charge = Math.min(100, B.charge + 1);
    if (kind === 'crit' || (crit && kind !== 'dot')) { B.shake = Math.max(B.shake, 3.2); }
    // Gold Mine — multi-hit skill procs shower bonus coins
    if (e.golden && isSkill) goldBurst(e, cx, cy);
    // BREAK gauge chip from active skills (유성우 · 달빛 베기 · 빙결 회오리 · 각성기)
    if (e.breakable && !broken && isSkill) {
      e.breakGauge = Math.min(1, e.breakGauge + (kind === 'awaken' ? 0.25 : 0.15));
      e.breakFlash = 0.22;
      if (e.breakGauge >= 1) triggerBreak(e);
    }
    if (e.hp <= 0) killEnemy(e, kind);
  }

  function goldBurst(e, cx, cy) {
    B.goldBurstAcc = (B.goldBurstAcc || 0) + 1;
    // bonus gold is capped per run (max +30% of the dungeon reward) so the showers stay juicy, not inflationary
    if (B.goldBurstEarned < (B.goldBurstCap || 0)) {
      var gb = Math.min(B.goldBurstValue || 3, B.goldBurstCap - B.goldBurstEarned);
      B.goldBurstEarned += gb;
      LG.addGold(gb);
      addPop(cx + rnd(-12, 12), cy - 32, '+' + LG.fmt(gb), 'gold');
    }
    addPop(cx + rnd(-6, 6), cy - 4, 'BURST!', 'burst');
    coinBurst(cx, cy, 16);
    burst(cx, cy, '#ffd34a', 12, 220, 3.6);
    ring(cx, cy, 6, 62, '#ffe27a', 0.3, 3);
    B.shake = Math.max(B.shake, 2.4);
    if (LG.SFX) LG.SFX.play('burst');
  }

  function triggerBreak(e) {
    e.breakGauge = 0;
    e.breakStun = 4;
    e.breakFlash = 0.5;
    e.atkTimer = Math.max(e.atkTimer, e.def.gap);
    var cx = e.x, cy = e.y - e.h * 0.55;
    B.shake = Math.max(B.shake, 10);
    B.flash = 0.26; B.flashColor = '#9feaff';
    B.vfx.push({ kind: 'shatter', x: cx, y: cy, r: e.size * 1.05, life: 0, max: 0.62 });
    B.vfx.push({ kind: 'ring', x: cx, y: cy, r0: 10, r1: e.size * 1.9, color: '#ffe27a', life: 0, max: 0.48, w: 5 });
    B.vfx.push({ kind: 'ring', x: cx, y: cy, r0: 6, r1: e.size * 1.5, color: '#8ff0ff', life: 0, max: 0.4, w: 4 });
    burst(cx, cy, '#8ff0ff', 16, 240, 3.8);
    burst(cx, cy, '#ffe27a', 14, 200, 3.4);
    for (var i = 0; i < 12; i++) {
      var a = Math.random() * 6.283, v = rnd(130, 280);
      B.parts.push({ x: cx + rnd(-20, 20), y: cy + rnd(-24, 24), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 46, life: rnd(0.45, 0.85), max: 0.85, size: rnd(3.2, 6), color: i % 2 ? '#bff6ff' : '#ffe9a0', type: 'shard', grav: 280, rot: rnd(0, 6) });
    }
    addPop(cx, cy, 'BREAK!', 'break');
    if (B.callbacks.onBreak) B.callbacks.onBreak({ name: e.name, dur: 4 });
    if (LG.SFX) LG.SFX.play('break');
  }

  function killEnemy(e, kind) {
    if (e.dead) return;
    e.dead = true;
    var C = LG.calc();
    var idx = B.enemies.indexOf(e);
    if (idx >= 0) B.enemies.splice(idx, 1);
    var cx = e.x, cy = e.y - e.h * 0.5;
    if (e.boss) {
      // raid boss death -> end raid with full damage; chapter boss -> victory flow
      if (e.raid) { B.raidDealt += e.maxHp; B.endDungeon(1); }
      else onBossKilled(e);
      return;
    }
    // rewards
    if (B.mode === 'stage') {
      var g = Math.round(e.gold * C.goldMult);
      var x = Math.round(e.exp * C.expMult);
      LG.addGold(g); LG.addExp(x);
      B.rateGoldAcc += g; B.rateExpAcc += x;
      if (g > 0) addPop(cx, cy - 26, '+' + LG.fmt(g), 'gold');
      if (e.type === 'midboss') {
        var mr = LG.midReward(LG.state.chapter);
        var mg = Math.round(mr.gold * C.goldMult);
        LG.addMoon(mr.moon); LG.addGold(mg); LG.state.counters.mids++;
        addPop(cx, cy - 48, '보너스 +' + LG.fmt(mg), 'gold');
        B.flash = 0.3; B.flashColor = '#ffe08a'; B.shake = 7;
        ring(cx, cy, 8, 120, '#ffe08a', 0.5, 4);
        LG.save();
        if (B.callbacks.onMidBoss) B.callbacks.onMidBoss({ moon: mr.moon, gold: mg });
      }
    } else if (B.mode === 'dungeon' && B.dungeon === 'raid') {
      B.raidDealt += e.maxHp;
    } else {
      var g2 = Math.round(e.gold * (e.golden ? 1.2 : 0.4) * C.goldMult);
      if (g2 > 0) { LG.addGold(g2); B.rateGoldAcc += g2; addPop(cx, cy - 26, '+' + LG.fmt(g2), 'gold'); }
    }
    if (e.golden) {
      coinBurst(cx, cy, 16);
      burst(cx, cy, '#ffd34a', 14, 190, 3.8);
      ring(cx, cy, 8, e.size * 1.15, '#ffe27a', 0.34, 3);
    }
    var s = LG.state;
    s.counters.kills++; s.quests.daily.d_kills++;
    B.charge = Math.min(100, B.charge + 3);
    var pal = e.ch.pal[e.type] || ['#8a5cf0', '#3b2380', '#e0c8ff'];
    burst(cx, cy, pal[0], 10, 130, 3.4);
    burst(cx, cy, '#ffffff', 4, 90, 2.2);
    coinBurst(cx, cy, e.type === 'knight' ? 8 : 4);
    ring(cx, cy, 6, e.size * 0.8, pal[2], 0.3, 2);
    if (LG.SFX) LG.SFX.play(e.type === 'knight' ? 'killBig' : 'kill');
  }

  B.heroAttack = function () {
    var C = LG.calc();
    var target = null;
    for (var i = 0; i < B.enemies.length; i++) {
      var e = B.enemies[i];
      if (e.dead) continue;
      if (!target || e.x < target.x) target = e;
    }
    if (!target) return;
    var frenzy = B.buffs.frenzy > 0;
    var base = C.atk * (frenzy ? 1.5 : 1);
    var r = rollDamage(base, C.crit, C.critDmg);
    B.projs.push({ x: B.hero.x + 28 * B.heroScale, y: B.hero.y - 84 * B.heroScale, tx: target.x, ty: target.y - target.h * 0.55, t: 0, dur: 0.11, dmg: r.dmg, crit: r.crit, target: target, kind: r.crit ? 'crit' : 'atk', col: rarityColor() });
    B.hero.atkAnim = 0.18;
    if (LG.SFX) LG.SFX.play('shoot');
  };

  function rarityColor() {
    var eq = LG.state.equipped;
    var w = LG.WEAPON_BY_ID[eq];
    return w ? LG.RARITIES[w.rar].color : '#9fe6ff';
  }

  B.castSkill = function (id) {
    var s = LG.state, st = s.skills[id], sk = LG.SKILL_BY_ID[id];
    if (!st || !st.owned || !st.eq) return false;
    if (id === 'awaken') {
      if (B.charge < 100) return false;
    } else {
      if ((B.cds[id] || 0) > 0) return false;
      if (!B.enemies.length && !B.boss) return false;
    }
    if (B.hero.dead) return false;
    var C = LG.calc();
    var lv = st.lv;
    var sm = C.skillMult;
    B.hero.castT = 0.2;
    if (id === 'meteor') {
      B.cds[id] = sk.cd;
      var list = B.enemies.slice(0, 8);
      if (!list.length) list = [];
      list.forEach(function (e, i) {
        var tx = e.x, ty = e.y - e.h * 0.5;
        B.vfx.push({ kind: 'meteor', x0: tx + rnd(40, 110), y0: -30, x1: tx, y1: ty, t: -i * 0.05, dur: 0.38, life: 0, max: 0.9, col: '#ffb347' });
        B.events.push({ t: 0.38 + i * 0.05, fn: function () {
          if (e.dead) return;
          var r = rollDamage(C.atk * sk.ratio(lv) * sm, C.crit, C.critDmg);
          hitEnemy(e, r.dmg, r.crit, 'skill', 8);
          ring(tx, ty, 6, 46, '#ffd27a', 0.32, 4);
          burst(tx, ty, '#ffb347', 10, 160, 3.6);
          B.shake = Math.max(B.shake, 4);
        } });
      });
      B.flash = 0.12; B.flashColor = '#ffcf7a';
      if (LG.SFX) LG.SFX.play('meteor');
      toastSkill('유성우!');
    } else if (id === 'slash') {
      B.cds[id] = sk.cd;
      var cx = B.W * 0.62, cy = B.FloorMid || (B.floorY - 52 * B.unit);
      B.vfx.push({ kind: 'slashArc', x: cx, y: cy, r: B.W * 0.62, life: 0, max: 0.34, col: '#9fe9ff' });
      B.shake = Math.max(B.shake, 4.5);
      if (LG.SFX) LG.SFX.play('slash');
      toastSkill('달빛 베기!');
      B.events.push({ t: 0.08, fn: function () {
        B.enemies.slice().forEach(function (e) {
          var r = rollDamage(C.atk * sk.ratio(lv) * sm, C.crit, C.critDmg);
          hitEnemy(e, r.dmg, r.crit, 'skill', 26);
        });
      } });
    } else if (id === 'ice') {
      B.cds[id] = sk.cd;
      var tx2 = B.W * 0.66, ty2 = B.floorY - 36 * B.unit;
      if (B.enemies.length) {
        var sx = 0, sy = 0;
        B.enemies.forEach(function (e) { sx += e.x; sy += e.y - e.h * 0.4; });
        tx2 = sx / B.enemies.length; ty2 = sy / B.enemies.length;
      }
      B.vfx.push({ kind: 'tornado', x: tx2, y: ty2, life: 0, max: 2.4, col: '#7fe3ff', tick: 0, tickT: 0, n: 5 });
      if (LG.SFX) LG.SFX.play('ice');
      toastSkill('빙결 회오리!');
    } else if (id === 'speed') {
      B.cds[id] = sk.cd;
      B.buffs.speed = sk.dur(lv);
      ring(B.hero.x, B.hero.y - 52 * B.heroScale, 8, 52, '#7dffc0', 0.45, 3);
      burst(B.hero.x, B.hero.y - 50 * B.heroScale, '#8affd0', 10, 120, 2.6);
      if (LG.SFX) LG.SFX.play('buff');
      toastSkill('신속!');
    } else if (id === 'shield') {
      B.cds[id] = sk.cd;
      B.buffs.shield = 8;
      B.buffs.shieldVal = Math.round(C.maxHp * sk.ratio(lv));
      ring(B.hero.x, B.hero.y - 50 * B.heroScale, 10, 60, '#c9a6ff', 0.45, 3);
      if (LG.SFX) LG.SFX.play('shield');
      toastSkill('보호막!');
    } else if (id === 'awaken') {
      B.charge = 0;
      B.buffs.frenzy = 8;
      B.flash = 0.5; B.flashColor = '#ffe9a8';
      B.shake = 9;
      B.vfx.push({ kind: 'moonburst', x: B.W * 0.5, y: B.floorY - 40 * B.unit, life: 0, max: 0.9, col: '#ffe08a' });
      if (LG.SFX) LG.SFX.play('awaken');
      toastSkill('각성기 · 월광 폭주!');
      var ratio = sk.ratio(lv) * sm * C.bossMult;
      B.events.push({ t: 0.12, fn: function () {
        B.enemies.slice().forEach(function (e) {
          var mult = e.boss ? C.bossMult : 1;
          var r = rollDamage(C.atk * sk.ratio(lv) * sm * mult, C.crit, C.critDmg);
          hitEnemy(e, r.dmg, r.crit, 'awaken', 30);
        });
      } });
    }
    return true;
  };

  function toastSkill(text) { if (B.callbacks.onSkill) B.callbacks.onSkill(text); }

  function damageHero(amount, fromX) {
    var h = B.hero;
    if (h.dead) return;
    if (B.buffs.shield > 0 && B.buffs.shieldVal > 0) {
      var absorb = Math.min(B.buffs.shieldVal, amount);
      B.buffs.shieldVal -= absorb; amount -= absorb;
      ring(h.x, h.y - 50 * B.heroScale, 46, 54, '#c9a6ff', 0.25, 3);
      if (B.buffs.shieldVal <= 0) B.buffs.shield = 0;
      if (amount <= 0) return;
    }
    h.hp -= amount;
    h.hitT = 0.25;
    B.shake = Math.max(B.shake, 2.4);
    B.flash = 0.12; B.flashColor = '#ff3b5c';
    if (LG.SFX) LG.SFX.play('hurt');
    if (h.hp <= 0) {
      h.hp = 0;
      heroDie();
    }
  }

  function heroDie() {
    var h = B.hero;
    if (h.dead) return;
    h.dead = true; h.respawn = 2.6;
    if (B.mode === 'stage' && B.boss) {
      // boss fight failed by defeat
      B.clearField();
      if (B.callbacks.onBossFail) B.callbacks.onBossFail('down');
      B.mode = 'stage';
      B.waveState = 'delay'; B.waveDelay = 1.2;
      return;
    }
    if (B.mode === 'dungeon' && B.dungeon === 'raid') {
      var frac = B.raidMaxHp > 0 ? B.raidDealt / B.raidMaxHp : 0;
      B.endDungeon(frac);
      return;
    }
    if (B.mode === 'stage' && B.boss) { B.boss = null; }
    B.enemies.length = 0; B.queue.length = 0; B.projs.length = 0; B.events.length = 0;
    B.waveState = 'revive';
    h.hp = 0;
  }

  /* ---------------- boss ---------------- */
  B.enterBoss = function () {
    var s = LG.state;
    if (!s.bossReady || B.boss || B.hero.dead || B.mode !== 'stage') return false;
    var ch = LG.chapter(s.chapter);
    var bp = [ch.pal.knight[0], ch.pal.slime[1], '#ffe08a'];
    var e = makeEnemy('boss', { hp: LG.bossHp(s.chapter), atk: LG.bossAtk(s.chapter), name: ch.boss, pal: ch.pal.slime, ch: ch });
    e.boss = true;
    e.x = B.W + 40; e.stopX = B.heroX + 104 * B.unit; e.y = B.floorY - 6;
    B.enemies = [e];
    B.boss = e;
    B.queue.length = 0;
    B.waveState = 'boss';
    B.bossMax = 60; B.bossTimer = 60;
    B.projs.length = 0; B.events.length = 0;
    B.flash = 0.25; B.flashColor = '#ff6b6b';
    B.shake = 6;
    if (LG.SFX) LG.SFX.play('boss');
    return true;
  };

  function onBossKilled(e) {
    if (B.mode !== 'stage') return;
    var s = LG.state;
    var c = s.chapter;
    var first = !s.bossesCleared[c];
    var r = LG.bossReward(c, first);
    var C = LG.calc();
    var g = Math.round(r.gold * C.goldMult), x = Math.round(r.exp * C.expMult);
    LG.addGold(g); LG.addExp(x); LG.addMoon(r.moon);
    B.rateGoldAcc += g; B.rateExpAcc += x;
    s.bossesCleared[c] = (s.bossesCleared[c] || 0) + 1;
    B.charge = 100;
    B.boss = null;
    B.bossTimer = 0;
    B.flash = 0.6; B.flashColor = '#ffe9a8';
    B.shake = 10;
    var cx = e.x, cy = e.y - e.h * 0.5;
    for (var i = 0; i < 26; i++) burst(cx + rnd(-30, 30), cy + rnd(-30, 30), i % 2 ? '#ffd34a' : '#ff8ad8', 3, 200, 4);
    ring(cx, cy, 10, 150, '#ffe08a', 0.6, 5);
    coinBurst(cx, cy, 10);
    var advanced = false;
    if (first && c < 4) {
      s.chapter = c + 1; s.wave = 1; s.bossReady = false; advanced = true;
    }
    LG.save();
    if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('boss');
    B.clearField();
    B.waveState = 'delay'; B.waveDelay = 1.0;
    if (B.callbacks.onBossWin) B.callbacks.onBossWin({ gold: g, exp: x, moon: r.moon, first: first, advanced: advanced, chapter: c });
  }

  function bossTimeout() {
    B.boss = null;
    B.clearField();
    B.waveState = 'delay'; B.waveDelay = 1.0;
    if (B.callbacks.onBossFail) B.callbacks.onBossFail('time');
  }

  /* ---------------- dungeons ---------------- */
  B.startDungeon = function (id) {
    var s = LG.state, def = LG.dungeonDef(id);
    if (B.mode === 'dungeon') return false;
    if ((s.dungeon.tickets[id] || 0) < 1) return false;
    s.dungeon.tickets[id]--;
    B.mode = 'dungeon'; B.dungeon = id; B.dungeonWave = 1;
    B.clearField();
    B.hero.dead = false;
    B.hero.hp = LG.calc().maxHp; B.hero.maxHp = LG.calc().maxHp;
    B.buffs = { speed: 0, shield: 0, shieldVal: 0, frenzy: 0 };
    B.cds = {};
    B.beginDungeonWave();
    if (LG.SFX) LG.SFX.play('boss');
    return true;
  };

  B.beginDungeonWave = function () {
    var s = LG.state, c = s.chapter, p = Math.pow(3, c - 1);
    var ch = chapterOf();
    B.queue = [];
    B.boss = null;
    var id = B.dungeon, w = B.dungeonWave, i;
    if (id === 'gold') {
      var n = 4;
      var gC = LG.calc();
      var baseReward = LG.dungeonReward('gold', 1).gold;
      B.goldBurstValue = Math.max(2, Math.round(baseReward * 0.004 * gC.goldMult));
      B.goldBurstCap = Math.round(baseReward * 0.30);
      B.goldBurstEarned = 0;
      B.goldBurstAcc = 0;
      // Golden slimes are tanky enough (~1s of the hero's DPS) to feel multiple skill hits & burst procs
      var goldHp = Math.max(Math.round(26 * p * (1 + 0.22 * w) * 1.5), Math.round(gC.estDps * 1.0));
      for (i = 0; i < n; i++) B.queue.push({ type: 'slime', delay: 0.15 + i * 0.36, hp: goldHp, atk: Math.max(1, Math.round(LG.enemyAtk(c, 2, 'slime') * 0.8)), gold: Math.round(LG.enemyGold(c, 3, 'slime') * 0.3), exp: Math.round(LG.enemyExp(c, 3, 'slime') * 0.4), ch: ch, name: '황금 슬라임', pal: ['#ffd86a', '#8a5a10', '#fff2c0'], fx: 'hue-rotate(128deg) saturate(1.4) brightness(1.22)', golden: true });
    } else if (id === 'moon') {
      var n2 = 3;
      for (i = 0; i < n2; i++) B.queue.push({ type: 'knight', delay: 0.2 + i * 0.5, hp: Math.round(64 * p * (1 + 0.3 * w)), atk: Math.max(1, Math.round(LG.enemyAtk(c, 3, 'knight') * 0.7)), gold: Math.round(LG.enemyGold(c, 3, 'slime') * 0.3), exp: Math.round(LG.enemyExp(c, 3, 'knight') * 0.4), ch: ch, name: '달빛석 골렘', pal: ['#8ad8ff', '#2a4a98', '#eafaff'], fx: 'hue-rotate(-22deg) saturate(1.15) brightness(1.18)' });
    } else if (id === 'raid') {
      var C = LG.calc();
      var hp = Math.max(500, Math.round(C.estDps * 42));
      B.raidMaxHp = hp; B.raidDealt = 0;
      var e = makeEnemy('boss', { hp: hp, atk: Math.round(LG.enemyAtk(c, 12, 'boss') * 0.8), name: ch.boss + ' (레이드)', pal: ch.pal.knight, ch: ch });
      e.boss = true; e.x = B.W + 40; e.stopX = B.heroX + 128 * B.unit; e.y = B.floorY - 6; e.raid = true;
      B.enemies = [e]; B.boss = e;
      B.bossMax = 30; B.bossTimer = 30;
      B.waveState = 'raid';
      B.spawnT = 0;
      return;
    }
    B.spawnT = 0;
    B.waveState = 'fighting';
    B.clearT = 0;
  };

  B.grantDungeon = function (id, frac) {
    frac = clamp(frac == null ? 1 : frac, 0, 1);
    var def = LG.dungeonDef(id);
    var r = LG.dungeonReward(id, frac);
    var C = LG.calc();
    var g = Math.round(r.gold * C.goldMult), x = Math.round(r.exp * C.expMult);
    var s = LG.state;
    LG.addGold(g); LG.addExp(x); LG.addMoon(r.moon);
    if (r.essence) { s.essence += r.essence; s.essenceTotal += r.essence; }
    var success = id === 'raid' ? frac >= 1 : true;
    if (success) s.dungeon.cleared[id] = (s.dungeon.cleared[id] || 0) + 1;
    s.counters.dungeons++; s.quests.daily.d_dungeons++;
    LG.save();
    if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('dungeon');
    var out = { id: id, name: def.name, gold: g, exp: x, moon: r.moon, essence: r.essence, frac: frac, success: success };
    if (B.callbacks.onDungeonEnd) B.callbacks.onDungeonEnd(out);
    return out;
  };

  B.endDungeon = function (frac) {
    var id = B.dungeon;
    if (!id) return;
    B.mode = 'stage'; B.dungeon = null; B.dungeonWave = 0; B.boss = null; B.raidMaxHp = 0; B.raidDealt = 0;
    B.clearField();
    B.waveState = 'delay'; B.waveDelay = 1.0;
    B.grantDungeon(id, frac);
  };

  /* ---------------- step ---------------- */
  B.step = function (dt) {
    var s = LG.state, C = LG.calc();
    var h = B.hero;
    B.t += dt;

    // hero maxHp sync
    if (h.maxHp !== C.maxHp) {
      if (h.maxHp < 1) h.hp = C.maxHp;
      else h.hp = Math.max(1, Math.round(h.hp * C.maxHp / h.maxHp));
      h.maxHp = C.maxHp;
    }

    // rates (for offline rewards)
    B.rateT += dt;
    if (B.rateT >= 10) {
      var rw = B.rateT;
      var rg = B.rateGoldAcc / rw, re = B.rateExpAcc / rw;
      var old = s.rates;
      s.rates.gold = old.gold > 0 ? old.gold * 0.5 + rg * 0.5 : rg;
      s.rates.exp = old.exp > 0 ? old.exp * 0.5 + re * 0.5 : re;
      B.rateGoldAcc = 0; B.rateExpAcc = 0; B.rateT = 0;
    }

    // buffs
    if (B.buffs.speed > 0) B.buffs.speed = Math.max(0, B.buffs.speed - dt);
    if (B.buffs.frenzy > 0) B.buffs.frenzy = Math.max(0, B.buffs.frenzy - dt);
    if (B.buffs.shield > 0) { B.buffs.shield = Math.max(0, B.buffs.shield - dt); if (B.buffs.shield <= 0) B.buffs.shieldVal = 0; }

    // cooldowns
    for (var k in B.cds) { if (B.cds[k] > 0) { B.cds[k] = Math.max(0, B.cds[k] - dt); if (B.cds[k] === 0) { if (LG.SFX) LG.SFX.play('ready'); } } }

    if (h.dead) {
      h.respawn -= dt;
      if (h.respawn <= 0) {
        h.dead = false; h.hp = C.maxHp;
        B.buffs.shield = 0; B.buffs.shieldVal = 0; B.buffs.frenzy = 0;
        if (B.mode === 'stage') { B.beginStageWave(); }
        else if (B.mode === 'dungeon') { B.beginDungeonWave(); }
      }
      return;
    }

    if (h.castT > 0) h.castT -= dt;
    if (h.hitT > 0) h.hitT -= dt;
    if (h.atkAnim > 0) h.atkAnim -= dt;

    // wave state machine
    if (B.waveState === 'delay') {
      B.waveDelay -= dt;
      if (B.waveDelay <= 0) {
        if (B.mode === 'stage') B.beginStageWave(); else B.beginDungeonWave();
      }
    } else if (B.waveState === 'fighting') {
      spawnFromQueue(dt);
      if (!B.queue.length && !B.enemies.length) {
        B.waveState = 'cleared';
        B.clearT = 0.75;
        onWaveCleared();
      }
    } else if (B.waveState === 'cleared') {
      B.clearT -= dt;
      if (B.clearT <= 0) {
        if (B.mode === 'stage') B.beginStageWave(); else B.beginDungeonWave();
      }
    }

    // boss / raid timer
    if (B.waveState === 'boss' && B.boss) {
      B.bossTimer -= dt;
      if (B.bossTimer <= 0) { B.bossTimer = 0; bossTimeout(); }
    } else if (B.waveState === 'raid' && B.boss) {
      B.bossTimer -= dt;
      if (B.bossTimer <= 0) {
        var frac = B.raidMaxHp > 0 ? B.raidDealt / B.raidMaxHp : 0;
        B.endDungeon(frac);
        return;
      }
    }

    // hero auto attack
    var canAct = (B.enemies.length > 0) && (B.waveState === 'fighting' || B.waveState === 'boss' || B.waveState === 'raid');
    if (canAct) {
      var spd = C.aspd * (B.buffs.speed > 0 ? 1.6 : 1) * (B.buffs.frenzy > 0 ? 1.5 : 1);
      h.atkTimer -= dt * spd;
      if (h.atkTimer <= 0) { h.atkTimer = 1; B.heroAttack(); }
      // auto cast
      if (s.settings.auto) {
        var eqs = LG.equippedSkills();
        for (var i = 0; i < eqs.length; i++) {
          var sk = eqs[i];
          if (sk.id === 'awaken') { if (B.charge >= 100) B.castSkill('awaken'); }
          else if ((B.cds[sk.id] || 0) <= 0) B.castSkill(sk.id);
        }
      }
      // out of combat regen (slow) - none during fight
    } else if (!B.enemies.length) {
      if (h.hp < C.maxHp) h.hp = Math.min(C.maxHp, h.hp + C.maxHp * 0.04 * dt);
    }

    // enemies
    for (var j = B.enemies.length - 1; j >= 0; j--) {
      var e = B.enemies[j];
      if (e.dead) { B.enemies.splice(j, 1); continue; }
      e.phase += dt * 3;
      if (e.flash > 0) e.flash -= dt;
      if (e.slow > 0) e.slow -= dt;
      if (e.kb !== 0) e.kb *= Math.pow(0.0015, dt);
      if (e.lunge > 0) e.lunge -= dt;
      if (e.attackAnim > 0) e.attackAnim -= dt;
      if (e.breakFlash > 0) e.breakFlash -= dt;
      var stunned = e.breakStun > 0;
      if (stunned) e.breakStun = Math.max(0, e.breakStun - dt);
      var slowMul = e.slow > 0 ? 0.6 : 1;
      var targetX = e.stopX;
      if (e.x > targetX) {
        e.x -= e.def.speed * B.unit * slowMul * dt;
        if (e.x < targetX) e.x = targetX;
      } else if (!stunned) {
        e.atkTimer -= dt * slowMul;
        if (e.atkTimer <= 0) {
          e.atkTimer = e.def.gap;
          e.lunge = 0.22; e.attackAnim = 0.22;
          B.events.push({ t: 0.12, fn: function (en) { return function () { if (!en.dead) damageHero(Math.round(en.atk * rnd(0.9, 1.1)), en.x); }; }(e) });
        }
      }
      e.x = e.x + e.kb * dt * 6;
    }

    // projectiles
    for (var p = B.projs.length - 1; p >= 0; p--) {
      var pr = B.projs[p];
      pr.t += dt;
      if (pr.target && !pr.target.dead) { pr.tx = pr.target.x; pr.ty = pr.target.y - pr.target.h * 0.55; }
      if (pr.t >= pr.dur) {
        B.projs.splice(p, 1);
        var tgt = pr.target;
        if (tgt && !tgt.dead) {
          hitEnemy(tgt, pr.dmg, pr.crit, pr.crit ? 'crit' : 'atk', 6);
          burst(pr.tx, pr.ty, pr.col || '#9fe9ff', 5, 90, 2.4);
        }
      }
    }

    // vfx
    for (var v = B.vfx.length - 1; v >= 0; v--) {
      var fx = B.vfx[v];
      if (!fx) continue;
      fx.life += dt;
      if (fx.kind === 'meteor') fx.t += dt;
      if (fx.kind === 'tornado') {
        fx.tickT -= dt;
        if (fx.tick < fx.n && fx.tickT <= 0) {
          fx.tickT = 0.44;
          fx.tick++;
          var skI = LG.SKILL_BY_ID.ice, lvI = LG.state.skills.ice.lv;
          var mult = fx.tick === fx.n ? 1.4 : 1;
          B.enemies.slice().forEach(function (e) {
            var r = rollDamage(C.atk * skI.ratio(lvI) * C.skillMult * mult, C.crit * 0.5, C.critDmg);
            e.slow = 3;
            hitEnemy(e, r.dmg, r.crit, 'skill', 4);
          });
          ring(fx.x + rnd(-20, 20), fx.y + rnd(-16, 16), 8, 50, '#9fe9ff', 0.3, 2);
        }
      }
      if (fx.life >= fx.max) B.vfx.splice(v, 1);
    }

    // events
    for (var ev = B.events.length - 1; ev >= 0; ev--) {
      if (!B.events[ev]) continue;
      B.events[ev].t -= dt;
      if (B.events[ev].t <= 0) { var f = B.events[ev].fn; B.events.splice(ev, 1); f(); }
    }

    // particles
    for (var q = B.parts.length - 1; q >= 0; q--) {
      var pa = B.parts[q];
      pa.life -= dt;
      if (pa.life <= 0) { B.parts.splice(q, 1); continue; }
      pa.x += pa.vx * dt; pa.y += pa.vy * dt;
      pa.vy += (pa.grav || 0) * dt;
      if (pa.rot != null) pa.rot += dt * 6;
    }

    // pops
    for (var o = B.pops.length - 1; o >= 0; o--) {
      var po = B.pops[o];
      po.life -= dt;
      if (po.life <= 0) { B.pops.splice(o, 1); continue; }
      po.y += po.vy * dt; po.x += po.vx * dt; po.vy *= Math.pow(0.2, dt);
    }

    // ambient
    for (var a = 0; a < B.amb.length; a++) {
      var am = B.amb[a];
      am.x += am.vx * dt; am.y += am.vy * dt; am.rot += am.vr * dt;
      if (am.y > B.H + 12 || am.x < -14 || am.y < -40) { var na = newAmb(false); B.amb[a] = na; }
    }

    // shake / flash decay
    if (B.shake > 0) B.shake = Math.max(0, B.shake - dt * 18);
    if (B.flash > 0) B.flash = Math.max(0, B.flash - dt * 2.4);
  };

  function onWaveCleared() {
    var s = LG.state, C = LG.calc();
    if (B.mode === 'stage') {
      var w = s.wave, c = s.chapter;
      var bonusG = Math.round((10 + 1.8 * w) * LG.chapter(c).goldMul * C.goldMult);
      var bonusX = Math.round((8 + 1.4 * w) * LG.chapter(c).expMul * C.expMult);
      LG.addGold(bonusG); LG.addExp(bonusX);
      B.rateGoldAcc += bonusG; B.rateExpAcc += bonusX;
      s.counters.waves++;
      B.charge = Math.min(100, B.charge + 6);
      // heal
      B.hero.hp = Math.min(C.maxHp, B.hero.hp + Math.round(C.maxHp * 0.08));
      var unlocked = false, nextW = w, milestone = 0;
      if (w >= LG.BOSS_STAGE) {
        if (!s.bossReady) { s.bossReady = true; unlocked = true; }
      } else {
        nextW = w + 1;
        s.wave = nextW;
        if (nextW >= LG.BOSS_STAGE && !s.bossReady) { s.bossReady = true; unlocked = true; }
        if (nextW === LG.MID_STAGE) { if (B.callbacks.onMidStage) B.callbacks.onMidStage(); }
        if (nextW % 10 === 0 && nextW < LG.BOSS_STAGE) {
          milestone = 5 + (c - 1) * 4;
          LG.addMoon(milestone);
          if (B.callbacks.onMilestone) B.callbacks.onMilestone({ stage: nextW, moon: milestone });
        }
      }
      LG.save();
      if (B.callbacks.onWave) B.callbacks.onWave({ wave: nextW, chapter: c, unlocked: unlocked, gold: bonusG, exp: bonusX });
    } else if (B.mode === 'dungeon') {
      var def = LG.dungeonDef(B.dungeon);
      if (B.dungeon === 'raid') return;
      if (B.dungeonWave < def.waves) {
        B.dungeonWave++;
        B.waveState = 'delay'; B.waveDelay = 0.7;
      } else {
        B.events.push({ t: 0.35, fn: function () { B.endDungeon(1); } });
      }
    }
  }

  /* ---------------- frame loop ---------------- */
  B.frame = function (now) {
    if (!B.running) return;
    var dt = Math.min(0.06, (now - B.lastFrame) / 1000);
    B.lastFrame = now;
    try {
      if (!B.paused) {
        var spd = LG.state.settings.speed2 ? 2 : 1;
        B.step(dt * spd);
      }
      if (B.renderEnabled) B.render(now / 1000);
    } catch (err) {
      if (!B._errLogged) { B._errLogged = true; try { console.error('battle frame error', err); } catch (e) { } }
    }
    requestAnimationFrame(B.frame);
  };

  /* =========================================================
     RENDER
     ========================================================= */
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); }
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }

  B.render = function (t) {
    var ctx = B.ctx;
    if (!ctx) return;
    var W = B.W, H = B.H;
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (B.shake > 0.1) {
      ctx.translate(rnd(-1, 1) * B.shake, rnd(-1, 1) * B.shake);
    }

    // ambient particles behind
    drawAmbient(ctx);

    // ground shadows + enemies sorted by y
    var list = B.enemies.slice().sort(function (a, b) { return a.y - b.y; });
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#04061a';
      ell(ctx, e.x, e.y + 2, e.size * 0.46, e.size * 0.13); ctx.fill();
      ctx.restore();
    }
    // hero shadow
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#04061a';
    ell(ctx, B.hero.x, B.hero.y + 2, 22 * B.heroScale, 6.4 * B.heroScale); ctx.fill(); ctx.restore();

    for (var j = 0; j < list.length; j++) drawEnemy(ctx, list[j], t);
    if (!B.hero.dead || B.hero.respawn < 2.2) drawLuna(ctx, B.hero.x, B.hero.y, t);

    // projectiles
    for (var p = 0; p < B.projs.length; p++) drawProjectile(ctx, B.projs[p]);
    // vfx
    for (var v = 0; v < B.vfx.length; v++) drawVfx(ctx, B.vfx[v]);
    // particles
    for (var q = 0; q < B.parts.length; q++) drawParticle(ctx, B.parts[q]);
    // pops
    for (var o = 0; o < B.pops.length; o++) drawPop(ctx, B.pops[o]);

    ctx.restore();

    // flash overlay
    if (B.flash > 0.01) {
      ctx.save(); ctx.globalAlpha = Math.min(0.75, B.flash * 1.2); ctx.fillStyle = B.flashColor;
      ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    // low HP vignette
    if (!B.hero.dead && B.hero.hp / B.hero.maxHp < 0.3) {
      var pulse = 0.25 + 0.15 * Math.sin(t * 6);
      var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.62);
      g.addColorStop(0, 'rgba(255,40,70,0)'); g.addColorStop(1, 'rgba(255,40,70,' + pulse.toFixed(3) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  };

  function drawAmbient(ctx) {
    for (var i = 0; i < B.amb.length; i++) {
      var p = B.amb[i];
      ctx.save();
      if (p.kind === 'petal') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = 'rgba(255,190,225,.72)';
        ell(ctx, 0, 0, p.r, p.r * 0.52); ctx.fill();
      } else if (p.kind === 'snow') {
        ctx.fillStyle = 'rgba(225,245,255,.85)';
        circ(ctx, p.x, p.y, p.r); ctx.fill();
      } else if (p.kind === 'sand') {
        ctx.strokeStyle = 'rgba(255,200,130,.5)'; ctx.lineWidth = p.r * 0.8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 10, p.y - 1); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,110,80,.75)';
        circ(ctx, p.x, p.y, p.r); ctx.fill();
        ctx.fillStyle = 'rgba(255,200,120,.3)';
        circ(ctx, p.x, p.y, p.r * 2.2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawProjectile(ctx, pr) {
    var k = Math.min(1, pr.t / pr.dur);
    var x = pr.x + (pr.tx - pr.x) * k, y = pr.y + (pr.ty - pr.y) * k;
    var dx = pr.tx - pr.x, dy = pr.ty - pr.y;
    var ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    var col = pr.col || '#9fe9ff';
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.strokeStyle = pr.crit ? '#ffe27a' : col; ctx.lineWidth = pr.crit ? 3.4 : 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-6, 0, 14, -1.05, 1.05); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(-8, 0, 9, -0.9, 0.9); ctx.stroke();
    ctx.restore();
  }

  function drawParticle(ctx, p) {
    var a = clamp(p.life / p.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.type === 'coin') {
      ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color; ctx.strokeStyle = '#8a4d06'; ctx.lineWidth = 1;
      ell(ctx, 0, 0, p.size, p.size * Math.abs(Math.cos(p.rot || 0)) * 0.9 + 0.6); ctx.fill(); ctx.stroke();
    } else if (p.type === 'shard') {
      ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(0, -p.size * 1.5); ctx.lineTo(p.size * 0.85, 0); ctx.lineTo(0, p.size * 1.1); ctx.lineTo(-p.size * 0.85, 0); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      circ(ctx, p.x, p.y, p.size * (0.5 + a * 0.5)); ctx.fill();
    }
    ctx.restore();
  }

  function drawPop(ctx, p) {
    var k = 1 - p.life / p.max;
    var a = p.life < 0.25 ? p.life / 0.25 : 1;
    var sc = p.kind === 'crit' ? (0.6 + easeOut(Math.min(1, k * 5)) * 0.75) : p.kind === 'break' ? (0.5 + easeOut(Math.min(1, k * 5)) * 0.8) : (0.7 + easeOut(Math.min(1, k * 6)) * 0.35);
    var size, fill, stroke, font;
    if (p.kind === 'crit') { size = 21; fill = '#ffe45c'; stroke = '#3a1400'; font = '900 21px "LGBlack","Black Han Sans","LGPretendard",sans-serif'; }
    else if (p.kind === 's') { size = 14; fill = '#d8f7ff'; stroke = '#0b2a5e'; font = '900 14px "LGOrbitron","LGPretendard",sans-serif'; }
    else if (p.kind === 'a') { size = 18; fill = '#fff0a8'; stroke = '#4a1200'; font = '900 18px "LGOrbitron","LGPretendard",sans-serif'; }
    else if (p.kind === 'gold') { size = 11; fill = '#ffe08a'; stroke = '#3a1c00'; font = '800 11px "LGOrbitron","LGPretendard",sans-serif'; }
    else if (p.kind === 'break') { size = 24; fill = '#f2fdff'; stroke = '#083a66'; font = '900 24px "LGOrbitron","LGBlack","LGPretendard",sans-serif'; }
    else if (p.kind === 'breakdmg') { size = 17; fill = '#fff3b0'; stroke = '#5a2200'; font = '900 17px "LGOrbitron","LGPretendard",sans-serif'; }
    else if (p.kind === 'burst') { size = 12; fill = '#ffec9a'; stroke = '#5a2a00'; font = '900 12px "LGOrbitron","LGPretendard",sans-serif'; }
    else { size = 13; fill = '#f4fdff'; stroke = '#0b2a5e'; font = '900 13px "LGOrbitron","LGPretendard",sans-serif'; }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y); ctx.scale(sc, sc);
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = (p.kind === 'crit' || p.kind === 'break') ? 5 : 3.4; ctx.strokeStyle = stroke;
    ctx.shadowColor = p.kind === 'crit' ? 'rgba(255,170,40,.9)' : p.kind === 'break' ? 'rgba(120,230,255,.95)' : p.kind === 'breakdmg' || p.kind === 'burst' ? 'rgba(255,200,90,.85)' : 'rgba(0,0,0,.5)'; ctx.shadowBlur = (p.kind === 'crit' || p.kind === 'break' || p.kind === 'breakdmg' || p.kind === 'burst') ? 10 : 3;
    ctx.strokeText(p.text, 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = fill; ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }

  function drawVfx(ctx, fx) {
    var k = clamp(fx.life / fx.max, 0, 1);
    ctx.save();
    if (fx.kind === 'ring') {
      var r = fx.r0 + (fx.r1 - fx.r0) * easeOut(k);
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = fx.color; ctx.lineWidth = fx.w * (1 - k * 0.6);
      ctx.shadowColor = fx.color; ctx.shadowBlur = 10;
      circ(ctx, fx.x, fx.y, r); ctx.stroke();
    } else if (fx.kind === 'slashArc') {
      ctx.globalAlpha = 1 - k;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(-0.5 + k * 0.5);
      var grad = ctx.createLinearGradient(-fx.r, 0, fx.r, 0);
      grad.addColorStop(0, 'rgba(120,230,255,0)'); grad.addColorStop(0.5, '#bff6ff'); grad.addColorStop(1, 'rgba(255,235,160,.9)');
      ctx.strokeStyle = grad; ctx.lineCap = 'round';
      ctx.shadowColor = '#7fe3ff'; ctx.shadowBlur = 18;
      var rr = fx.r * (0.55 + 0.45 * easeOut(k));
      ctx.lineWidth = 14 * (1 - k * 0.55);
      ctx.beginPath(); ctx.arc(0, 0, rr, -1.25, 1.05); ctx.stroke();
      ctx.lineWidth = 4 * (1 - k * 0.5);
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(0, 0, rr - 12, -1.15, 0.95); ctx.stroke();
    } else if (fx.kind === 'meteor') {
      if (fx.t < 0) { ctx.restore(); return; }
      var kk = Math.min(1, fx.t / fx.dur);
      var x = fx.x0 + (fx.x1 - fx.x0) * kk, y = fx.y0 + (fx.y1 - fx.y0) * kk;
      var ang = Math.atan2(fx.y1 - fx.y0, fx.x1 - fx.x0);
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.shadowColor = '#ff9d3a'; ctx.shadowBlur = 20;
      var g2 = ctx.createLinearGradient(-46, 0, 10, 0);
      g2.addColorStop(0, 'rgba(255,140,40,0)'); g2.addColorStop(1, '#ffe9a8');
      ctx.strokeStyle = g2; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#fff3c4'; circ(ctx, 2, 0, 6); ctx.fill();
    } else if (fx.kind === 'tornado') {
      var fade = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, k / 0.12);
      ctx.globalAlpha = fade;
      ctx.translate(fx.x, fx.y);
      for (var i = 0; i < 5; i++) {
        var ph = (fx.life * 2.4 + i * 0.2) % 1;
        var w = 52 * (1 - ph * 0.55), cy = 26 - ph * 62;
        ctx.strokeStyle = 'rgba(150,230,255,' + (0.75 - ph * 0.5).toFixed(2) + ')';
        ctx.lineWidth = 3.2; ctx.shadowColor = '#7fe3ff'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(0, cy, w, w * 0.28, 0, fx.life * 4 + i, fx.life * 4 + i + 3.6); ctx.stroke();
      }
      ctx.globalAlpha = fade * 0.5;
      var lg = ctx.createRadialGradient(0, -10, 4, 0, -10, 70);
      lg.addColorStop(0, 'rgba(190,245,255,.7)'); lg.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = lg; circ(ctx, 0, -10, 70); ctx.fill();
    } else if (fx.kind === 'shatter') {
      ctx.globalAlpha = (1 - k) * 0.92;
      ctx.translate(fx.x, fx.y);
      var sr = fx.r * (0.45 + easeOut(k) * 0.95);
      ctx.shadowColor = '#8ff0ff'; ctx.shadowBlur = 14;
      ctx.lineWidth = 4.2 * (1 - k) + 1;
      ctx.strokeStyle = 'rgba(185,246,255,.95)';
      for (var sI = 0; sI < 10; sI++) {
        var sa = sI / 10 * 6.2832 + 0.35;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * sr * 0.58, Math.sin(sa) * sr * 0.58);
        ctx.lineTo(Math.cos(sa + 0.16) * sr, Math.sin(sa + 0.16) * sr);
        ctx.lineTo(Math.cos(sa + 0.36) * sr * 0.75, Math.sin(sa + 0.36) * sr * 0.75);
        ctx.stroke();
      }
      ctx.shadowColor = '#ffe27a';
      ctx.strokeStyle = 'rgba(255,232,140,.92)';
      ctx.lineWidth = 3 * (1 - k) + 0.8;
      circ(ctx, 0, 0, sr * 0.96); ctx.stroke();
      ctx.globalAlpha = (1 - k) * 0.5;
      var bgl = ctx.createRadialGradient(0, 0, 4, 0, 0, sr * 1.1);
      bgl.addColorStop(0, 'rgba(200,248,255,.85)'); bgl.addColorStop(0.6, 'rgba(140,220,255,.25)'); bgl.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = bgl; circ(ctx, 0, 0, sr * 1.1); ctx.fill();
    } else if (fx.kind === 'moonburst') {
      ctx.globalAlpha = (1 - k) * 0.95;
      ctx.translate(fx.x, fx.y);
      var rg = ctx.createRadialGradient(0, 0, 8, 0, 0, 60 + k * 190);
      rg.addColorStop(0, 'rgba(255,250,220,.95)'); rg.addColorStop(0.35, 'rgba(255,220,130,.6)'); rg.addColorStop(1, 'rgba(170,120,255,0)');
      ctx.fillStyle = rg; circ(ctx, 0, 0, 60 + k * 190); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,190,.9)'; ctx.lineWidth = 6 * (1 - k);
      circ(ctx, 0, 0, 20 + easeOut(k) * 170); ctx.stroke();
      // moon beam
      ctx.globalAlpha = (1 - k) * 0.55;
      var bg = ctx.createLinearGradient(0, -B.H, 0, 0);
      bg.addColorStop(0, 'rgba(255,240,200,.0)'); bg.addColorStop(1, 'rgba(255,240,200,.8)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(-16, -B.H); ctx.lineTo(16, -B.H); ctx.lineTo(46, 0); ctx.lineTo(-46, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- Luna ---------------- */
  function drawLuna(ctx, x, y, t) {
    if (B.imgs.luna) { drawLunaSprite(ctx, x, y, t); return; }
    var s = B.heroScale;
    var h = B.hero;
    var C = LG.calc();
    var w = LG.WEAPON_BY_ID[LG.state.equipped];
    var glow = w ? LG.RARITIES[w.rar].color : '#ffe08a';
    var breath = Math.sin(t * 2.6) * 0.8;
    var cast = h.castT > 0 ? Math.sin((0.2 - h.castT) / 0.2 * Math.PI) : 0;
    var atk = h.atkAnim > 0 ? Math.sin((0.18 - h.atkAnim) / 0.18 * Math.PI) : 0;
    var facing = 1;

    ctx.save();
    ctx.translate(x, y);
    // aura
    var auraPulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    var ag = ctx.createRadialGradient(0, -50 * s, 6, 0, -50 * s, 76 * s);
    ag.addColorStop(0, hexA(glow, 0.34 * auraPulse));
    ag.addColorStop(0.5, hexA(glow, 0.12 * auraPulse));
    ag.addColorStop(1, hexA(glow, 0));
    ctx.fillStyle = ag; circ(ctx, 0, -50 * s, 76 * s); ctx.fill();

    if (B.buffs.frenzy > 0) {
      var fg = ctx.createRadialGradient(0, -52 * s, 10, 0, -52 * s, 86 * s);
      fg.addColorStop(0, 'rgba(255,190,90,.42)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg; circ(ctx, 0, -52 * s, 86 * s); ctx.fill();
    }

    ctx.scale(s, s);
    ctx.translate(0, -breath);
    // slight cast lean
    if (cast > 0) ctx.rotate(-0.05 * cast);

    // ---- long back hair ----
    var hairG = ctx.createLinearGradient(0, -100, 0, -10);
    hairG.addColorStop(0, '#eef0ff'); hairG.addColorStop(0.55, '#bfc6f4'); hairG.addColorStop(1, '#7f88d8');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(-13, -86);
    ctx.bezierCurveTo(-30, -78, -34, -44, -27, -18 + breath);
    ctx.bezierCurveTo(-22, -12, -16, -22, -15, -34);
    ctx.lineTo(-14, -70); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -86);
    ctx.bezierCurveTo(26, -78, 30, -50, 25, -24 + breath);
    ctx.bezierCurveTo(20, -18, 15, -26, 15, -38);
    ctx.lineTo(14, -70); ctx.closePath(); ctx.fill();

    // ---- small pointed fox ears (v1.1 fox-spirit sorceress — no bunny ears) ----
    drawEar(ctx, -6.2, -92, -0.34, breath + cast * 2);
    drawEar(ctx, 6.6, -92, 0.34, breath + cast * 2);

    // ---- legs ----
    ctx.fillStyle = '#f4f6ff';
    rr(ctx, -9, -20, 7, 15, 3); ctx.fill();
    rr(ctx, 2.5, -20, 7, 15, 3); ctx.fill();
    // boots
    ctx.fillStyle = '#ffffff'; rr(ctx, -10.5, -8, 9.5, 7.5, 3); ctx.fill(); rr(ctx, 1.5, -8, 9.5, 7.5, 3); ctx.fill();
    ctx.fillStyle = '#ffd76a'; rr(ctx, -10.5, -8, 9.5, 2.2, 1.5); ctx.fill(); rr(ctx, 1.5, -8, 9.5, 2.2, 1.5); ctx.fill();

    // ---- robe / dress ----
    var robeG = ctx.createLinearGradient(0, -66, 0, -8);
    robeG.addColorStop(0, '#ffffff'); robeG.addColorStop(0.7, '#eef1ff'); robeG.addColorStop(1, '#cdd6f7');
    ctx.fillStyle = robeG;
    ctx.beginPath();
    ctx.moveTo(-12, -64);
    ctx.quadraticCurveTo(-19, -40, -22, -13);
    ctx.quadraticCurveTo(0, -8, 22, -13);
    ctx.quadraticCurveTo(19, -40, 12, -64);
    ctx.closePath(); ctx.fill();
    // inner navy dress
    ctx.fillStyle = '#2a2f78';
    ctx.beginPath();
    ctx.moveTo(-5, -40); ctx.lineTo(-12, -13); ctx.quadraticCurveTo(0, -9.5, 12, -13); ctx.lineTo(5, -40);
    ctx.closePath(); ctx.fill();
    // gold trim
    ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -13); ctx.quadraticCurveTo(0, -8, 22, -13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -64); ctx.quadraticCurveTo(-16, -48, -18, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -64); ctx.quadraticCurveTo(16, -48, 18, -34); ctx.stroke();
    // moon emblem on skirt
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); ctx.arc(0, -22, 4.2, 0.6, 5.2); ctx.fill();
    ctx.fillStyle = '#2a2f78'; ctx.beginPath(); ctx.arc(1.6, -23.2, 3.4, 0, 6.3); ctx.fill();

    // ---- cape collar ----
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-14, -64); ctx.quadraticCurveTo(-22, -46, -25, -26); ctx.quadraticCurveTo(-19, -30, -17, -46); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -64); ctx.quadraticCurveTo(22, -46, 25, -26); ctx.quadraticCurveTo(19, -30, 17, -46); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-14, -64); ctx.quadraticCurveTo(-22, -46, -25, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -64); ctx.quadraticCurveTo(22, -46, 25, -26); ctx.stroke();

    // ---- staff + right arm ----
    ctx.save();
    ctx.translate(20, -46);
    ctx.rotate(-0.16 + atk * 0.24 + cast * 0.2);
    // rod
    var rodG = ctx.createLinearGradient(0, -26, 0, 26);
    rodG.addColorStop(0, '#ffe9a8'); rodG.addColorStop(0.5, '#d9902e'); rodG.addColorStop(1, '#8c5a1c');
    ctx.strokeStyle = rodG; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, 26); ctx.lineTo(5, -26); ctx.stroke();
    // crescent head
    ctx.save();
    ctx.translate(7, -36);
    ctx.shadowColor = glow; ctx.shadowBlur = 14;
    var cg = ctx.createLinearGradient(-12, -15, 12, 15);
    cg.addColorStop(0, '#fff6c9'); cg.addColorStop(0.5, '#ffd24a'); cg.addColorStop(1, '#e08a12');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0.5, 5.1);
    ctx.arc(5.6, 0, 11, 4.35, 1.25, true);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = glow;
    circ(ctx, 0.5, 0, 3.2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    circ(ctx, -0.6, -1, 1.2); ctx.fill();
    ctx.restore();
    ctx.restore();
    // arm
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, -58); ctx.quadraticCurveTo(19, -54, 22, -50); ctx.stroke();
    ctx.fillStyle = '#ffe0d2'; circ(ctx, 23, -49.5, 2.8); ctx.fill();

    // left arm
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-11, -58); ctx.quadraticCurveTo(-17, -50, -15, -42); ctx.stroke();
    ctx.fillStyle = '#ffe0d2'; circ(ctx, -15, -41, 2.6); ctx.fill();

    // ---- head ----
    // back hair cap
    ctx.fillStyle = hairG;
    circ(ctx, 0, -80, 17.5); ctx.fill();
    // face
    var skinG = ctx.createLinearGradient(0, -94, 0, -62);
    skinG.addColorStop(0, '#fff3ea'); skinG.addColorStop(1, '#ffdcc8');
    ctx.fillStyle = skinG;
    ell(ctx, 0, -78, 14.2, 14.6); ctx.fill();
    // bangs
    ctx.fillStyle = '#c9cffa';
    ctx.beginPath();
    ctx.moveTo(-15, -84);
    ctx.quadraticCurveTo(-15, -98, 0, -98);
    ctx.quadraticCurveTo(15, -98, 15, -84);
    ctx.quadraticCurveTo(9, -88, 5, -82);
    ctx.quadraticCurveTo(1, -89, -4, -82);
    ctx.quadraticCurveTo(-9, -88, -15, -84);
    ctx.closePath(); ctx.fill();
    // side locks
    ctx.beginPath(); ctx.moveTo(-14, -86); ctx.quadraticCurveTo(-20, -74, -15, -62); ctx.quadraticCurveTo(-12, -72, -12, -82); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -86); ctx.quadraticCurveTo(20, -74, 15, -62); ctx.quadraticCurveTo(12, -72, 12, -82); ctx.closePath(); ctx.fill();

    // eyes
    var blink = (t % 3.6) < 0.1;
    if (!blink) {
      ctx.fillStyle = '#2a3d9e';
      ell(ctx, -6.4, -78, 3.2, 4.2); ctx.fill();
      ell(ctx, 6.4, -78, 3.2, 4.2); ctx.fill();
      ctx.fillStyle = '#64b8ff';
      ell(ctx, -6.4, -76.6, 2.2, 2.6); ctx.fill();
      ell(ctx, 6.4, -76.6, 2.2, 2.6); ctx.fill();
      ctx.fillStyle = '#ffffff';
      circ(ctx, -7.3, -79.6, 1.25); ctx.fill();
      circ(ctx, 5.5, -79.6, 1.25); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      circ(ctx, -5.6, -75.6, 0.7); ctx.fill();
      circ(ctx, 7.2, -75.6, 0.7); ctx.fill();
    } else {
      ctx.strokeStyle = '#2a3d9e'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-9.2, -78); ctx.lineTo(-3.6, -78); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3.6, -78); ctx.lineTo(9.2, -78); ctx.stroke();
    }
    // blush
    ctx.fillStyle = 'rgba(255,150,170,.45)';
    ell(ctx, -10, -72.5, 3, 1.8); ctx.fill(); ell(ctx, 10, -72.5, 3, 1.8); ctx.fill();
    // mouth
    ctx.strokeStyle = '#b2506a'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-1.6, -70.4); ctx.quadraticCurveTo(0, -69, 1.6, -70.4); ctx.stroke();

    // hit flash
    if (h.hitT > 0.12) {
      ctx.save(); ctx.globalAlpha = (h.hitT - 0.12) * 5 * 0.55; ctx.fillStyle = '#ff5c7a';
      circ(ctx, 0, -54, 34); ctx.fill(); ctx.restore();
    }
    // speed buff streaks
    if (B.buffs.speed > 0) {
      ctx.strokeStyle = 'rgba(140,255,205,.8)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (var i = 0; i < 4; i++) {
        var yy = -24 - i * 16, ox = -26 - ((t * 90 + i * 13) % 22);
        ctx.beginPath(); ctx.moveTo(ox, yy); ctx.lineTo(ox + 16, yy); ctx.stroke();
      }
    }
    ctx.restore();

    // shield dome
    if (B.buffs.shield > 0 && B.buffs.shieldVal > 0) {
      var pulse = 0.75 + 0.25 * Math.sin(t * 5);
      ctx.save();
      ctx.translate(x, y - 52 * s);
      ctx.globalAlpha = 0.28 + 0.12 * pulse;
      var sg = ctx.createRadialGradient(0, 0, 30 * s, 0, 0, 54 * s);
      sg.addColorStop(0, 'rgba(200,160,255,.05)'); sg.addColorStop(0.8, 'rgba(190,150,255,.55)'); sg.addColorStop(1, 'rgba(220,190,255,.9)');
      ctx.fillStyle = sg; circ(ctx, 0, 0, 54 * s); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#d9bdff'; ctx.lineWidth = 2; ctx.shadowColor = '#b48cff'; ctx.shadowBlur = 12;
      circ(ctx, 0, 0, 54 * s); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEar(ctx, x, y, rot, wob) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot + Math.sin(wob * 0.1) * 0.03);
    // short pointed fox ear (triangular, white tipped)
    ctx.fillStyle = '#b9c1f2';
    ctx.beginPath(); ctx.moveTo(-5.6, 4); ctx.lineTo(-1.4, -11); ctx.lineTo(5.8, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6fb';
    ctx.beginPath(); ctx.moveTo(-3.4, 2.4); ctx.lineTo(-1.4, -7.2); ctx.lineTo(2.6, 1.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function hexA(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(255,224,138,' + a + ')';
    var h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ---------------- Luna (anime sprite) ---------------- */
  function drawLunaSprite(ctx, x, y, t) {
    var s = B.heroScale, h = B.hero, spr = B.imgs.luna;
    var w = LG.WEAPON_BY_ID[LG.state.equipped];
    var glow = w ? LG.RARITIES[w.rar].color : '#ffe08a';
    var H = 112 * s, W = H * spr.width / spr.height;
    var breath = Math.sin(t * 2.6) * 1.5 * s;
    var cast = h.castT > 0 ? Math.sin((0.2 - h.castT) / 0.2 * Math.PI) : 0;
    var atk = h.atkAnim > 0 ? Math.sin((0.18 - h.atkAnim) / 0.18 * Math.PI) : 0;
    var hitK = h.hitT > 0 ? Math.sin(clamp((0.25 - h.hitT) / 0.25, 0, 1) * Math.PI) : 0;

    ctx.save();
    ctx.translate(x, y);
    // rarity aura
    var auraPulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    var ag = ctx.createRadialGradient(0, -H * 0.5, 6, 0, -H * 0.5, H * 0.86);
    ag.addColorStop(0, hexA(glow, 0.30 * auraPulse));
    ag.addColorStop(0.5, hexA(glow, 0.10 * auraPulse));
    ag.addColorStop(1, hexA(glow, 0));
    ctx.fillStyle = ag; circ(ctx, 0, -H * 0.5, H * 0.86); ctx.fill();
    if (B.buffs.frenzy > 0) {
      var fg = ctx.createRadialGradient(0, -H * 0.52, 10, 0, -H * 0.52, H * 0.95);
      fg.addColorStop(0, 'rgba(255,190,90,.42)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg; circ(ctx, 0, -H * 0.52, H * 0.95); ctx.fill();
    }
    // starlight orb staff glow (new v1.1 lunar fox-sorceress sprite: orb sits upper-left, ~19% x, ~12% y)
    var gx = -W * 0.31, gy = -H * 0.88;
    var gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 30 * s);
    gg.addColorStop(0, hexA(glow, 0.55 + 0.3 * Math.sin(t * 5)));
    gg.addColorStop(0.4, hexA(glow, 0.24));
    gg.addColorStop(1, hexA(glow, 0));
    ctx.fillStyle = gg; circ(ctx, gx, gy, 30 * s); ctx.fill();

    // breathing bob + cast/attack lean + squash & stretch
    ctx.translate(6 * cast * s + 7 * atk * s, breath);
    ctx.rotate(-0.05 * cast - 0.03 * atk);
    var sx = 1 + 0.035 * cast + 0.03 * atk + 0.012 * Math.sin(t * 2.6);
    var sy = 1 - 0.03 * cast - 0.02 * atk + 0.015 * Math.sin(t * 2.6 + 0.9);
    ctx.scale(sx, sy);
    ctx.drawImage(spr, -W / 2, -H, W, H);
    if (hitK > 0) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hitK * 0.55;
      ctx.drawImage(spr, -W / 2, -H, W, H);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    if (B.buffs.speed > 0) {
      ctx.strokeStyle = 'rgba(140,255,205,.85)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (var i = 0; i < 4; i++) {
        var yy = -H * 0.2 - i * H * 0.16, ox = -W * 0.5 - 6 - ((t * 90 + i * 13) % 22);
        ctx.beginPath(); ctx.moveTo(ox, yy); ctx.lineTo(ox + 16, yy); ctx.stroke();
      }
    }
    ctx.restore();

    // shield dome
    if (B.buffs.shield > 0 && B.buffs.shieldVal > 0) {
      var pulse = 0.75 + 0.25 * Math.sin(t * 5);
      var rad = H * 0.64;
      ctx.save();
      ctx.translate(x, y - H * 0.5);
      ctx.globalAlpha = 0.28 + 0.12 * pulse;
      var sg = ctx.createRadialGradient(0, 0, rad * 0.55, 0, 0, rad);
      sg.addColorStop(0, 'rgba(200,160,255,.05)'); sg.addColorStop(0.8, 'rgba(190,150,255,.55)'); sg.addColorStop(1, 'rgba(220,190,255,.9)');
      ctx.fillStyle = sg; circ(ctx, 0, 0, rad); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#d9bdff'; ctx.lineWidth = 2; ctx.shadowColor = '#b48cff'; ctx.shadowBlur = 12;
      circ(ctx, 0, 0, rad); ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------------- enemies ---------------- */
  function drawEnemy(ctx, e, t) {
    var spr = B.imgs[e.type === 'midboss' ? 'knight' : e.type];
    if (spr) { drawEnemySprite(ctx, e, spr, t); return; }
    var sz = e.size;
    var pal = e.pal || e.ch.pal[e.type] || e.ch.pal.slime;
    var lunge = e.lunge > 0 ? Math.sin((0.22 - e.lunge) / 0.22 * Math.PI) : 0;
    ctx.save();
    ctx.translate(e.x - lunge * 10 * B.unit, e.y);
    var squash = 1 + Math.sin(e.phase) * 0.045;
    var flash = e.flash > 0;

    if (e.type === 'slime') {
      // blob
      var w = sz * 0.56, hh = sz * 0.44 * squash;
      var g = ctx.createLinearGradient(0, -hh * 2, 0, 0);
      g.addColorStop(0, pal[0]); g.addColorStop(0.65, pal[1]); g.addColorStop(1, pal[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w, 0);
      ctx.bezierCurveTo(-w * 1.05, -hh * 1.5, -w * 0.55, -hh * 2.05, 0, -hh * 2.05);
      ctx.bezierCurveTo(w * 0.55, -hh * 2.05, w * 1.05, -hh * 1.5, w, 0);
      ctx.quadraticCurveTo(0, hh * 0.28, -w, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(10,6,30,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
      // highlight
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ell(ctx, -w * 0.35, -hh * 1.55, w * 0.3, hh * 0.24); ctx.fill();
      // horns
      ctx.fillStyle = pal[2];
      ctx.beginPath(); ctx.moveTo(-w * 0.55, -hh * 1.8); ctx.lineTo(-w * 0.72, -hh * 2.45); ctx.lineTo(-w * 0.28, -hh * 1.95); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w * 0.55, -hh * 1.8); ctx.lineTo(w * 0.72, -hh * 2.45); ctx.lineTo(w * 0.28, -hh * 1.95); ctx.closePath(); ctx.fill();
      // eyes
      ctx.fillStyle = '#fff3b0'; ctx.shadowColor = pal[2]; ctx.shadowBlur = 8;
      ell(ctx, -w * 0.34, -hh * 1.05, w * 0.17, hh * 0.3); ctx.fill();
      ell(ctx, w * 0.34, -hh * 1.05, w * 0.17, hh * 0.3); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#2a1050';
      ell(ctx, -w * 0.34, -hh * 1.02, w * 0.07, hh * 0.15); ctx.fill();
      ell(ctx, w * 0.34, -hh * 1.02, w * 0.07, hh * 0.15); ctx.fill();
    } else if (e.type === 'goblin') {
      var w2 = sz * 0.42, h2 = sz * 0.52 * squash;
      // legs
      ctx.fillStyle = pal[1];
      rr(ctx, -w2 * 0.55, -h2 * 0.3, w2 * 0.42, h2 * 0.34, 3); ctx.fill();
      rr(ctx, w2 * 0.15, -h2 * 0.3, w2 * 0.42, h2 * 0.34, 3); ctx.fill();
      // body
      var g2 = ctx.createLinearGradient(0, -h2 * 1.9, 0, 0);
      g2.addColorStop(0, pal[0]); g2.addColorStop(1, pal[1]);
      ctx.fillStyle = g2;
      ell(ctx, 0, -h2 * 1.05, w2, h2); ctx.fill();
      ctx.strokeStyle = 'rgba(10,6,30,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
      // ears
      ctx.fillStyle = pal[0];
      ctx.beginPath(); ctx.moveTo(-w2 * 0.82, -h2 * 1.35); ctx.lineTo(-w2 * 1.5, -h2 * 1.6); ctx.lineTo(-w2 * 0.78, -h2 * 1.0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w2 * 0.82, -h2 * 1.35); ctx.lineTo(w2 * 1.5, -h2 * 1.6); ctx.lineTo(w2 * 0.78, -h2 * 1.0); ctx.closePath(); ctx.fill();
      // horns
      ctx.fillStyle = pal[2];
      ctx.beginPath(); ctx.moveTo(-w2 * 0.45, -h2 * 1.86); ctx.lineTo(-w2 * 0.6, -h2 * 2.3); ctx.lineTo(-w2 * 0.18, -h2 * 1.96); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w2 * 0.45, -h2 * 1.86); ctx.lineTo(w2 * 0.6, -h2 * 2.3); ctx.lineTo(w2 * 0.18, -h2 * 1.96); ctx.closePath(); ctx.fill();
      // eyes
      ctx.fillStyle = '#fff0a0'; ctx.shadowColor = pal[2]; ctx.shadowBlur = 6;
      ell(ctx, -w2 * 0.36, -h2 * 1.25, w2 * 0.17, h2 * 0.14); ctx.fill();
      ell(ctx, w2 * 0.36, -h2 * 1.25, w2 * 0.17, h2 * 0.14); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#26103c';
      circ(ctx, -w2 * 0.34, -h2 * 1.25, w2 * 0.07); ctx.fill(); circ(ctx, w2 * 0.38, -h2 * 1.25, w2 * 0.07); ctx.fill();
      // fang mouth
      ctx.fillStyle = '#2a103c';
      ell(ctx, 0, -h2 * 0.88, w2 * 0.3, h2 * 0.1); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-w2 * 0.12, -h2 * 0.92); ctx.lineTo(-w2 * 0.04, -h2 * 0.78); ctx.lineTo(w2 * 0.02, -h2 * 0.92); ctx.closePath(); ctx.fill();
      // dagger
      ctx.save();
      ctx.translate(w2 * 0.9, -h2 * 0.95); ctx.rotate(-0.5 + lunge * 0.8);
      ctx.fillStyle = '#e8eeff'; ctx.strokeStyle = '#55628f'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(sz * 0.2, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (e.type === 'knight' || e.type === 'midboss') {
      var w3 = sz * 0.42, h3 = sz * 0.52 * squash;
      // legs
      ctx.fillStyle = pal[1];
      rr(ctx, -w3 * 0.55, -h3 * 0.35, w3 * 0.42, h3 * 0.38, 3); ctx.fill();
      rr(ctx, w3 * 0.15, -h3 * 0.35, w3 * 0.42, h3 * 0.38, 3); ctx.fill();
      // cape
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.moveTo(-w3 * 0.7, -h3 * 1.75); ctx.quadraticCurveTo(-w3 * 1.35, -h3 * 0.9, -w3 * 0.95, -h3 * 0.15);
      ctx.lineTo(-w3 * 0.3, -h3 * 0.35); ctx.closePath(); ctx.fill();
      // body armor
      var g3 = ctx.createLinearGradient(0, -h3 * 1.95, 0, 0);
      g3.addColorStop(0, pal[0]); g3.addColorStop(0.6, pal[1]); g3.addColorStop(1, '#161c46');
      ctx.fillStyle = g3;
      ell(ctx, 0, -h3 * 1.05, w3, h3); ctx.fill();
      ctx.strokeStyle = 'rgba(8,6,30,.65)'; ctx.lineWidth = 1.5; ctx.stroke();
      // chest emblem
      ctx.fillStyle = pal[2]; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(0, -h3 * 0.95, w3 * 0.22, 0.6, 5.2); ctx.fill(); ctx.globalAlpha = 1;
      // pauldrons
      ctx.fillStyle = pal[0];
      ell(ctx, -w3 * 0.95, -h3 * 1.55, w3 * 0.36, h3 * 0.24); ctx.fill();
      ell(ctx, w3 * 0.95, -h3 * 1.55, w3 * 0.36, h3 * 0.24); ctx.fill();
      // helmet
      ctx.fillStyle = pal[0];
      ell(ctx, 0, -h3 * 1.72, w3 * 0.7, h3 * 0.52); ctx.fill();
      ctx.strokeStyle = 'rgba(8,6,30,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
      // visor
      ctx.fillStyle = '#0c1030';
      rr(ctx, -w3 * 0.5, -h3 * 1.82, w3 * 1.0, h3 * 0.24, 2.5); ctx.fill();
      ctx.fillStyle = pal[2]; ctx.shadowColor = pal[2]; ctx.shadowBlur = 7;
      ell(ctx, -w3 * 0.22, -h3 * 1.7, w3 * 0.11, h3 * 0.08); ctx.fill();
      ell(ctx, w3 * 0.22, -h3 * 1.7, w3 * 0.11, h3 * 0.08); ctx.fill();
      ctx.shadowBlur = 0;
      // plume
      ctx.fillStyle = '#ff7aa8';
      ctx.beginPath(); ctx.moveTo(0, -h3 * 2.2); ctx.quadraticCurveTo(w3 * 0.4, -h3 * 2.75, w3 * 0.02, -h3 * 2.42); ctx.quadraticCurveTo(-w3 * 0.2, -h3 * 2.35, 0, -h3 * 2.2); ctx.closePath(); ctx.fill();
      // shield
      ctx.save();
      ctx.translate(-w3 * 1.02, -h3 * 0.98);
      ctx.fillStyle = pal[1]; ctx.strokeStyle = pal[2]; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -h3 * 0.42); ctx.lineTo(w3 * 0.4, -h3 * 0.28); ctx.lineTo(w3 * 0.34, h3 * 0.16); ctx.quadraticCurveTo(w3 * 0.05, h3 * 0.42, 0, h3 * 0.46);
      ctx.quadraticCurveTo(-w3 * 0.05, h3 * 0.42, -w3 * 0.34, h3 * 0.16); ctx.lineTo(-w3 * 0.4, -h3 * 0.28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // sword
      ctx.save();
      ctx.translate(w3 * 0.98, -h3 * 1.05); ctx.rotate(-0.55 + lunge * 0.9);
      ctx.strokeStyle = pal[2]; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.shadowColor = pal[2]; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h3 * 0.95); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = '#c9973a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(4, -3); ctx.stroke();
      ctx.restore();
      if (e.type === 'midboss') {
        var ca = ctx.createRadialGradient(0, -h3, 6, 0, -h3, w3 * 2.4);
        ca.addColorStop(0, 'rgba(255,210,110,.34)'); ca.addColorStop(1, 'rgba(255,160,60,0)');
        ctx.fillStyle = ca; circ(ctx, 0, -h3, w3 * 2.4); ctx.fill();
        ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#8a4d06'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-w3 * 0.44, -h3 * 2.1); ctx.lineTo(-w3 * 0.52, -h3 * 2.56); ctx.lineTo(-w3 * 0.22, -h3 * 2.3);
        ctx.lineTo(0, -h3 * 2.68); ctx.lineTo(w3 * 0.22, -h3 * 2.3); ctx.lineTo(w3 * 0.52, -h3 * 2.56); ctx.lineTo(w3 * 0.44, -h3 * 2.1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff4f6a'; circ(ctx, 0, -h3 * 2.36, w3 * 0.08); ctx.fill();
      }
    } else {
      // BOSS
      var w4 = sz * 0.5, h4 = sz * 0.6 * squash;
      // dark aura
      var ba = ctx.createRadialGradient(0, -h4 * 1.1, 6, 0, -h4 * 1.1, w4 * 2.4);
      ba.addColorStop(0, 'rgba(255,80,120,.30)'); ba.addColorStop(0.5, 'rgba(120,60,220,.18)'); ba.addColorStop(1, 'rgba(60,20,120,0)');
      ctx.fillStyle = ba; circ(ctx, 0, -h4 * 1.1, w4 * 2.4); ctx.fill();
      // wings / cape
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.moveTo(-w4 * 0.7, -h4 * 1.7); ctx.quadraticCurveTo(-w4 * 2.0, -h4 * 1.9, -w4 * 1.7, -h4 * 0.5);
      ctx.quadraticCurveTo(-w4 * 1.3, -h4 * 0.55, -w4 * 0.7, -h4 * 0.4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w4 * 0.7, -h4 * 1.7); ctx.quadraticCurveTo(w4 * 2.0, -h4 * 1.9, w4 * 1.7, -h4 * 0.5);
      ctx.quadraticCurveTo(w4 * 1.3, -h4 * 0.55, w4 * 0.7, -h4 * 0.4); ctx.closePath(); ctx.fill();
      // body
      var g4 = ctx.createLinearGradient(0, -h4 * 1.95, 0, 0);
      g4.addColorStop(0, pal[0]); g4.addColorStop(0.6, pal[1]); g4.addColorStop(1, '#12082c');
      ctx.fillStyle = g4;
      ell(ctx, 0, -h4 * 1.0, w4, h4); ctx.fill();
      ctx.strokeStyle = 'rgba(6,4,24,.75)'; ctx.lineWidth = 2; ctx.stroke();
      // belly glow
      ctx.fillStyle = pal[2]; ctx.globalAlpha = 0.35 + 0.1 * Math.sin(e.phase * 2);
      ell(ctx, 0, -h4 * 0.8, w4 * 0.34, h4 * 0.3); ctx.fill(); ctx.globalAlpha = 1;
      // big horns
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.moveTo(-w4 * 0.55, -h4 * 1.86); ctx.quadraticCurveTo(-w4 * 1.15, -h4 * 2.3, -w4 * 0.62, -h4 * 2.62); ctx.quadraticCurveTo(-w4 * 0.5, -h4 * 2.2, -w4 * 0.22, -h4 * 1.98); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w4 * 0.55, -h4 * 1.86); ctx.quadraticCurveTo(w4 * 1.15, -h4 * 2.3, w4 * 0.62, -h4 * 2.62); ctx.quadraticCurveTo(w4 * 0.5, -h4 * 2.2, w4 * 0.22, -h4 * 1.98); ctx.closePath(); ctx.fill();
      // crown
      ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#8a4d06'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-w4 * 0.42, -h4 * 2.02); ctx.lineTo(-w4 * 0.46, -h4 * 2.34); ctx.lineTo(-w4 * 0.2, -h4 * 2.16);
      ctx.lineTo(0, -h4 * 2.44); ctx.lineTo(w4 * 0.2, -h4 * 2.16); ctx.lineTo(w4 * 0.46, -h4 * 2.34); ctx.lineTo(w4 * 0.42, -h4 * 2.02);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // eyes
      ctx.fillStyle = '#fff0a0'; ctx.shadowColor = '#ff5577'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(-w4 * 0.52, -h4 * 1.38); ctx.lineTo(-w4 * 0.16, -h4 * 1.24); ctx.lineTo(-w4 * 0.5, -h4 * 1.1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w4 * 0.52, -h4 * 1.38); ctx.lineTo(w4 * 0.16, -h4 * 1.24); ctx.lineTo(w4 * 0.5, -h4 * 1.1); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#ff3355';
      circ(ctx, -w4 * 0.38, -h4 * 1.24, w4 * 0.07); ctx.fill(); circ(ctx, w4 * 0.38, -h4 * 1.24, w4 * 0.07); ctx.fill();
      // jagged mouth
      ctx.fillStyle = '#14062c';
      ctx.beginPath(); ctx.moveTo(-w4 * 0.38, -h4 * 0.88); ctx.lineTo(-w4 * 0.24, -h4 * 0.74); ctx.lineTo(-w4 * 0.1, -h4 * 0.88);
      ctx.lineTo(w4 * 0.06, -h4 * 0.74); ctx.lineTo(w4 * 0.2, -h4 * 0.88); ctx.lineTo(w4 * 0.36, -h4 * 0.74); ctx.lineTo(w4 * 0.42, -h4 * 0.92);
      ctx.quadraticCurveTo(0, -h4 * 0.8, -w4 * 0.38, -h4 * 0.88); ctx.closePath(); ctx.fill();
      // claw arm
      ctx.save();
      ctx.translate(w4 * 1.0, -h4 * 0.95); ctx.rotate(lunge * 0.9);
      ctx.strokeStyle = pal[0]; ctx.lineWidth = w4 * 0.22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w4 * 0.4, -h4 * 0.1, w4 * 0.66, h4 * 0.1); ctx.stroke();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.moveTo(w4 * 0.6, h4 * 0.02); ctx.lineTo(w4 * 0.92, h4 * 0.12); ctx.lineTo(w4 * 0.62, h4 * 0.2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // hit flash overlay
    if (flash) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.62, e.flash * 5.2);
      ctx.fillStyle = '#ffffff';
      ell(ctx, e.x - lunge * 10 * B.unit, e.y - sz * 0.52, sz * 0.5, sz * 0.6); ctx.fill();
      ctx.restore();
    }

    // slow tint
    if (e.slow > 0 && !flash) {
      ctx.save();
      ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 8);
      ctx.fillStyle = '#7fe3ff';
      ell(ctx, e.x, e.y - sz * 0.5, sz * 0.5, sz * 0.58); ctx.fill();
      ctx.restore();
    }

    // HP bar (not for full-hp trash)
    if (!e.boss && e.hp < e.maxHp) {
      var bw = Math.max(26, sz * 0.72), bh = 3.4;
      var bx = e.x - bw / 2, by = e.y - e.h * 1.12 - 6;
      ctx.save();
      ctx.fillStyle = 'rgba(6,9,30,.82)'; rr(ctx, bx - 1, by - 1, bw + 2, bh + 2, 2.4); ctx.fill();
      var hpk = clamp(e.hp / e.maxHp, 0, 1);
      var hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      hg.addColorStop(0, '#ff6b7d'); hg.addColorStop(1, '#ff2f4a');
      ctx.fillStyle = hg; rr(ctx, bx, by, Math.max(2, bw * hpk), bh, 2); ctx.fill();
      ctx.restore();
    }
  }

  /* ---------------- enemy sprites ---------------- */
  function drawEnemySprite(ctx, e, spr, t) {
    var h = e.h, w = h * spr.width / spr.height;
    var lunge = e.lunge > 0 ? Math.sin((0.22 - e.lunge) / 0.22 * Math.PI) : 0;
    var pal = e.pal || e.ch.pal[e.type] || e.ch.pal.slime;
    var squash = 1 + Math.sin(e.phase) * 0.05;
    var bob = Math.abs(Math.sin(e.phase)) * 1.6 * B.unit;
    var x = e.x - lunge * 12 * B.unit;

    ctx.save();
    // chapter-tinted ground glow
    var gg = ctx.createRadialGradient(e.x, e.y - 2, 2, e.x, e.y - 2, w * 0.66);
    gg.addColorStop(0, hexA(pal[0], 0.36)); gg.addColorStop(1, hexA(pal[0], 0));
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.ellipse(e.x, e.y - 2, w * 0.66, w * 0.22, 0, 0, 6.2832); ctx.fill();
    if (e.type === 'midboss') {
      var mg = ctx.createRadialGradient(e.x, e.y - h * 0.5, 4, e.x, e.y - h * 0.5, h * 0.72);
      mg.addColorStop(0, 'rgba(255,214,120,.34)'); mg.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = mg; circ(ctx, e.x, e.y - h * 0.5, h * 0.72); ctx.fill();
    }
    if (e.boss) {
      var bg = ctx.createRadialGradient(e.x, e.y - h * 0.5, 6, e.x, e.y - h * 0.5, h * 0.78);
      bg.addColorStop(0, hexA(pal[0], 0.4 + 0.1 * Math.sin(e.phase * 2))); bg.addColorStop(1, hexA(pal[0], 0));
      ctx.fillStyle = bg; circ(ctx, e.x, e.y - h * 0.5, h * 0.78); ctx.fill();
    }

    ctx.translate(x, e.y + bob * 0.35);
    ctx.scale((2 - squash) * (1 + lunge * 0.03), squash);
    if (e.filter && 'filter' in ctx) { try { ctx.filter = e.filter; } catch (err) { } }
    ctx.drawImage(spr, -w / 2, -h, w, h);
    if (e.filter && 'filter' in ctx) { try { ctx.filter = 'none'; } catch (err) { } }
    if (e.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.7, e.flash * 5.2);
      ctx.drawImage(spr, -w / 2, -h, w, h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // BREAK! stun ring — cyan-gold crackling shackles around the broken boss
    if (e.breakStun > 0) {
      var bsr = Math.max(w, h * 0.55) * 0.62;
      var bpulse = 0.6 + 0.4 * Math.sin(t * 11);
      ctx.save();
      ctx.translate(e.x, e.y - h * 0.5);
      ctx.strokeStyle = '#8ff0ff'; ctx.shadowColor = '#8ff0ff'; ctx.shadowBlur = 16;
      ctx.lineWidth = 3; ctx.globalAlpha = 0.4 + 0.3 * bpulse;
      ctx.beginPath(); ctx.ellipse(0, 0, bsr, bsr * 0.44, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = '#ffe27a'; ctx.shadowColor = '#ffe27a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, bsr * 0.82, bsr * 0.3, 0, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 0.95;
      for (var boi = 0; boi < 5; boi++) {
        var boa = t * 2.6 + boi * 1.2566;
        var box = Math.cos(boa) * bsr * 0.95, boy = Math.sin(boa) * bsr * 0.44;
        ctx.save(); ctx.translate(box, boy); ctx.rotate(boa * 1.7);
        ctx.fillStyle = boi % 2 ? '#bff6ff' : '#ffe9a0';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(4.2, 0); ctx.lineTo(0, 5.5); ctx.lineTo(-4.2, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    // BREAK gauge chip glint when a skill hits the gauge
    if (e.breakable && e.breakFlash > 0 && e.breakStun <= 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, e.breakFlash * 4) * 0.55;
      ctx.strokeStyle = '#8ff0ff'; ctx.lineWidth = 2.6; ctx.shadowColor = '#8ff0ff'; ctx.shadowBlur = 12;
      var bfr = Math.max(w, h * 0.55) * (0.55 + (0.22 - Math.min(0.22, e.breakFlash)) * 1.5);
      ctx.beginPath(); ctx.ellipse(e.x, e.y - h * 0.5, bfr * 0.7, h * 0.5, 0, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }

    // slow tint
    if (e.slow > 0) {
      ctx.save();
      ctx.globalAlpha = 0.20 + 0.08 * Math.sin(t * 8);
      ctx.fillStyle = '#7fe3ff';
      ctx.beginPath(); ctx.ellipse(e.x, e.y - h * 0.5, w * 0.44, h * 0.46, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    // HP bar
    if (!e.boss && e.hp < e.maxHp) {
      var bw = Math.max(28, w * 0.7), bh = 3.6;
      var bx = e.x - bw / 2, by = e.y - h - 7 + bob * 0.35;
      ctx.save();
      ctx.fillStyle = 'rgba(6,9,30,.85)'; rr(ctx, bx - 1.2, by - 1.2, bw + 2.4, bh + 2.4, 2.6); ctx.fill();
      var hpk = clamp(e.hp / e.maxHp, 0, 1);
      var hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      hg.addColorStop(0, '#ff6b7d'); hg.addColorStop(1, '#ff2f4a');
      ctx.fillStyle = hg; rr(ctx, bx, by, Math.max(2, bw * hpk), bh, 2); ctx.fill();
      ctx.restore();
    }
  }

  /* expose for UI */
  B.isBossMode = function () { return B.waveState === 'boss' && !!B.boss; };
  B.isRaidMode = function () { return B.waveState === 'raid' && !!B.boss; };
  // Boss-ish enemy currently shown on the top HP bar: chapter/raid boss or the Stage 50 mid-boss
  B.activeBoss = function () {
    if ((B.waveState === 'boss' || B.waveState === 'raid') && B.boss) return { enemy: B.boss, kind: B.waveState };
    if (B.mode === 'stage' && (B.waveState === 'fighting' || B.waveState === 'cleared')) {
      for (var i = 0; i < B.enemies.length; i++) {
        var e = B.enemies[i];
        if (e && !e.dead && e.type === 'midboss') return { enemy: e, kind: 'mid' };
      }
    }
    return null;
  };
})();
