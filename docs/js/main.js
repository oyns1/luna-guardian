/* =========================================================
   LUNA GUARDIAN — bootstrap, SFX, title screen flow
   ========================================================= */
(function () {
  'use strict';
  var LG = window.LG, U = LG.U, ui = U.ui;

  /* ---------------- Web Audio SFX ---------------- */
  var SFX = LG.SFX = { ctx: null, master: null, buf: null, last: {} };
  SFX.init = function () {
    if (SFX.ctx) { try { if (SFX.ctx.state === 'suspended') SFX.ctx.resume(); } catch (e) { } return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      SFX.ctx = new AC();
      SFX.master = SFX.ctx.createGain(); SFX.master.gain.value = 0.42;
      SFX.master.connect(SFX.ctx.destination);
      var len = Math.floor(SFX.ctx.sampleRate * 0.4);
      SFX.buf = SFX.ctx.createBuffer(1, len, SFX.ctx.sampleRate);
      var d = SFX.buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { SFX.ctx = null; }
  };
  function tone(type, f0, f1, dur, gain, delay) {
    if (!SFX.ctx) return;
    var c = SFX.ctx, t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) { try { o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur); } catch (e) { } }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(SFX.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, gain, f0, f1, delay, q) {
    if (!SFX.ctx || !SFX.buf) return;
    var c = SFX.ctx, t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource(); src.buffer = SFX.buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t0);
    if (f1) { try { f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); } catch (e) { } }
    var g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, gain), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(SFX.master);
    src.start(t0); src.stop(t0 + dur + 0.03);
  }
  SFX.play = function (name) {
    if (!LG.state || !LG.state.settings.sfx) return;
    if (!SFX.ctx) return;
    var now = performance.now();
    if (SFX.last[name] && now - SFX.last[name] < 40) return;
    SFX.last[name] = now;
    try {
      switch (name) {
        case 'shoot': tone('triangle', 900, 1400, 0.06, 0.035); break;
        case 'kill': noise(0.09, 0.07, 900, 300, 0, 1.2); tone('square', 320, 130, 0.08, 0.03); break;
        case 'killBig': noise(0.16, 0.1, 500, 140, 0, 1.1); tone('sawtooth', 220, 70, 0.14, 0.04); break;
        case 'hurt': tone('square', 180, 90, 0.12, 0.06); break;
        case 'tap': tone('sine', 760, 660, 0.045, 0.05); break;
        case 'err': tone('square', 170, 130, 0.11, 0.05); break;
        case 'upgrade': tone('sine', 520, 780, 0.1, 0.07); tone('sine', 780, 1040, 0.12, 0.05, 0.07); break;
        case 'equip': tone('triangle', 660, 880, 0.07, 0.06); noise(0.05, 0.04, 2400, 1600, 0, 2); break;
        case 'ready': tone('sine', 1300, 1600, 0.05, 0.03); break;
        case 'flip': tone('sine', 900 + Math.random() * 300, 1200, 0.035, 0.025); break;
        case 'summon': tone('triangle', 260, 920, 0.38, 0.08); noise(0.3, 0.045, 500, 3200, 0, 1.4); break;
        case 'legend': [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone('triangle', f, f, 0.22, 0.08, i * 0.075); tone('sine', f * 2, f * 2, 0.18, 0.03, i * 0.075); }); break;
        case 'reward': [660, 880, 1170].forEach(function (f, i) { tone('sine', f, f * 1.02, 0.14, 0.07, i * 0.07); }); break;
        case 'levelup': [440, 554, 659, 880].forEach(function (f, i) { tone('triangle', f, f, 0.16, 0.08, i * 0.065); }); break;
        case 'boss': tone('sawtooth', 110, 52, 0.55, 0.09); noise(0.4, 0.05, 200, 80, 0, 1); break;
        case 'meteor': noise(0.45, 0.12, 1600, 220, 0, 0.9); tone('sawtooth', 140, 50, 0.35, 0.06); break;
        case 'slash': noise(0.22, 0.09, 2600, 900, 0, 1.6); tone('triangle', 1100, 420, 0.16, 0.05); break;
        case 'ice': [1560, 1980, 2340].forEach(function (f, i) { tone('sine', f, f * 0.96, 0.3, 0.035, i * 0.03); }); noise(0.35, 0.04, 3000, 1200, 0, 2); break;
        case 'buff': tone('sine', 480, 1100, 0.2, 0.06); break;
        case 'shield': tone('triangle', 392, 392, 0.3, 0.05); tone('sine', 587, 587, 0.3, 0.04, 0.03); break;
        case 'awaken': tone('sawtooth', 180, 1400, 0.5, 0.09); noise(0.6, 0.1, 700, 4200, 0, 1.2); tone('sine', 1046, 1568, 0.5, 0.05, 0.25); break;
        case 'fuse': tone('triangle', 392, 784, 0.25, 0.07); [523, 784, 1046].forEach(function (f, i) { tone('sine', f, f, 0.2, 0.06, 0.18 + i * 0.06); }); break;
        case 'break': noise(0.34, 0.1, 3800, 600, 0, 1.3); [1046, 1318, 1568, 2093].forEach(function (f, i) { tone('sine', f, f * 1.04, 0.16, 0.055, i * 0.045); }); tone('triangle', 130, 60, 0.3, 0.06); break;
        case 'burst': tone('triangle', 1320, 1760, 0.055, 0.04); tone('sine', 1760, 2200, 0.05, 0.03, 0.03); break;
      }
    } catch (e) { }
  };

  /* ---------------- helpers ---------------- */
  function showSkillToast(text, cls) {
    var el = document.getElementById('skill-toast');
    if (!el) return;
    el.textContent = text;
    el.className = cls ? cls : '';
    void el.offsetWidth;
    el.className = ('show' + (cls ? ' ' + cls : ''));
  }

  var hadSave = false;
  var entered = false;

  function calcOffline(elapsedMs) {
    var s = LG.state, c = LG.calc();
    var sec = Math.min(LG.OFFLINE_CAP, elapsedMs / 1000);
    var r = s.rates || {};
    var goldRate = (r.gold && r.gold > 0) ? r.gold : (LG.enemyGold(s.chapter, s.wave, 'slime') * 3 / 7) * c.goldMult;
    var expRate = (r.exp && r.exp > 0) ? r.exp : (LG.enemyExp(s.chapter, s.wave, 'slime') * 3 / 7) * c.expMult;
    var gold = Math.round(goldRate * sec * 0.6);
    var exp = Math.round(expRate * sec * 0.6);
    var moon = Math.max(3, Math.floor(sec / 3600 * 12) + (sec >= 1800 ? 4 : 0));
    return { sec: sec, gold: gold, exp: exp, moon: moon };
  }

  function enterGame() {
    if (entered) return;
    entered = true;
    var s = LG.state;
    var elapsed = Date.now() - (s.lastSavedAt || Date.now());
    var acc = (LG.Auth && LG.Auth.account) ? LG.Auth.account() : null;
    if (acc) {
      s.profile.name = s.profile.name || acc.nickname || '루나수호자';
    } else if (!s.profile || !s.profile.name) {
      s.profile = s.profile || {};
      s.profile.name = '루나수호자';
    }

    SFX.init(); SFX.play('summon');

    var title = document.getElementById('title');
    title.classList.add('out');
    setTimeout(function () { title.classList.add('hide'); }, 620);

    LG.Battle.resize();
    LG.Battle.start();
    LG.Battle.setPaused(false);
    LG.save();
    U.syncHudToggles();
    U.refresh();
    U.tick();

    if (hadSave && elapsed >= LG.OFFLINE_MIN * 1000) {
      LG.Battle.setPaused(true);
      U.onModalClose = function () { LG.Battle.setPaused(false); };
      U.showOffline(calcOffline(elapsed));
    }
  }

  /* ---------------- init ---------------- */
  function init() {
    hadSave = LG.load();
    LG.regenTickets();
    LG.checkDaily();
    if (LG.state.wave >= LG.BOSS_STAGE) LG.state.bossReady = true;

    U.buildNav();
    U.buildHud();
    U.buildSheet();
    U.buildWeapons();
    U.buildSkills();
    U.buildDungeon();
    U.buildGacha();
    U.buildSkillBar();

    var canvas = document.getElementById('fx');
    LG.Battle.configure(canvas);
    window.addEventListener('resize', function () { LG.Battle.resize(); });
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { LG.Battle.resize(); }).observe(document.getElementById('stage')); } catch (e) { }
    }

    // battle -> UI callbacks
    LG.onLevelUp = function () {
      SFX.play('levelup');
      U.toast('LEVEL UP!  Lv.' + LG.state.level, 'gold');
      LG.Battle.hero.hp = LG.Battle.hero.maxHp;
      U.refreshHud();
    };
    LG.Battle.callbacks.onWave = function (info) {
      U.refreshHud();
      if (info.unlocked) {
        SFX.play('reward');
        U.toast('CHAPTER ' + info.chapter + ' 보스 도전 해금!', 'gold');
      }
    };
    LG.Battle.callbacks.onMidStage = function () {
      SFX.play('boss');
      U.toast('중간 보스 등장!  스테이지 ' + LG.MID_STAGE, 'warn');
    };
    LG.Battle.callbacks.onMidBoss = function (r) {
      SFX.play('reward');
      U.toast('중간 보스 격파!  달빛석 +' + r.moon + ' · 골드 +' + LG.fmt(r.gold), 'gold');
      U.refreshHud();
    };
    LG.Battle.callbacks.onMilestone = function (r) {
      SFX.play('reward');
      U.toast('스테이지 ' + r.stage + ' 돌파 보상!  달빛석 +' + r.moon, 'gold');
    };
    LG.Battle.callbacks.onBossWin = function (r) { U.refreshHud(); U.showBossWin(r); };
    LG.Battle.callbacks.onBossFail = function (reason) { U.refreshHud(); U.showBossFail(reason); };
    LG.Battle.callbacks.onDungeonEnd = function (r) {
      SFX.play(r.success ? 'reward' : 'tap');
      U.refreshHud();
      U.showDungeonEnd(r);
    };
    LG.Battle.callbacks.onSkill = function (text) { showSkillToast(text); };
    LG.Battle.callbacks.onBreak = function () { showSkillToast('BREAK!', 'brk'); };

    // restore tab for this session
    var t = null;
    try { t = sessionStorage.getItem('luna_tab'); } catch (e) { }
    if (t && ['stats', 'weapons', 'skills', 'dungeon', 'gacha'].indexOf(t) >= 0) ui.tab = t;
    U.syncHudToggles();
    U.setTab(ui.tab);

    // title / auth (v1.3.0 — login·signup tabs + saved session card in js/auth.js)
    LG.enterGame = enterGame;
    if (LG.Auth && LG.Auth.init) LG.Auth.init();
    U.initTitle(hadSave);
    document.getElementById('title').addEventListener('pointerdown', function () { SFX.init(); }, { once: true });

    // ticker
    setInterval(U.tick, 120);
    // auto save periodically (local every 8s → cloud every 20s debounced in LG.Auth)
    setInterval(function () { if (entered) LG.save(); }, 8000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        LG.save();
        if (LG.Auth && LG.Auth.flush) LG.Auth.flush('hide');
      } else {
        LG.regenTickets(); U.tick();
        if (LG.Auth && LG.Auth.ready) LG.Auth.ready();
      }
    });
    window.addEventListener('pagehide', function () {
      if (entered) LG.save();
      if (LG.Auth && LG.Auth.flush) LG.Auth.flush('pagehide');
    });
    window.addEventListener('beforeunload', function () {
      if (entered) LG.save();
      if (LG.Auth && LG.Auth.flush) LG.Auth.flush('pagehide');
    });

    // wide layout marker
    try {
      var setWide = function () { document.documentElement.toggleAttribute('data-wide', window.innerWidth > 520); };
      setWide(); window.addEventListener('resize', setWide);
    } catch (e) { }

    // test / debug hook (lightweight)
    window.LG.debug = {
      grant: function (gold, moon) { if (gold) LG.state.gold += gold; if (moon) LG.state.moon += moon; U.refresh(); },
      setStage: function (c, w) { LG.state.chapter = c; LG.state.wave = w; LG.Battle.beginStageWave(); U.refresh(); },
      cloudSave: function () { return LG.Auth ? LG.Auth.saveNow('debug') : Promise.resolve(false); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
