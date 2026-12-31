/* =========================================================
   LUNA GUARDIAN — data, state & rules
   ========================================================= */
(function () {
  'use strict';
  var LG = (window.LG = window.LG || {});

  /* ---------------- formatting ---------------- */
  LG.fmt = function (n) {
    n = Math.floor(n || 0);
    var a = Math.abs(n);
    if (a < 100000) return n.toLocaleString('en-US');
    if (a >= 1e15) {
      var e = Math.floor(Math.log10(a));
      var m = n / Math.pow(10, e);
      return m.toFixed(1).replace(/\.0$/, '') + 'e' + e;
    }
    var units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (var i = 0; i < units.length; i++) {
      var v = units[i][0], s = units[i][1];
      if (a >= v) {
        var x = n / v;
        var t = x >= 100 ? String(Math.round(x)) : (x >= 10 ? x.toFixed(1) : x.toFixed(2));
        t = t.replace(/\.0+$/, '');
        return t + s;
      }
    }
    return String(n);
  };
  LG.pct = function (ratio) {
    var v = ratio * 100;
    return Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1);
  };
  LG.pct1 = function (ratio) { return (ratio * 100).toFixed(1).replace(/\.0$/, '') + '%'; };
  LG.num = function (ratio) {
    var v = ratio * 100;
    return (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1)) + '%';
  };
  LG.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  LG.clock = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60); s = s % 60;
    if (m >= 60) { var h = Math.floor(m / 60); m = m % 60; return h + ':' + LG.pad2(m) + ':' + LG.pad2(s); }
    return m + ':' + LG.pad2(s);
  };

  /* ---------------- inline svg icons ---------------- */
  LG.ICO = {
    gold: '<svg viewBox="0 0 48 48"><defs><radialGradient id="lgc" cx="35%" cy="30%" r="78%"><stop offset="0" stop-color="#fff5bc"/><stop offset=".5" stop-color="#ffd040"/><stop offset="1" stop-color="#d8860f"/></radialGradient></defs><circle cx="24" cy="24" r="20" fill="url(#lgc)" stroke="#8a4d06" stroke-width="3"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="#b8730d" stroke-width="2.5"/><path d="M24 15l2.6 5.6 6.1.7-4.5 4.1 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.1 6.1-.7z" fill="#fff6c9"/></svg>',
    moon: '<svg viewBox="0 0 48 48"><defs><linearGradient id="lgm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9fbff"/><stop offset=".5" stop-color="#70adff"/><stop offset="1" stop-color="#8f5cff"/></linearGradient></defs><path d="M31 5a18 18 0 1012 24A14 14 0 0131 5z" fill="url(#lgm)" stroke="#e2f8ff" stroke-width="2.5" stroke-linejoin="round"/><circle cx="18" cy="21" r="2.6" fill="#fff" opacity=".9"/></svg>',
    essence: '<svg viewBox="0 0 48 48"><defs><radialGradient id="lge" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#f2e6ff"/><stop offset=".45" stop-color="#a77bff"/><stop offset="1" stop-color="#4a1e9e"/></radialGradient></defs><path d="M24 4l14 10-4.5 20L24 44 10.5 34 6 14z" fill="url(#lge)" stroke="#e9d8ff" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 12l7 5-2 11-5 6-5-6-2-11z" fill="#fff" opacity=".55"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="3.3"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 010 6"/><path d="M18.2 6.4a8 8 0 010 11.2"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h10l3 3v15H6z"/><path d="M9 9h7M9 13h7M9 17h4"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.3 6.9.9-5 4.8 1.2 6.8L12 17.6 5.9 20.8 7.1 14 2.1 9.2 9 8.3z" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/></svg>',
    check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>',
    ticket: '<svg viewBox="0 0 24 24"><path d="M3 7.5A2.5 2.5 0 015.5 5h13A2.5 2.5 0 0121 7.5v1.7a2.8 2.8 0 000 5.6v1.7a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 16.5v-1.7a2.8 2.8 0 000-5.6z" fill="#ffd76a"/><path d="M10 8.5v7" stroke="#7a4a00" stroke-width="1.6" stroke-dasharray="2 2"/></svg>',
    chev: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L10 16l10 10"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1.5 8L18 10h-6z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ---------------- rarities ---------------- */
  LG.RARITIES = {
    normal: { key: 'normal', name: '노말', stars: 1, order: 0, color: '#c3cfea', glow: 'rgba(160,180,230,.55)', grad: 'linear-gradient(180deg,#e4ebff,#94a6d4)', text: '#1c2748' },
    rare: { key: 'rare', name: '레어', stars: 2, order: 1, color: '#5b8dff', glow: 'rgba(70,120,255,.6)', grad: 'linear-gradient(180deg,#bcd3ff,#4a78f0)', text: '#081a4a' },
    unique: { key: 'unique', name: '유니크', stars: 3, order: 2, color: '#3fe0ff', glow: 'rgba(60,210,255,.6)', grad: 'linear-gradient(180deg,#c2f8ff,#2dc5f0)', text: '#043042' },
    epic: { key: 'epic', name: '에픽', stars: 4, order: 3, color: '#c47bff', glow: 'rgba(170,90,255,.65)', grad: 'linear-gradient(180deg,#e3b8ff,#a154ff)', text: '#2a0a4d' },
    legend: { key: 'legend', name: '레전드', stars: 5, order: 4, color: '#ffd24a', glow: 'rgba(255,190,50,.75)', grad: 'linear-gradient(180deg,#fff0a0,#ffb62a)', text: '#3a1e00' },
    star: { key: 'star', name: '스타', stars: 6, order: 5, color: '#ff86dc', glow: 'rgba(255,120,220,.8)', grad: 'linear-gradient(135deg,#ffe08a,#ff86d8 50%,#8fe3ff)', text: '#3a0a3e' }
  };
  LG.RARITY_ORDER = ['normal', 'rare', 'unique', 'epic', 'legend', 'star'];

  /* ---------------- weapons (11) ---------------- */
  LG.WLV_MAX = 100;
  LG.WEAPONS = [
    { id: 'w_staff', name: '달빛 나무 지팡이', rar: 'normal', img: 'img/w-staff.webp', base: 12, cost: 25, passive: { k: 'goldPct', v: 0.05 }, ptext: '골드 획득 +5%' },
    { id: 'w_dagger', name: '초승달 단검', rar: 'rare', img: 'img/w-dagger.webp', base: 26, cost: 70, passive: { k: 'aspdPct', v: 0.04 }, ptext: '공격 속도 +4%' },
    { id: 'w_bow', name: '은빛 달그림자 활', rar: 'rare', img: 'img/w-bow.webp', base: 30, cost: 70, passive: { k: 'critPct', v: 0.03 }, ptext: '치명타 확률 +3%' },
    { id: 'w_orb', name: '빙결 월광 오브', rar: 'unique', img: 'img/w-orb.webp', base: 62, cost: 180, passive: { k: 'skillPct', v: 0.08 }, ptext: '스킬 피해 +8%' },
    { id: 'w_blades', name: '유성 쌍검', rar: 'unique', img: 'img/w-blades.webp', base: 72, cost: 180, passive: { k: 'critDmgPct', v: 0.15 }, ptext: '치명타 피해 +15%' },
    { id: 'w_chakram', name: '별빛 월륜', rar: 'unique', img: 'img/w-chakram.webp', base: 66, cost: 180, passive: { k: 'expPct', v: 0.08 }, ptext: '경험치 획득 +8%' },
    { id: 'w_wand', name: '성운 초승달 완드', rar: 'epic', img: 'img/w-wand.webp', base: 140, cost: 420, passive: { k: 'skillPct', v: 0.15 }, ptext: '스킬 피해 +15%' },
    { id: 'w_shield', name: '월광 수호 방패', rar: 'epic', img: 'img/w-shield.webp', base: 118, cost: 420, passive: { k: 'hpPct', v: 0.12 }, ptext: '최대 체력 +12%' },
    { id: 'w_tome', name: '은하의 마도서', rar: 'epic', img: 'img/w-tome.webp', base: 150, cost: 420, passive: { k: 'expPct', v: 0.15 }, ptext: '경험치 획득 +15%' },
    { id: 'w_lstaff', name: '월광 쌍성 지팡이', rar: 'legend', img: 'img/w-lstaff.webp', base: 320, cost: 900, passive: { k: 'atkPct', v: 0.20 }, ptext: '공격력 +20%' },
    { id: 'w_lsword', name: '월광 성검 루나틱', rar: 'star', img: 'img/w-lsword.webp', base: 680, cost: 1600, passive: { k: 'dmgPct', v: 0.30 }, ptext: '모든 피해 +30%' }
  ];
  LG.WEAPON_BY_ID = {};
  LG.WEAPONS.forEach(function (w) { LG.WEAPON_BY_ID[w.id] = w; });
  LG.wAtk = function (id, lv) { return Math.round(LG.WEAPON_BY_ID[id].base * (1 + 0.09 * (lv - 1))); };
  LG.wUpCost = function (id, lv) { return Math.round(LG.WEAPON_BY_ID[id].cost * Math.pow(1.155, lv - 1)); };
  LG.weaponsByRar = function (rar) { return LG.WEAPONS.filter(function (w) { return w.rar === rar; }); };

  /* ---------------- skills (6) ---------------- */
  LG.SLV_MAX = 99;
  LG.SKILLS = [
    {
      id: 'meteor', name: '유성우', short: '유성우', rar: 'epic', disc: 'd-meteor', ring: 'ready-gold', cd: 12, cost: 120, starter: false,
      ratio: function (l) { return 3.0 + 0.35 * (l - 1); },
      desc: function (l) { return '전체 적에게 유성을 떨어뜨려 공격력의 ' + LG.pct(3.0 + 0.35 * (l - 1)) + '% 피해'; }
    },
    {
      id: 'slash', name: '달빛 베기', short: '달빛 베기', rar: 'rare', disc: 'd-slash', ring: 'ready-cyan', cd: 6, cost: 60, starter: true,
      ratio: function (l) { return 2.2 + 0.25 * (l - 1); },
      desc: function (l) { return '거대한 초승달 참격으로 전체 적에게 ' + LG.pct(2.2 + 0.25 * (l - 1)) + '% 피해 · 넉백'; }
    },
    {
      id: 'ice', name: '빙결 회오리', short: '빙결 회오리', rar: 'unique', disc: 'd-ice', ring: '', cd: 14, cost: 150, starter: false,
      ratio: function (l) { return 0.9 + 0.12 * (l - 1); },
      desc: function (l) { return '회오리가 5회 타격해 매회 ' + LG.pct(0.9 + 0.12 * (l - 1)) + '% 피해 · 3초간 이동속도 -40%'; }
    },
    {
      id: 'speed', name: '신속', short: '신속', rar: 'rare', disc: 'd-speed', ring: 'ready-green', cd: 18, cost: 100, starter: false,
      ratio: function (l) { return 6 + 0.15 * (l - 1); },
      dur: function (l) { return 6 + 0.15 * (l - 1); },
      desc: function (l) { return '달의 가속 — ' + (6 + 0.15 * (l - 1)).toFixed(1) + '초간 공격 속도 +60%'; }
    },
    {
      id: 'shield', name: '보호막', short: '보호막', rar: 'epic', disc: 'd-shield', ring: 'ready-violet', cd: 20, cost: 120, starter: false,
      ratio: function (l) { return 0.30 + 0.02 * (l - 1); },
      desc: function (l) { return '최대 체력의 ' + LG.pct(0.30 + 0.02 * (l - 1)) + '% 흡수 보호막 (8초)'; }
    },
    {
      id: 'awaken', name: '각성기: 월광 폭주', short: '각성기', rar: 'legend', disc: 'd-awaken', ring: '', cd: 0, cost: 300, starter: true,
      ratio: function (l) { return 12 + 1.0 * (l - 1); },
      desc: function (l) { return '월광 게이지 100% 충전 시 발동 · 전체 적에게 ' + LG.pct(12 + 1.0 * (l - 1)) + '% 피해 + 8초 월광 폭주(공격력·속도 +50%)'; }
    }
  ];
  LG.SKILL_BY_ID = {};
  LG.SKILLS.forEach(function (s) { LG.SKILL_BY_ID[s.id] = s; });
  LG.skillCost = function (sk, lv) { return Math.round(sk.cost * Math.pow(1.17, lv - 1)); };
  LG.SKILL_POOL = ['slash', 'speed', 'ice', 'meteor', 'shield'];
  LG.skillWeight = function (id) {
    var r = LG.SKILL_BY_ID[id].rar;
    return r === 'rare' ? 34 : r === 'unique' ? 22 : 10;
  };

  /* ---------------- chapters (1~100 stages each) ---------------- */
  LG.STAGES = 100;          // stages per chapter
  LG.MID_STAGE = 50;        // mid-boss stage
  LG.BOSS_STAGE = 100;      // chapter boss stage
  LG.CHAPTERS = [
    {
      id: 1, name: '달빛 유적', en: 'MOONLIT RUINS', boss: '그림자 군주', theme: 'ch1', amb: 'petal',
      hpMul: 1, atkMul: 1, goldMul: 1, expMul: 1,
      names: { slime: '그림자 슬라임', goblin: '미니 고블린', knight: '망령 기사', midboss: '유적의 문지기', boss: '그림자 군주' },
      pal: { slime: ['#8a5cf0', '#3b2380', '#e0c8ff'], goblin: ['#7456dc', '#2c1c74', '#ff9be0'], knight: ['#6276e0', '#232c6e', '#a8ecff'] }
    },
    {
      id: 2, name: '서리 숲', en: 'FROST FOREST', boss: '서리 늑대왕', theme: 'ch2', amb: 'snow',
      hpMul: 22, atkMul: 10, goldMul: 16, expMul: 14,
      names: { slime: '서리 슬라임', goblin: '얼음 고블린', knight: '서리 기사', midboss: '서리 거인', boss: '서리 늑대왕' },
      pal: { slime: ['#7fd8ff', '#2c5aa8', '#eafaff'], goblin: ['#6aa8ec', '#1e3c78', '#bfefff'], knight: ['#9fd8ff', '#2c4c88', '#ffffff'] }
    },
    {
      id: 3, name: '붉은 사막', en: 'CRIMSON DUNES', boss: '모래전갈 왕', theme: 'ch3', amb: 'sand',
      hpMul: 900, atkMul: 120, goldMul: 500, expMul: 420,
      names: { slime: '모래 슬라임', goblin: '사막 고블린', knight: '붉은 기사', midboss: '사막의 집행자', boss: '모래전갈 왕' },
      pal: { slime: ['#ffb45c', '#8a3a10', '#ffe6b8'], goblin: ['#e08a4a', '#6a2a14', '#ffd27a'], knight: ['#e0704a', '#6a2418', '#ffe0a0'] }
    },
    {
      id: 4, name: '흑월의 성', en: 'ECLIPSE KEEP', boss: '흑월의 대마왕', theme: 'ch4', amb: 'ember',
      hpMul: 36000, atkMul: 1500, goldMul: 16000, expMul: 13000,
      names: { slime: '흑월 슬라임', goblin: '어둠 고블린', knight: '흑월 기사', midboss: '흑월의 수호자', boss: '흑월의 대마왕' },
      pal: { slime: ['#d0447a', '#3a0c3c', '#ffb0d8'], goblin: ['#a03a78', '#2c0a3c', '#ff8ad0'], knight: ['#8a4ab8', '#2a1050', '#ff9ae0'] }
    }
  ];
  LG.chapter = function (c) { return LG.CHAPTERS[Math.max(0, Math.min(3, c - 1))]; };

  LG.ENEMY_DEF = {
    slime: { size: 0.82, sh: 0.98, speed: 88, gap: 1.9, hpMul: 0.85, atkMul: 0.8, goldMul: 0.9, expMul: 1 },
    goblin: { size: 1.0, sh: 1.18, speed: 108, gap: 1.6, hpMul: 1.0, atkMul: 1.0, goldMul: 1.1, expMul: 1 },
    knight: { size: 1.06, sh: 1.32, speed: 72, gap: 2.1, hpMul: 2.0, atkMul: 1.5, goldMul: 2.2, expMul: 1.8 },
    midboss: { size: 1.5, sh: 1.42, speed: 60, gap: 1.8, hpMul: 7, atkMul: 1.5, goldMul: 16, expMul: 6 },
    boss: { size: 2.2, sh: 1.62, speed: 52, gap: 1.9, hpMul: 1, atkMul: 1.8, goldMul: 10, expMul: 8 }
  };
  LG.enemyHp = function (c, w, type) {
    return Math.max(1, Math.round(16 * (1 + 0.16 * (w - 1)) * Math.pow(1.028, w - 1) * LG.CHAPTERS[c - 1].hpMul * LG.ENEMY_DEF[type].hpMul));
  };
  LG.enemyAtk = function (c, w, type) {
    return Math.max(1, Math.round((2 + 0.38 * w) * LG.CHAPTERS[c - 1].atkMul * LG.ENEMY_DEF[type].atkMul));
  };
  LG.enemyGold = function (c, w, type) {
    return Math.max(1, Math.round((4 + 0.95 * w) * LG.CHAPTERS[c - 1].goldMul * LG.ENEMY_DEF[type].goldMul));
  };
  LG.enemyExp = function (c, w, type) {
    return Math.max(1, Math.round((4 + 0.8 * w) * LG.CHAPTERS[c - 1].expMul * LG.ENEMY_DEF[type].expMul));
  };
  LG.bossHp = function (c) { return Math.round(LG.enemyHp(c, LG.BOSS_STAGE, 'slime') * 16); };
  LG.bossAtk = function (c) { return Math.round(LG.enemyAtk(c, LG.BOSS_STAGE, 'goblin') * 1.15); };
  LG.bossReward = function (c, first) {
    return {
      gold: Math.round(LG.enemyGold(c, LG.BOSS_STAGE, 'knight') * 40),
      exp: Math.round(LG.enemyExp(c, LG.BOSS_STAGE, 'knight') * 30),
      moon: first ? 60 + (c - 1) * 30 : 25 + (c - 1) * 15
    };
  };
  LG.midReward = function (c) {
    return { moon: 12 + (c - 1) * 10, gold: Math.round(LG.enemyGold(c, LG.MID_STAGE, 'midboss') * 4) };
  };
  LG.waveComp = function (c, w) {
    var list = [];
    var n = 3 + Math.floor(w / 8);
    for (var i = 0; i < n; i++) {
      var t = 'slime';
      var r = (i * 7 + w * 3) % 10;
      if (w >= 4 && r >= 7) t = 'goblin';
      if (w >= 8 && r === 1) t = 'knight';
      list.push(t);
    }
    if (w === LG.MID_STAGE) { list.push('midboss'); list.push('goblin'); }
    if (w === LG.BOSS_STAGE) { list.push('knight'); list.push('knight'); }
    return list;
  };
  LG.expNeed = function (lv) { return Math.round(25 * Math.pow(1.19, lv - 1)); };

  /* ---------------- stat upgrades ---------------- */
  LG.BUY_LABEL = { 1: '×1', 10: '×10', max: 'MAX' };
  LG.STATS = [
    { key: 'atk', name: '공격력', icon: 'ri-atk', base: 20, g: 1.14, cur: function (s, c) { return LG.fmt(c.atk); }, next: function () { return '+3'; }, fmt: function (s, c) { return '공격력 <b>' + LG.fmt(c.atk) + '</b> → <b>+' + 3 + '</b>'; } },
    { key: 'hp', name: '최대 체력', icon: 'ri-hp', base: 18, g: 1.13, cur: function (s, c) { return LG.fmt(c.maxHp); }, next: function () { return '+15'; }, fmt: function (s, c) { return '최대 체력 <b>' + LG.fmt(c.maxHp) + '</b> → <b>+' + 15 + '</b>'; } },
    { key: 'crit', name: '치명타 확률', icon: 'ri-crit', base: 30, g: 1.17, cur: function (s, c) { return LG.num(c.crit); }, next: function () { return '+0.5%'; }, fmt: function (s, c) { return '현재 <b>' + LG.num(c.crit) + '</b> → <b>+0.5%</b>'; } },
    { key: 'critDmg', name: '치명타 피해', icon: 'ri-critd', base: 35, g: 1.16, cur: function (s, c) { return LG.num(c.critDmg); }, next: function () { return '+5%'; }, fmt: function (s, c) { return '현재 <b>' + LG.num(c.critDmg) + '</b> → <b>+5%</b>'; } },
    { key: 'aspd', name: '공격 속도', icon: 'ri-spd', base: 28, g: 1.155, cur: function (s, c) { return c.aspd.toFixed(2); }, next: function () { return '+0.02'; }, fmt: function (s, c) { return '공격 속도 <b>' + c.aspd.toFixed(2) + '/s</b> → <b>+0.02</b>'; } },
    { key: 'gold', name: '골드 획득량', icon: 'ri-gold', base: 24, g: 1.145, cur: function (s, c) { return '+' + LG.pct(c.goldMult - 1) + '%'; }, next: function () { return '+3%'; }, fmt: function (s, c) { return '골드 획득 <b>+' + LG.pct(c.goldMult - 1) + '%</b> → <b>+3%</b>'; } }
  ];
  LG.statDef = function (key) { return LG.STATS.filter(function (x) { return x.key === key; })[0]; };
  LG.statCost = function (key, lv) {
    var d = LG.statDef(key);
    return Math.round(d.base * Math.pow(d.g, lv));
  };
  LG.statBulkCost = function (key, lv, n) {
    var total = 0;
    for (var i = 0; i < n; i++) total += LG.statCost(key, lv + i);
    return total;
  };
  LG.statMaxCount = function (key, lv, gold) {
    var total = 0, n = 0;
    for (var i = 0; i < 500; i++) {
      var c = LG.statCost(key, lv + i);
      if (total + c > gold) break;
      total += c; n++;
    }
    return n;
  };

  /* ---------------- moon blessing (rebirth perks) ---------------- */
  LG.BLESS = [
    { key: 'exp', name: '경험치 축복', icon: 'ri-exp', per: 0.05, desc: function (l) { return '경험치 획득 +' + LG.pct(0.05 * l) + '% → +' + LG.pct(0.05 * (l + 1)) + '%'; }, cost: function (l) { return 1 + l; } },
    { key: 'skill', name: '스킬 축복', icon: 'ri-skill', per: 0.06, desc: function (l) { return '스킬 피해 +' + LG.pct(0.06 * l) + '% → +' + LG.pct(0.06 * (l + 1)) + '%'; }, cost: function (l) { return 1 + l; } },
    { key: 'boss', name: '보스 축복', icon: 'ri-boss', per: 0.08, desc: function (l) { return '보스 피해 +' + LG.pct(0.08 * l) + '% → +' + LG.pct(0.08 * (l + 1)) + '%'; }, cost: function (l) { return 1 + l; } }
  ];

  /* ---------------- dungeons ---------------- */
  LG.DUNG_REGEN = 10 * 60 * 1000;
  LG.DUNGEONS = [
    { id: 'gold', name: '골드 광산', en: 'GOLD MINE', desc: '황금 슬라임 5웨이브를 쓸어담아 대량의 골드를 획득', waves: 5, maxT: 5 },
    { id: 'moon', name: '달빛석 유적', en: 'MOONSTONE RUINS', desc: '달빛석 결정을 캐내 달빛석을 획득', waves: 4, maxT: 5 },
    { id: 'raid', name: '보스 레이드', en: 'BOSS RAID', desc: '30초 안에 최대 딜량에 도전 — 딜량에 비례해 보상', waves: 1, maxT: 3 }
  ];
  LG.dungeonDef = function (id) { return LG.DUNGEONS.filter(function (x) { return x.id === id; })[0]; };
  LG.dungeonReward = function (id, frac) {
    var s = LG.state, c = s.chapter, w = Math.min(40, s.wave), p = Math.pow(3, c - 1);
    if (id === 'gold') return { gold: Math.round(700 * p * (1 + 0.08 * w)), moon: 0, exp: Math.round(45 * p), essence: 0 };
    if (id === 'moon') return { gold: Math.round(180 * p), moon: 30 + (c - 1) * 20 + Math.min(30, Math.floor(w * 0.8)), exp: Math.round(45 * p), essence: 0 };
    frac = Math.max(0, Math.min(1, frac == null ? 1 : frac));
    return { gold: Math.round(900 * p * (0.3 + 0.7 * frac) * frac), moon: Math.round((12 + 28 * frac) * (0.5 + frac * 0.5)), exp: Math.round(60 * p * frac), essence: frac >= 1 ? 1 : 0 };
  };

  /* ---------------- quests ---------------- */
  LG.QUESTS = [
    { id: 'welcome', title: '웰컴 선물', desc: '루나 가디언 첫 접속 환영 선물', goal: 1, reward: 100, metric: 'welcome', starter: true },
    { id: 'q_kill', title: '첫 사냥', desc: '몬스터 10마리 처치', goal: 10, reward: 30, metric: 'kills', starter: true },
    { id: 'q_upg', title: '첫 강화', desc: '강화 5회 진행', goal: 5, reward: 40, metric: 'upgrades', starter: true },
    { id: 'q_pull', title: '첫 소환', desc: '소환 1회 진행', goal: 1, reward: 30, metric: 'pulls', starter: true },
    { id: 'q_wave', title: '유적 탐험', desc: '웨이브 5회 클리어', goal: 5, reward: 40, metric: 'waves', starter: true },
    { id: 'q_fuse', title: '합성 입문', desc: '무기 합성 1회', goal: 1, reward: 50, metric: 'fusions', starter: true },
    { id: 'd_kill', title: '일일 사냥', desc: '몬스터 100마리 처치', goal: 100, reward: 60, metric: 'd_kills', daily: true },
    { id: 'd_pull', title: '일일 소환', desc: '소환 3회 진행', goal: 3, reward: 50, metric: 'd_pulls', daily: true },
    { id: 'd_upg', title: '일일 강화', desc: '강화 15회 진행', goal: 15, reward: 50, metric: 'd_upgrades', daily: true },
    { id: 'd_dung', title: '일일 던전', desc: '던전 1회 클리어', goal: 1, reward: 40, metric: 'd_dungeons', daily: true }
  ];

  /* ---------------- state ---------------- */
  LG.VERSION = '1.3.0';
  LG.SAVE_KEY = 'luna_guardian_save_v1';
  LG.OFFLINE_MIN = 60;         // seconds
  LG.OFFLINE_CAP = 12 * 3600;  // seconds

  /* 전투력(랭킹용) — 공격력·체력·예상 DPS를 하나의 정수로 */
  LG.power = function () {
    try {
      var c = LG.calc();
      return Math.max(1, Math.round(c.estDps * 6 + c.maxHp * 2 + c.atk * 4));
    } catch (e) { return 0; }
  };

  LG.defaultState = function () {
    var now = Date.now();
    return {
      ver: 1,
      createdAt: now,
      lastSavedAt: now,
      profile: { name: '루나수호자' },
      level: 1, exp: 0,
      chapter: 1, wave: 1, bossReady: false,
      bossesCleared: { 1: 0, 2: 0, 3: 0, 4: 0 },
      gold: 1000, moon: 500, essence: 0, essenceTotal: 0, rebirths: 0,
      stats: { atk: 0, hp: 0, crit: 0, critDmg: 0, aspd: 0, gold: 0 },
      blessing: { exp: 0, skill: 0, boss: 0 },
      weapons: { w_staff: { count: 1, lv: 1 } },
      equipped: 'w_staff',
      skills: {
        meteor: { owned: true, lv: 1, eq: true },
        slash: { owned: true, lv: 1, eq: true },
        ice: { owned: false, lv: 1, eq: false },
        speed: { owned: false, lv: 1, eq: false },
        shield: { owned: false, lv: 1, eq: false },
        awaken: { owned: true, lv: 1, eq: true }
      },
      summon: {
        weapon: { lv: 1, exp: 0, pity: 0, total: 0 },
        skill: { lv: 1, exp: 0, pity: 0, total: 0 }
      },
      gachaLast: { weapon: null, skill: null },
      dungeon: { tickets: { gold: 5, moon: 5, raid: 3 }, lastRegen: now, cleared: { gold: 0, moon: 0, raid: 0 } },
      quests: { dailyDate: '', claimed: {}, daily: { d_kills: 0, d_pulls: 0, d_upgrades: 0, d_dungeons: 0 } },
      counters: { kills: 0, pulls: 0, upgrades: 0, waves: 0, fusions: 0, dungeons: 0, mids: 0 },
      settings: { sfx: true, speed2: false, auto: true },
      rates: { gold: 0, exp: 0 },
      hp: 0
    };
  };

  LG.todayStr = function () {
    var d = new Date();
    return d.getFullYear() + '-' + LG.pad2(d.getMonth() + 1) + '-' + LG.pad2(d.getDate());
  };

  LG.migrate = function (o) {
    var d = LG.defaultState();
    if (!o || typeof o !== 'object') return d;
    function merge(dst, src) {
      if (!src || typeof src !== 'object') return dst;
      Object.keys(dst).forEach(function (k) {
        if (src[k] === undefined || src[k] === null) return;
        if (dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) merge(dst[k], src[k]);
        else if (typeof dst[k] === typeof src[k]) dst[k] = src[k];
      });
      return dst;
    }
    merge(d, o);
    // ---- dynamic maps (keys the defaults do not list) ----
    if (o.weapons && typeof o.weapons === 'object') {
      var wm = {};
      Object.keys(o.weapons).forEach(function (id) {
        var it = o.weapons[id];
        if (LG.WEAPON_BY_ID[id] && it && it.count >= 1) {
          wm[id] = { count: Math.max(0, Math.floor(it.count)), lv: Math.max(1, Math.min(LG.WLV_MAX, Math.floor(it.lv || 1))) };
        }
      });
      d.weapons = wm;
    }
    if (!d.weapons.w_staff || d.weapons.w_staff.count < 1) {
      if (Object.keys(d.weapons).length === 0) d.weapons.w_staff = { count: 1, lv: 1 };
    }
    if (o.skills && typeof o.skills === 'object') {
      LG.SKILLS.forEach(function (sk) {
        var s1 = o.skills[sk.id];
        if (s1 && typeof s1 === 'object') {
          d.skills[sk.id].owned = !!s1.owned;
          d.skills[sk.id].lv = Math.max(1, Math.min(LG.SLV_MAX, Math.floor(s1.lv || 1)));
          d.skills[sk.id].eq = !!s1.eq;
        }
      });
      // always-own starter skills & awakening
      ['meteor', 'slash', 'awaken'].forEach(function (id) { d.skills[id].owned = true; });
    }
    if (o.quests && o.quests.claimed && typeof o.quests.claimed === 'object') d.quests.claimed = Object.assign({}, o.quests.claimed);
    if (o.quests && o.quests.daily && typeof o.quests.daily === 'object') d.quests.daily = Object.assign({ d_kills: 0, d_pulls: 0, d_upgrades: 0, d_dungeons: 0 }, o.quests.daily);
    if (o.bossesCleared && typeof o.bossesCleared === 'object') d.bossesCleared = Object.assign({ 1: 0, 2: 0, 3: 0, 4: 0 }, o.bossesCleared);
    if (o.dungeon && o.dungeon.cleared && typeof o.dungeon.cleared === 'object') d.dungeon.cleared = Object.assign({ gold: 0, moon: 0, raid: 0 }, o.dungeon.cleared);
    if (o.dungeon && o.dungeon.tickets && typeof o.dungeon.tickets === 'object') d.dungeon.tickets = Object.assign({ gold: 5, moon: 5, raid: 3 }, o.dungeon.tickets);
    if (o.gachaLast && typeof o.gachaLast === 'object') {
      d.gachaLast = {
        weapon: Array.isArray(o.gachaLast.weapon) ? o.gachaLast.weapon.filter(function (r) { return r && LG.WEAPON_BY_ID[r.id]; }) : null,
        skill: Array.isArray(o.gachaLast.skill) ? o.gachaLast.skill.filter(function (r) { return r && LG.SKILL_BY_ID[r.id]; }) : null
      };
      if (d.gachaLast.weapon && !d.gachaLast.weapon.length) d.gachaLast.weapon = null;
      if (d.gachaLast.skill && !d.gachaLast.skill.length) d.gachaLast.skill = null;
    }
    // equipped weapon must be owned, else pick the strongest owned one
    if (!d.weapons[d.equipped] || d.weapons[d.equipped].count < 1) {
      var best = null, bestScore = -1;
      Object.keys(d.weapons).forEach(function (id) {
        var o2 = d.weapons[id];
        if (o2 && o2.count > 0) { var sc = LG.wAtk(id, o2.lv); if (sc > bestScore) { bestScore = sc; best = id; } }
      });
      d.equipped = best || 'w_staff';
    }
    // make sure at least one skill is equipped
    var anyEq = LG.SKILLS.some(function (sk) { return d.skills[sk.id].owned && d.skills[sk.id].eq; });
    if (!anyEq) { d.skills.slash.eq = true; }
    return d;
  };

  LG.state = null;
  LG.load = function () {
    var ok = false;
    try {
      var raw = localStorage.getItem(LG.SAVE_KEY);
      if (raw) { LG.state = LG.migrate(JSON.parse(raw)); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) LG.state = LG.defaultState();
    return ok;
  };
  LG.save = function () {
    var s = LG.state;
    if (!s) return;
    s.lastSavedAt = Date.now();
    try { localStorage.setItem(LG.SAVE_KEY, JSON.stringify(s)); } catch (e) { }
    if (LG.Auth && LG.Auth.onLocalSave) { try { LG.Auth.onLocalSave(); } catch (e) { } }
  };
  LG.resetSave = function () {
    try { localStorage.removeItem(LG.SAVE_KEY); } catch (e) { }
    LG.state = LG.defaultState();
  };

  LG.checkDaily = function () {
    var s = LG.state, t = LG.todayStr();
    if (s.quests.dailyDate !== t) {
      s.quests.dailyDate = t;
      s.quests.daily = { d_kills: 0, d_pulls: 0, d_upgrades: 0, d_dungeons: 0 };
    }
  };

  LG.regenTickets = function (now) {
    var s = LG.state, d = s.dungeon;
    now = now || Date.now();
    var elapsed = now - d.lastRegen;
    if (elapsed < 0) { d.lastRegen = now; return; }
    var steps = Math.floor(elapsed / LG.DUNG_REGEN);
    var allFull = LG.DUNGEONS.every(function (g) { return (d.tickets[g.id] || 0) >= g.maxT; });
    if (allFull) { d.lastRegen = now; return; }
    if (steps <= 0) return;
    d.lastRegen += steps * LG.DUNG_REGEN;
    var left = steps;
    while (left > 0) {
      var added = false;
      for (var i = 0; i < LG.DUNGEONS.length && left > 0; i++) {
        var g = LG.DUNGEONS[i];
        if ((d.tickets[g.id] || 0) < g.maxT) { d.tickets[g.id] = (d.tickets[g.id] || 0) + 1; left--; added = true; }
      }
      if (!added) { d.lastRegen = now; break; }
    }
  };

  /* ---------------- derived stats ---------------- */
  LG.calc = function () {
    var s = LG.state;
    var p = { atkPct: 0, hpPct: 0, critPct: 0, critDmgPct: 0, aspdPct: 0, goldPct: 0, expPct: 0, skillPct: 0, dmgPct: 0 };
    var weaponAtk = 0;
    for (var i = 0; i < LG.WEAPONS.length; i++) {
      var w = LG.WEAPONS[i], own = s.weapons[w.id];
      if (own && own.count > 0) {
        p[w.passive.k] += w.passive.v;
        if (s.equipped === w.id) weaponAtk = LG.wAtk(w.id, own.lv);
      }
    }
    var rb = 1 + 0.06 * s.essenceTotal;
    var c = { p: p, rebirthMult: rb, weaponAtk: weaponAtk };
    c.baseAtk = 10 + 3 * s.stats.atk;
    c.atk = Math.round((c.baseAtk + weaponAtk) * (1 + p.atkPct) * (1 + p.dmgPct) * rb);
    c.maxHp = Math.round((100 + 15 * s.stats.hp) * (1 + p.hpPct));
    c.crit = Math.min(0.85, 0.05 + 0.005 * s.stats.crit + p.critPct);
    c.critDmg = 1.5 + 0.05 * s.stats.critDmg + p.critDmgPct;
    c.aspd = Math.min(5, (1.0 + 0.02 * s.stats.aspd) * (1 + p.aspdPct));
    c.goldMult = (1 + 0.03 * s.stats.gold) * (1 + p.goldPct) * rb;
    c.expMult = (1 + p.expPct) * (1 + 0.05 * s.blessing.exp);
    c.skillMult = (1 + p.skillPct) * (1 + 0.06 * s.blessing.skill) * rb;
    c.bossMult = (1 + 0.08 * s.blessing.boss);
    c.dmgMult = (1 + p.dmgPct) * rb;
    c.estDps = c.atk * c.aspd * (1 + c.crit * (c.critDmg - 1));
    return c;
  };

  /* ---------------- currency helpers ---------------- */
  LG.addGold = function (n) {
    n = Math.round(n);
    LG.state.gold += n;
    return n;
  };
  LG.addMoon = function (n) {
    n = Math.round(n);
    LG.state.moon = Math.max(0, LG.state.moon + n);
    return n;
  };
  LG.addExp = function (n) {
    var s = LG.state;
    n = Math.round(n);
    s.exp += n;
    var ups = 0;
    while (s.exp >= LG.expNeed(s.level)) {
      s.exp -= LG.expNeed(s.level);
      s.level++;
      ups++;
      if (ups > 200) { s.exp = 0; break; }
    }
    if (ups > 0 && LG.onLevelUp) LG.onLevelUp(ups);
    return n;
  };

  /* ---------------- rebirth ---------------- */
  LG.rebirthGain = function () {
    var s = LG.state;
    return Math.max(1, Math.floor(s.level * 0.5 + (s.chapter - 1) * 20 + s.wave * 0.12));
  };
  LG.canRebirth = function () {
    var s = LG.state;
    return s.level >= 20 && (s.chapter > 1 || s.wave >= 10);
  };
  LG.doRebirth = function () {
    var s = LG.state;
    var gain = LG.rebirthGain();
    s.essence += gain;
    s.essenceTotal += gain;
    s.rebirths++;
    s.level = 1; s.exp = 0;
    s.chapter = 1; s.wave = 1; s.bossReady = false;
    s.gold = 1000;
    s.stats = { atk: 0, hp: 0, crit: 0, critDmg: 0, aspd: 0, gold: 0 };
    s.rates = { gold: 0, exp: 0 };
    return gain;
  };

  /* ---------------- stat purchase ---------------- */
  LG.buyStat = function (key, mode) {
    var s = LG.state;
    var lv = s.stats[key];
    var n = mode === 'max' ? LG.statMaxCount(key, lv, s.gold) : Math.min(mode, 1000);
    if (n <= 0) return 0;
    var cost = LG.statBulkCost(key, lv, n);
    if (cost > s.gold) {
      // fall back to as many as affordable
      n = LG.statMaxCount(key, lv, s.gold);
      if (n <= 0) return 0;
      cost = LG.statBulkCost(key, lv, n);
    }
    s.gold -= cost;
    s.stats[key] = lv + n;
    s.counters.upgrades += n;
    s.quests.daily.d_upgrades += n;
    return n;
  };

  LG.buyBlessing = function (key) {
    var s = LG.state;
    var def = LG.BLESS.filter(function (b) { return b.key === key; })[0];
    var lv = s.blessing[key];
    var cost = def.cost(lv);
    if (s.essence < cost) return false;
    s.essence -= cost;
    s.blessing[key] = lv + 1;
    return true;
  };

  /* ---------------- weapon helpers ---------------- */
  LG.weaponCount = function (id) { var o = LG.state.weapons[id]; return o ? o.count : 0; };
  LG.bestOwnedWeapon = function () {
    var s = LG.state, best = null, bestScore = -1;
    for (var i = 0; i < LG.WEAPONS.length; i++) {
      var w = LG.WEAPONS[i], o = s.weapons[w.id];
      if (o && o.count > 0) {
        var score = LG.wAtk(w.id, o.lv);
        if (score > bestScore) { bestScore = score; best = w.id; }
      }
    }
    return best || 'w_staff';
  };
  LG.equipWeapon = function (id) {
    var s = LG.state;
    if (LG.weaponCount(id) < 1) return false;
    s.equipped = id;
    return true;
  };
  LG.upgradeWeapon = function (id, times) {
    var s = LG.state, o = s.weapons[id];
    times = times || 1;
    if (!o || o.count < 1) return 0;
    var done = 0;
    for (var i = 0; i < times; i++) {
      if (o.lv >= LG.WLV_MAX) break;
      var cost = LG.wUpCost(id, o.lv);
      if (s.gold < cost) break;
      s.gold -= cost; o.lv++; done++;
    }
    return done;
  };
  LG.fuseWeapon = function (id) {
    // fuses 5 duplicates of `id` into a random weapon of the next rarity
    var s = LG.state, o = s.weapons[id];
    var w = LG.WEAPON_BY_ID[id];
    if (!o || o.count < 5) return null;
    var rar = w.rar;
    var idx = LG.RARITY_ORDER.indexOf(rar);
    if (idx < 0 || idx >= LG.RARITY_ORDER.length - 1) return null;
    var nextRar = LG.RARITY_ORDER[idx + 1];
    var pool = LG.weaponsByRar(nextRar);
    var res = pool[Math.floor(Math.random() * pool.length)];
    o.count -= 5;
    if (o.count <= 0) { delete s.weapons[id]; if (s.equipped === id) s.equipped = LG.bestOwnedWeapon(); }
    var no = s.weapons[res.id];
    var isNew = !no || no.count < 1;
    if (!no) { s.weapons[res.id] = { count: 1, lv: 1 }; } else { no.count++; }
    s.counters.fusions++;
    return { weapon: res, isNew: isNew, from: w, count: s.weapons[res.id].count, lv: s.weapons[res.id].lv };
  };
  LG.fuseAllCount = function () {
    // number of fusions possible (simulated greedily from low to high rarity)
    var sim = {}, s = LG.state;
    LG.WEAPONS.forEach(function (w) { var o = s.weapons[w.id]; if (o) sim[w.id] = o.count; });
    var total = 0;
    for (var r = 0; r < LG.RARITY_ORDER.length - 1; r++) {
      var pool = LG.weaponsByRar(LG.RARITY_ORDER[r]);
      for (var i = 0; i < pool.length; i++) {
        var id = pool[i].id, cnt = sim[id] || 0;
        var k = Math.floor(cnt / 5);
        if (k > 0) {
          total += k;
          // distribution of results is random; estimate evenly
          var nextPool = LG.weaponsByRar(LG.RARITY_ORDER[r + 1]);
          for (var j = 0; j < k; j++) {
            var nid = nextPool[j % nextPool.length].id;
            sim[nid] = (sim[nid] || 0) + 1;
          }
        }
      }
    }
    return total;
  };
  LG.fuseAll = function () {
    var results = [];
    var guard = 0;
    while (guard++ < 200) {
      var did = false;
      for (var r = 0; r < LG.RARITY_ORDER.length - 1; r++) {
        var pool = LG.weaponsByRar(LG.RARITY_ORDER[r]);
        for (var i = 0; i < pool.length; i++) {
          if (LG.weaponCount(pool[i].id) >= 5) {
            var res = LG.fuseWeapon(pool[i].id);
            if (res) { results.push(res); did = true; break; }
          }
        }
        if (did) break;
      }
      if (!did) break;
    }
    return results;
  };

  /* ---------------- skills ---------------- */
  LG.equippedSkills = function () {
    var s = LG.state;
    return LG.SKILLS.filter(function (sk) { return s.skills[sk.id].owned && s.skills[sk.id].eq; });
  };
  LG.toggleSkill = function (id) {
    var s = LG.state, st = s.skills[id];
    if (!st.owned) return false;
    if (st.eq) { st.eq = false; return true; }
    var eqCount = LG.equippedSkills().length;
    if (eqCount >= 6) return false;
    st.eq = true;
    return true;
  };
  LG.upgradeSkill = function (id, times) {
    var s = LG.state, st = s.skills[id], sk = LG.SKILL_BY_ID[id];
    times = times || 1;
    if (!st.owned) return 0;
    var done = 0;
    for (var i = 0; i < times; i++) {
      if (st.lv >= LG.SLV_MAX) break;
      var cost = LG.skillCost(sk, st.lv);
      if (s.gold < cost) break;
      s.gold -= cost; st.lv++; done++;
    }
    return done;
  };

  /* ---------------- summon ---------------- */
  LG.SUMMON = {
    weapon: { one: 50, ten: 450, label: '무기 소환', pityMax: 30, pityName: '레전드' },
    skill: { one: 60, ten: 540, label: '스킬 소환', pityMax: 30, pityName: '에픽' }
  };
  LG.summonExpNeed = function (lv) { return 100 + (lv - 1) * 50; };
  LG.addSummonExp = function (type, n) {
    var sm = LG.state.summon[type];
    sm.exp += n;
    while (sm.exp >= LG.summonExpNeed(sm.lv)) {
      sm.exp -= LG.summonExpNeed(sm.lv);
      sm.lv++;
    }
  };
  LG.weaponWeights = function (lv) {
    var t = lv - 1;
    var w = {};
    w.rare = 33;
    w.unique = 15 + 0.5 * t;
    w.epic = 5.5 + 0.5 * t;
    w.legend = 1.3 + 0.15 * t;
    w.star = 0.2 + 0.05 * t;
    w.normal = Math.max(15, 100 - (w.rare + w.unique + w.epic + w.legend + w.star));
    return w;
  };
  LG.skillWeights = function (lv) {
    var t = lv - 1;
    var w = {};
    w.rare = Math.max(30, 68 - 0.8 * t);   // slash + speed combined
    w.unique = 22 + 0.4 * t;
    w.epic = 100 - w.rare - w.unique;
    return w;
  };
  function pickWeighted(weights) {
    var keys = Object.keys(weights), sum = 0, i;
    for (i = 0; i < keys.length; i++) sum += weights[keys[i]];
    var r = Math.random() * sum;
    for (i = 0; i < keys.length; i++) {
      r -= weights[keys[i]];
      if (r <= 0) return keys[i];
    }
    return keys[keys.length - 1];
  }
  LG.pullWeapon = function (n) {
    var s = LG.state, sm = s.summon.weapon, cfg = LG.SUMMON.weapon;
    var cost = n === 10 ? cfg.ten : cfg.one;
    if (s.moon < cost) return null;
    s.moon -= cost;
    var res = [], hits = 0;
    for (var i = 0; i < n; i++) {
      var rar;
      if (sm.pity >= cfg.pityMax - 1) { rar = 'legend'; hits++; }
      else {
        var odds = LG.weaponWeights(sm.lv);
        rar = pickWeighted(odds);
        if (rar === 'legend' || rar === 'star') hits++;
      }
      var pool = LG.weaponsByRar(rar);
      var w = pool[Math.floor(Math.random() * pool.length)];
      var own = s.weapons[w.id];
      var isNew = !own || own.count < 1;
      if (!own) s.weapons[w.id] = { count: 1, lv: 1 }; else own.count++;
      res.push({ kind: 'weapon', id: w.id, rar: rar, isNew: isNew, pityHit: rar === 'legend' && sm.pity >= cfg.pityMax - 1 });
    }
    if (n === 10) {
      // 10-pull guarantee: at least one unique or higher
      var hasHigh = res.some(function (x) { return LG.RARITIES[x.rar].order >= 2; });
      if (!hasHigh) {
        var last = res[res.length - 1];
        if (last.isNew) { var ow = s.weapons[last.id]; ow.count--; if (ow.count <= 0) delete s.weapons[last.id]; }
        else s.weapons[last.id].count--;
        var rar2 = 'unique';
        var pool2 = LG.weaponsByRar(rar2);
        var w2 = pool2[Math.floor(Math.random() * pool2.length)];
        var o2 = s.weapons[w2.id];
        var isNew2 = !o2 || o2.count < 1;
        if (!o2) s.weapons[w2.id] = { count: 1, lv: 1 }; else o2.count++;
        res[res.length - 1] = { kind: 'weapon', id: w2.id, rar: rar2, isNew: isNew2, guaranteed: true };
        if (LG.RARITIES[w2.rar].order >= 4) hits++;
      }
    }
    // pity: reset if any legend+ was rolled, else advance by n
    if (hits > 0) sm.pity = 0; else sm.pity = Math.min(cfg.pityMax - 1, sm.pity + n);
    sm.total += n;
    LG.addSummonExp('weapon', n === 10 ? 150 : 15);
    s.counters.pulls += n;
    s.quests.daily.d_pulls += n;
    s.gachaLast.weapon = res;
    LG.save();
    if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('gacha');
    return res;
  };
  LG.pullSkill = function (n) {
    var s = LG.state, sm = s.summon.skill, cfg = LG.SUMMON.skill;
    var cost = n === 10 ? cfg.ten : cfg.one;
    if (s.moon < cost) return null;
    s.moon -= cost;
    var res = [];
    for (var i = 0; i < n; i++) {
      var sk;
      if (sm.pity >= cfg.pityMax - 1) {
        var epics = LG.SKILL_POOL.filter(function (id) { return LG.SKILL_BY_ID[id].rar === 'epic'; });
        sk = epics[Math.floor(Math.random() * epics.length)];
        res.push({ kind: 'skill', id: sk, rar: 'epic', isNew: false, pityHit: true });
        continue;
      }
      var w = LG.skillWeights(sm.lv);
      var rar = pickWeighted(w);
      var pool = LG.SKILL_POOL.filter(function (id) { return LG.SKILL_BY_ID[id].rar === rar; });
      sk = pool[Math.floor(Math.random() * pool.length)];
      var st = s.skills[sk];
      var isNew = !st.owned;
      if (isNew) { st.owned = true; if (LG.equippedSkills().length < 6) st.eq = true; }
      else st.lv = Math.min(LG.SLV_MAX, st.lv + 1);
      res.push({ kind: 'skill', id: sk, rar: rar, isNew: isNew });
    }
    // 10-pull guarantee: at least one unique or higher (in skill rarity terms: unique/epic)
    if (n === 10) {
      var hi = res.some(function (x) { return x.rar === 'unique' || x.rar === 'epic'; });
      if (!hi) {
        // upgrade last to unique
        var last = res[res.length - 1];
        var lst = s.skills[last.id];
        if (last.isNew) { lst.owned = false; lst.eq = false; } else lst.lv = Math.max(1, lst.lv - 1);
        var uniq = LG.SKILL_POOL.filter(function (id) { return LG.SKILL_BY_ID[id].rar === 'unique'; });
        var nid = uniq[Math.floor(Math.random() * uniq.length)];
        var nst = s.skills[nid];
        var nisNew = !nst.owned;
        if (nisNew) { nst.owned = true; if (LG.equippedSkills().length < 6) nst.eq = true; } else nst.lv = Math.min(LG.SLV_MAX, nst.lv + 1);
        res[res.length - 1] = { kind: 'skill', id: nid, rar: 'unique', isNew: nisNew, guaranteed: true };
      }
    }
    var hit = res.some(function (x) { return x.rar === 'epic' || x.pityHit; });
    if (hit) sm.pity = 0; else sm.pity = Math.min(cfg.pityMax - 1, sm.pity + n);
    sm.total += n;
    LG.addSummonExp('skill', n === 10 ? 150 : 15);
    s.counters.pulls += n;
    s.quests.daily.d_pulls += n;
    s.gachaLast.skill = res;
    LG.save();
    if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('gacha');
    return res;
  };

  /* ---------------- quests ---------------- */
  LG.questProgress = function (q) {
    var s = LG.state;
    switch (q.metric) {
      case 'welcome': return 1;
      case 'kills': return s.counters.kills;
      case 'upgrades': return s.counters.upgrades;
      case 'pulls': return s.counters.pulls;
      case 'waves': return s.counters.waves;
      case 'fusions': return s.counters.fusions;
      default: return s.quests.daily[q.metric] || 0;
    }
  };
  LG.questClaimed = function (q) {
    var c = LG.state.quests.claimed[q.id];
    if (q.daily) return c === LG.todayStr();
    return !!c;
  };
  LG.questCanClaim = function (q) {
    return !LG.questClaimed(q) && LG.questProgress(q) >= q.goal;
  };
  LG.claimQuest = function (id) {
    var q = LG.QUESTS.filter(function (x) { return x.id === id; })[0];
    if (!q || !LG.questCanClaim(q)) return false;
    LG.state.quests.claimed[q.id] = q.daily ? LG.todayStr() : true;
    LG.addMoon(q.reward);
    LG.save();
    return true;
  };
  LG.claimableQuests = function () {
    return LG.QUESTS.filter(LG.questCanClaim);
  };

  /* ---------------- titles / helpers ---------------- */
  LG.rar = function (key) { return LG.RARITIES[key]; };
})();
