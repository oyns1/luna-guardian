/* =========================================================
   LUNA GUARDIAN — UI layer
   ========================================================= */
(function () {
  'use strict';
  var LG = window.LG;
  var ICO = LG.ICO;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function setTxt(el, v) { if (el && el.dataset.v !== v) { el.dataset.v = v; el.textContent = v; } }

  var U = LG.U = { ui: { tab: 'stats', sub: 'stat', buy: 1, selW: 'w_staff', gacha: 'weapon', revT: [], modalOpen: false } };
  var ui = U.ui;

  /* ---------- inline svg ---------- */
  var STAT_SVG = {
    'ri-atk': '<svg viewBox="0 0 48 48"><path d="M24 3l6 8v22H18V11z" fill="#fff"/><rect x="13" y="33" width="22" height="5.5" rx="2.5" fill="#fff"/><rect x="20.5" y="38" width="7" height="8" rx="2.5" fill="#fff"/></svg>',
    'ri-hp': '<svg viewBox="0 0 48 48"><path d="M24 42S6 30 6 18a10 10 0 0118-6 10 10 0 0118 6c0 12-18 24-18 24z" fill="#fff"/></svg>',
    'ri-crit': '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#fff" stroke-width="4"/><path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="24" r="4.5" fill="#fff"/></svg>',
    'ri-critd': '<svg viewBox="0 0 48 48"><path d="M24 4l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#fff"/><path d="M39 5l1.6 3.6L44 10l-3.4 1.4L39 15l-1.6-3.6L34 10l3.4-1.4z" fill="#fff"/></svg>',
    'ri-spd': '<svg viewBox="0 0 48 48"><path d="M28 4L9 27h12l-3 17 19-24H25z" fill="#fff"/></svg>',
    'ri-gold': '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="4"/><path d="M24 13l2.8 6 6.6.8-4.9 4.4 1.3 6.5L24 27.5 18.2 30.7l1.3-6.5-4.9-4.4 6.6-.8z" fill="#fff"/></svg>',
    'ri-exp': '<svg viewBox="0 0 48 48"><path d="M24 6l14 16h-9v20H19V22h-9z" fill="#fff"/></svg>',
    'ri-skill': '<svg viewBox="0 0 48 48"><path d="M23 4l4.6 12.6L40 21.5l-12.4 4.9L23 39l-4.6-12.6L6 21.5l12.4-4.9z" fill="#fff"/><path d="M38 32l2 4.4 4.4 2-4.4 2L38 45l-2-4.6-4.4-2 4.4-2z" fill="#fff"/></svg>',
    'ri-boss': '<svg viewBox="0 0 48 48"><path d="M6 37l4-21 9 9 5-15 5 15 9-9 4 21z" fill="#fff"/><rect x="8" y="39" width="32" height="4.5" rx="2" fill="#fff"/></svg>'
  };
  var SKILL_SVG = {
    meteor: '<svg viewBox="0 0 48 48"><path d="M43 5L28 20M38 4l-9 9M44 10l-9 9" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M24 16l3.5 7.6 8.2.9-6.1 5.5 1.7 8-7.3-4.2-7.3 4.2 1.7-8-6.1-5.5 8.2-.9z" fill="#fff"/></svg>',
    slash: '<svg viewBox="0 0 48 48"><path d="M8 38C10 18 28 8 42 10C30 16 22 26 18 40Z" fill="#fff"/><path d="M37 27l1.7 3.8 3.8 1.7-3.8 1.7L37 38l-1.7-3.8-3.8-1.7 3.8-1.7z" fill="#fff"/></svg>',
    ice: '<svg viewBox="0 0 48 48"><g stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"><path d="M24 5v38M7.5 14.5l33 19M40.5 14.5l-33 19"/><path d="M19 9l5 4 5-4M19 39l5-4 5 4M10 19l6 1-1-6M38 29l-6-1 1 6M38 19l-6 1 1-6M10 29l6-1-1 6"/></g></svg>',
    speed: '<svg viewBox="0 0 48 48"><path d="M28 4L9 27h12l-3 17 19-24H25z" fill="#fff"/></svg>',
    shield: '<svg viewBox="0 0 48 48"><path d="M24 5l16 6v12c0 10-7 17-16 21-9-4-16-11-16-21V11z" fill="rgba(255,255,255,.16)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M24 14a9 9 0 109 9 7 7 0 01-9-9z" fill="#fff"/></svg>',
    awaken: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8" fill="#fff"/><g stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4.2 4.2M33.8 33.8L38 38M38 10l-4.2 4.2M14.2 33.8L10 38"/></g></svg>'
  };
  var TABS = [
    { id: 'stats', label: '능력치', svg: '<svg viewBox="0 0 48 48" fill="currentColor"><rect x="9" y="24" width="7.5" height="15" rx="2.5"/><rect x="20.2" y="16" width="7.5" height="23" rx="2.5"/><rect x="31.5" y="8" width="7.5" height="31" rx="2.5"/><path d="M7 42.5h34" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>' },
    { id: 'weapons', label: '무기·합성', svg: '<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 3l6 8v20H18V11z"/><rect x="13" y="31" width="22" height="5" rx="2.5"/><rect x="20.5" y="36" width="7" height="9" rx="2.5"/><path d="M40 7l1.6 3.6 3.6 1.6-3.6 1.6L40 17.4l-1.6-3.6-3.6-1.6 3.6-1.6z"/></svg>' },
    { id: 'skills', label: '스킬', svg: '<svg viewBox="0 0 48 48" fill="currentColor"><path d="M23 4l4.6 12.6L40 21.5l-12.4 4.9L23 39l-4.6-12.6L6 21.5l12.4-4.9z"/><path d="M38 32l2 4.4 4.4 2-4.4 2L38 45l-2-4.6-4.4-2 4.4-2z"/></svg>' },
    { id: 'dungeon', label: '던전', svg: '<svg viewBox="0 0 48 48" fill="currentColor"><path d="M8 43V22a16 16 0 0132 0v21h-9.5V25a6.5 6.5 0 00-13 0v18z"/><path d="M24 7v-4l8 3-8 3z" opacity=".9"/></svg>' },
    { id: 'gacha', label: '뽑기', svg: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17.5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 11.5l3.7 8.2 8.9.9-6.7 6 2 8.7L24 30.8l-7.9 4.5 2-8.7-6.7-6 8.9-.9z" fill="currentColor"/></svg>' }
  ];
  U.TABS = TABS;

  /* =========================================================
     toast
     ========================================================= */
  U.toast = function (msg, kind) {
    var root = $('#toast-root');
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 1500);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1950);
    while (root.children.length > 3) root.removeChild(root.firstChild);
  };

  /* =========================================================
     modal helpers
     ========================================================= */
  U.closeModal = function () {
    var r = $('#modal-root');
    r.innerHTML = '';
    r.classList.remove('show');
    ui.modalOpen = false;
    if (U.onModalClose) { var f = U.onModalClose; U.onModalClose = null; f(); }
  };
  U.modal = function (inner, opts) {
    opts = opts || {};
    var r = $('#modal-root');
    r.innerHTML = '';
    var back = document.createElement('div');
    back.className = 'mback';
    var m = document.createElement('div');
    m.className = 'modal ' + (opts.cls || '');
    m.innerHTML = inner;
    back.appendChild(m);
    r.appendChild(back);
    r.classList.add('show');
    ui.modalOpen = true;
    if (opts.dismiss) {
      back.addEventListener('click', function (e) { if (e.target === back) U.closeModal(); });
    }
    return m;
  };
  U.confirm = function (o) {
    var m = U.modal(
      '<div class="m-title">' + o.title + '</div>' +
      '<div class="m-body">' + o.body + '</div>' +
      '<div class="m-actions">' +
      '<button class="mbtn ghost" data-mc>' + (o.cancel || '취소') + '</button>' +
      '<button class="mbtn gold" data-mo>' + (o.ok || '확인') + '</button>' +
      '</div>', { cls: o.cls });
    $('[data-mc]', m).addEventListener('click', function () { U.closeModal(); if (o.onCancel) o.onCancel(); });
    $('[data-mo]', m).addEventListener('click', function () { U.closeModal(); o.onOk(); });
  };

  /* =========================================================
     NAV
     ========================================================= */
  U.buildNav = function () {
    var nav = $('#nav');
    nav.innerHTML = TABS.map(function (t) {
      return '<button class="tab" data-tab="' + t.id + '">' + t.svg + '<span>' + t.label + '</span><i class="badge" data-badge="' + t.id + '"></i></button>';
    }).join('');
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('.tab');
      if (!b) return;
      U.setTab(b.dataset.tab);
    });
  };
  U.setTab = function (tab) {
    ui.tab = tab;
    try { sessionStorage.setItem('luna_tab', tab); } catch (e) { }
    $$('#nav .tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === tab); });
    $('#sheet').classList.toggle('hide', tab !== 'stats');
    ['weapons', 'skills', 'dungeon', 'gacha'].forEach(function (t) {
      $('#page-' + t).classList.toggle('show', t === tab);
    });
    LG.Battle.renderEnabled = (tab === 'stats');
    if (tab === 'weapons') renderWeapons();
    else if (tab === 'skills') renderSkills();
    else if (tab === 'dungeon') renderDungeon();
    else if (tab === 'gacha') renderGacha();
    else if (tab === 'stats') { renderSheet(); }
    updateBadges();
    if (LG.SFX) LG.SFX.play('tap');
  };

  function updateBadges() {
    var n = LG.claimableQuests().length;
    $$('#nav [data-badge]').forEach(function (b) { b.classList.toggle('on', b.dataset.badge === 'gacha' && n > 0); });
    var qb = $('#q-badge');
    if (qb) qb.classList.toggle('on', n > 0);
  }
  U.updateBadges = updateBadges;

  /* =========================================================
     HUD
     ========================================================= */
  U.buildSkillBar = function () {
    var box = $('#skills');
    var eqs = LG.equippedSkills();
    var html = '';
    var slots = [];
    for (var i = 0; i < 6; i++) slots.push(eqs[i] || null);
    slots.forEach(function (sk) {
      if (!sk) {
        html += '<div class="sk empty"><span class="sring"><span class="disc"><b class="plus">+</b></span></span><span class="sl">빈 슬롯</span></div>';
        return;
      }
      if (sk.id === 'awaken') {
        html += '<button class="sk awaken" data-sk="' + sk.id + '"><span class="sring"><span class="disc">' + SKILL_SVG.awaken + '<b class="pct" data-pct>0%</b></span></span><span class="sl">' + sk.short + '</span></button>';
      } else {
        html += '<button class="sk ' + (sk.ring || '') + '" data-sk="' + sk.id + '"><span class="sring"><span class="disc ' + sk.disc + '">' + SKILL_SVG[sk.id] + '<i class="cd"></i><b class="cdnum"></b></span></span><span class="sl">' + sk.short + '</span></button>';
      }
    });
    html += '<button class="sk auto" data-auto><span class="sring"><span class="disc"><b class="autotxt">AUTO</b></span></span><span class="sl">자동 전투</span></button>';
    box.innerHTML = html;
  };
  U.updateSkillBar = function () {
    var s = LG.state, B = LG.Battle;
    $$('#skills [data-sk]').forEach(function (el) {
      var id = el.dataset.sk;
      var st = s.skills[id], sk = LG.SKILL_BY_ID[id];
      if (!st || !sk) return;
      if (id === 'awaken') {
        var pct = Math.floor(B.charge);
        var pe = el.querySelector('[data-pct]');
        setTxt(pe, pct + '%');
        el.classList.toggle('full', pct >= 100);
        el.classList.toggle('awaken', true);
        var ring = el.querySelector('.sring');
        ring.style.background = 'conic-gradient(from -90deg, #ffe9a8 0deg, #ff9ae0 ' + (pct * 2.95) + 'deg, #ffd76a ' + (pct * 3.6) + 'deg, rgba(20,24,60,.88) ' + (pct * 3.6) + 'deg)';
      } else {
        var cd = B.cds[id] || 0;
        var ratio = cd > 0 ? cd / sk.cd : 0;
        el.classList.toggle('cooling', cd > 0);
        el.querySelector('.cd').style.setProperty('--deg', (ratio * 360).toFixed(0) + 'deg');
        var num = el.querySelector('.cdnum');
        setTxt(num, cd > 0 ? (cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1)) : '');
        num.style.display = cd > 0 ? '' : 'none';
      }
    });
    var au = $('#skills [data-auto]');
    if (au) {
      au.classList.toggle('on', !!s.settings.auto);
      var sl = au.querySelector('.sl');
      setTxt(sl, s.settings.auto ? '자동 전투' : '수동 전투');
    }
  };

  /* ---------- HUD tick (fast) ---------- */
  U.tick = function () {
    var s = LG.state, B = LG.Battle, c = LG.calc();
    if (!s) return;
    setTxt($('#hud-gold'), LG.fmt(s.gold));
    setTxt($('#hud-moon'), LG.fmt(s.moon));
    setTxt($('#hud-lv'), 'Lv.' + s.level);
    setTxt($('#sheet-gold'), LG.fmt(s.gold));

    // hp / exp bars
    var hpK = Math.max(0, Math.min(1, B.hero.hp / Math.max(1, B.hero.maxHp)));
    $('#hp-fill').style.width = (hpK * 100).toFixed(1) + '%';
    setTxt($('#hp-text'), LG.fmt(Math.max(0, B.hero.hp)) + ' / ' + LG.fmt(B.hero.maxHp));
    var need = LG.expNeed(s.level);
    var xpK = Math.max(0, Math.min(1, s.exp / need));
    $('#xp-fill').style.width = (xpK * 100).toFixed(1) + '%';
    setTxt($('#xp-text'), 'Lv.' + s.level + ' · ' + Math.floor(xpK * 100) + '%');

    // boss bar (chapter boss / raid boss / stage 50 mid-boss)
    var bb = $('#bossbar');
    var act = (B.activeBoss ? B.activeBoss() : null);
    var bossOn = !!(act && act.enemy);
    bb.classList.toggle('hide', !bossOn);
    if (bossOn) {
      var b = act.enemy;
      var isMid = act.kind === 'mid';
      var isRaid = act.kind === 'raid';
      setTxt($('#bossbar-name'), b.name + (isMid ? ' · 중간 보스' : ''));
      setTxt($('#bossbar-hp'), LG.fmt(Math.max(0, b.hp)) + ' / ' + LG.fmt(b.maxHp));
      $('#bossbar-fill').style.width = Math.max(0, Math.min(1, b.hp / b.maxHp) * 100).toFixed(1) + '%';
      setTxt($('#bossbar-time'), isMid ? 'MID BOSS' : Math.ceil(Math.max(0, B.bossTimer)) + '초');
      bb.classList.toggle('raid', isRaid);
      bb.classList.toggle('mid', isMid);
      // BREAK gauge (stage 50 mid-boss & chapter/raid boss)
      var brkWrap = $('#bossbar-break');
      var brkOn = !!b.breakable;
      if (brkWrap) brkWrap.classList.toggle('hide', !brkOn);
      if (brkOn) {
        var stunned = b.breakStun > 0;
        var applyPct = stunned ? Math.max(0, Math.min(1, b.breakStun / 4)) : Math.max(0, Math.min(1, b.breakGauge || 0));
        $('#bossbar-break-fill').style.width = (applyPct * 100).toFixed(1) + '%';
        setTxt($('#bossbar-break-pct'), stunned ? 'BREAK! ' + b.breakStun.toFixed(1) + 's' : Math.floor(applyPct * 100) + '%');
        bb.classList.toggle('broken', stunned);
      } else {
        bb.classList.remove('broken');
      }
    } else {
      bb.classList.remove('broken', 'mid');
    }
    // dungeon bar
    var db = $('#dungeonbar');
    var dungOn = (B.mode === 'dungeon');
    db.classList.toggle('hide', !dungOn);
    if (dungOn) {
      var def = LG.dungeonDef(B.dungeon);
      setTxt($('#dungeonbar-name'), def.name);
      setTxt($('#dungeonbar-wave'), B.dungeon === 'raid' ? '보스 레이드' : (B.dungeonWave + ' / ' + def.waves + ' 웨이브'));
      var tbtn = $('#dungeonbar-time');
      setTxt(tbtn, B.boss ? Math.ceil(Math.max(0, B.bossTimer)) + '초' : '');
    }
    // revive
    var rv = $('#revive');
    rv.classList.toggle('hide', !B.hero.dead);
    if (B.hero.dead) setTxt($('#revive-num'), Math.ceil(Math.max(0, B.hero.respawn)).toString());

    // skill bar
    U.updateSkillBar();

    // boss button state
    var bbtn = $('#boss-btn');
    if (B.mode === 'dungeon') {
      bbtn.classList.add('hide');
    } else {
      bbtn.classList.remove('hide');
      bbtn.classList.toggle('locked', !s.bossReady);
      bbtn.classList.toggle('fighting', bossOn);
      var ch = LG.chapter(s.chapter);
      if (s.bossReady) {
        setTxt($('#boss-name'), ch.boss + ' · 챕터 보스');
        setTxt($('#boss-enter'), bossOn ? '전투 중' : '입장 ▶');
        setTxt($('.bt', bbtn), '보스 도전');
      } else {
        setTxt($('#boss-name'), '스테이지 100 도달 시 해금');
        setTxt($('#boss-enter'), '');
        setTxt($('.bt', bbtn), '보스 도전');
      }
    }

    // sheet affordability
    tickSheetAfford(c);
    tickDungeonTimers();
  };

  /* =========================================================
     STATS SHEET (능력치 / 달의 축복)
     ========================================================= */
  U.buildSheet = function () {
    // subtabs
    $$('#sheet .stab').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.sub = b.dataset.sub;
        $$('#sheet .stab').forEach(function (x) { x.classList.toggle('active', x === b); });
        $('#sheet-stat').classList.toggle('hide', ui.sub !== 'stat');
        $('#sheet-bless').classList.toggle('hide', ui.sub !== 'bless');
        renderSheet();
        if (LG.SFX) LG.SFX.play('tap');
      });
    });
    $('#buymode').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      ui.buy = b.dataset.n === 'max' ? 'max' : parseInt(b.dataset.n, 10);
      $$('#buymode button').forEach(function (x) { x.classList.toggle('on', x === b); });
      renderSheet();
      if (LG.SFX) LG.SFX.play('tap');
    });
    $('#stat-rows').addEventListener('click', function (e) {
      var row = e.target.closest('.row');
      if (!row) return;
      var key = row.dataset.stat;
      var n = LG.buyStat(key, ui.buy);
      if (n > 0) {
        if (LG.SFX) LG.SFX.play('upgrade');
        U.toast(LG.statDef(key).name + ' Lv.' + LG.state.stats[key] + ' 달성!', 'gold');
        renderSheet(); LG.save();
      } else {
        if (LG.SFX) LG.SFX.play('err');
        U.toast('골드가 부족합니다', 'warn');
      }
    });
    $('#sheet-bless').addEventListener('click', function (e) {
      var b = e.target.closest('[data-bless]');
      if (!b) return;
      var key = b.dataset.bless;
      if (LG.buyBlessing(key)) {
        if (LG.SFX) LG.SFX.play('upgrade');
        U.toast('달의 축복 강화!', 'gold');
        renderSheet(); LG.save();
      } else {
        if (LG.SFX) LG.SFX.play('err');
        U.toast('달의 정수가 부족합니다', 'warn');
      }
    });
  };

  function renderSheet() {
    var s = LG.state, c = LG.calc();
    // stat rows
    var rows = LG.STATS.map(function (d) {
      var lv = s.stats[d.key];
      return '<div class="row" data-stat="' + d.key + '">' +
        '<div class="ricon ' + d.icon + '">' + STAT_SVG[d.icon] + '</div>' +
        '<div class="rtext">' +
        '<div class="rline"><span class="rname">' + d.name + '</span><span class="rlv">Lv.' + lv + '</span></div>' +
        '<div class="rsub">' + d.fmt(s, c) + '</div>' +
        '</div>' +
        '<div class="rcost">' + ICO.gold + '<span data-cost="' + d.key + '">0</span></div>' +
        '<div class="rbtn">강화</div>' +
        '</div>';
    }).join('');
    $('#stat-rows').innerHTML = rows;

    // blessing
    var rb = 1 + 0.06 * s.essenceTotal;
    var bl = LG.BLESS.map(function (b) {
      var lv = s.blessing[b.key];
      var cost = b.cost(lv);
      var can = s.essence >= cost;
      return '<div class="brow">' +
        '<div class="ricon ' + b.icon + '">' + STAT_SVG[b.icon] + '</div>' +
        '<div class="rtext"><div class="rline"><span class="rname">' + b.name + '</span><span class="rlv">Lv.' + lv + '</span></div>' +
        '<div class="rsub">' + b.desc(lv) + '</div></div>' +
        '<button class="bbtn ' + (can ? 'gold' : 'dim') + '" data-bless="' + b.key + '">' + ICO.essence + '<span>' + cost + '</span></button>' +
        '</div>';
    }).join('');
    $('#sheet-bless').innerHTML =
      '<div class="bless-info">' +
      '<div class="bi-line"><span>보유 달의 정수</span><b>' + ICO.essence + ' ' + s.essence + '</b></div>' +
      '<div class="bi-line"><span>누적 정수 배율</span><b>+' + LG.pct(rb - 1) + '%</b></div>' +
      '<div class="bi-note">환생(던전 탭)으로 달의 정수를 얻고, 영구 배율과 축복을 올리세요. 축복은 환생해도 유지됩니다.</div>' +
      '</div>' + bl;
    tickSheetAfford(c);
  }

  function tickSheetAfford(c) {
    if (ui.tab !== 'stats' || ui.sub !== 'stat') return;
    var s = LG.state;
    $$('#stat-rows .row').forEach(function (row) {
      var key = row.dataset.stat, lv = s.stats[key];
      var n = ui.buy === 'max' ? LG.statMaxCount(key, lv, s.gold) : Math.min(ui.buy, LG.statMaxCount(key, lv, s.gold));
      var showCost, can;
      if (n > 0) { showCost = LG.statBulkCost(key, lv, n); can = true; }
      else { showCost = LG.statCost(key, lv); can = false; }
      var el = row.querySelector('[data-cost]');
      setTxt(el, LG.fmt(showCost));
      row.classList.toggle('cant', !can);
      var b = row.querySelector('.rbtn');
      if (ui.buy === 'max') setTxt(b, n > 0 ? '강화' : '강화');
    });
  }

  /* =========================================================
     WEAPONS PAGE
     ========================================================= */
  U.buildWeapons = function () {
    var page = $('#page-weapons');
    page.addEventListener('click', function (e) {
      var t = e.target.closest('[data-w],[data-act],[data-fuse-all],[data-fuse-one]');
      if (!t) return;
      if (t.dataset.act === 'top') { page.querySelector('.page-inner').scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (t.dataset.w) {
        ui.selW = t.dataset.w;
        renderWeapons();
        if (LG.SFX) LG.SFX.play('tap');
        return;
      }
      if (t.dataset.fuseAll !== undefined) { confirmFuseAll(); return; }
      if (t.dataset.fuseOne !== undefined) { confirmFuse(ui.selW); return; }
      var act = t.dataset.act;
      var id = ui.selW;
      if (act === 'equip') {
        if (LG.equipWeapon(id)) { if (LG.SFX) LG.SFX.play('equip'); U.toast(LG.WEAPON_BY_ID[id].name + ' 장착!'); renderWeapons(); renderSheet(); LG.save(); }
      } else if (act === 'upgrade') {
        var n = LG.upgradeWeapon(id, 1);
        if (n > 0) { if (LG.SFX) LG.SFX.play('upgrade'); renderWeapons(); LG.save(); }
        else { if (LG.SFX) LG.SFX.play('err'); U.toast(LG.state.weapons[id].lv >= LG.WLV_MAX ? '최대 레벨입니다' : '골드가 부족합니다', 'warn'); }
      }
    });
  };

  function weaponCard(w) {
    var s = LG.state, o = s.weapons[w.id], own = o && o.count > 0;
    var R = LG.RARITIES[w.rar];
    return '<button class="wcard r-' + w.rar + (ui.selW === w.id ? ' sel' : '') + (own ? '' : ' locked') + '" data-w="' + w.id + '">' +
      '<img src="' + w.img + '" alt="" draggable="false">' +
      '<span class="chip-rar">' + R.name + '</span>' +
      (own ? '<span class="chip-cnt">×' + o.count + '</span>' : '') +
      '<span class="wshade"></span>' +
      (own ? '<span class="wname">' + w.name + '</span><span class="wlv">Lv.' + o.lv + '</span>'
        : '<span class="wname">' + w.name + '</span><span class="wlv lock">미보유</span>') +
      '</button>';
  }

  function renderWeapons() {
    var s = LG.state, page = $('#page-weapons');
    var scroll = page.querySelector('.page-inner');
    var keepScroll = scroll ? scroll.scrollTop : 0;
    var sel = LG.WEAPON_BY_ID[ui.selW] || LG.WEAPON_BY_ID[s.equipped];
    ui.selW = sel.id;
    var o = s.weapons[sel.id], own = o && o.count > 0;
    var R = LG.RARITIES[sel.rar];
    var eqW = LG.WEAPON_BY_ID[s.equipped], eqO = s.weapons[s.equipped];
    var ownedKinds = LG.WEAPONS.filter(function (w) { return LG.weaponCount(w.id) > 0; }).length;
    var fuseAllN = LG.fuseAllCount();

    var eqCard =
      '<div class="eqcard r-' + eqW.rar + '">' +
      '<div class="eqico"><img src="' + eqW.img + '" alt=""></div>' +
      '<div class="eqinfo">' +
      '<div class="eqline"><span class="eqname">' + eqW.name + '</span><span class="rar-chip r-' + eqW.rar + '">' + LG.RARITIES[eqW.rar].name + '</span></div>' +
      '<div class="eqsub">Lv.' + (eqO ? eqO.lv : 1) + ' · 공격력 <b>' + LG.fmt(LG.wAtk(eqW.id, eqO ? eqO.lv : 1)) + '</b> · 보유 효과 <b>' + eqW.ptext + '</b></div>' +
      '</div><span class="eqbadge">장착 중</span></div>';

    var grid = '<div class="wgrid">' + LG.WEAPONS.map(weaponCard).join('') + '</div>';

    var detail;
    if (own) {
      var atkNow = LG.wAtk(sel.id, o.lv);
      var atkNext = o.lv < LG.WLV_MAX ? LG.wAtk(sel.id, o.lv + 1) : atkNow;
      var upCost = LG.wUpCost(sel.id, o.lv);
      var maxed = o.lv >= LG.WLV_MAX;
      detail =
        '<div class="wdetail r-' + sel.rar + '">' +
        '<div class="wd-head">' +
        '<div class="wd-ico"><img src="' + sel.img + '" alt=""></div>' +
        '<div class="wd-info">' +
        '<div class="wd-line"><span class="wd-name">' + sel.name + '</span><span class="wd-lv">Lv.' + o.lv + '</span></div>' +
        '<div class="wd-stars">' + starsHTML(R.stars, R.color) + '<span class="wd-cnt">보유 ×' + o.count + '</span></div>' +
        '<div class="wd-atk">공격력 <b>' + LG.fmt(atkNow) + '</b>' + (maxed ? '' : ' → <b class="up">' + LG.fmt(atkNext) + '</b>') + '</div>' +
        '</div></div>' +
        '<div class="wd-pass"><span class="pico">' + ICO.bolt + '</span>보유 효과: <b>' + sel.ptext + '</b><span class="pnote">장착하지 않아도 적용</span></div>' +
        '<div class="wd-btns">' +
        '<button class="wbtn ' + (s.equipped === sel.id ? 'on' : 'cyan') + '" data-act="equip"' + (s.equipped === sel.id ? ' disabled' : '') + '>' + (s.equipped === sel.id ? '장착 중' : '장착') + '</button>' +
        '<button class="wbtn gold" data-act="upgrade"' + (maxed ? ' disabled' : '') + '>' + (maxed ? '최대 레벨' : '강화 ' + ICO.gold + ' ' + LG.fmt(upCost)) + '</button>' +
        '</div></div>';
      var canFuse = o.count >= 5 && LG.RARITY_ORDER.indexOf(sel.rar) < LG.RARITY_ORDER.length - 1;
      var nextR = LG.RARITY_ORDER[Math.min(LG.RARITY_ORDER.length - 1, LG.RARITY_ORDER.indexOf(sel.rar) + 1)];
      var slots = '';
      for (var i = 0; i < 5; i++) slots += i < Math.min(5, o.count) ? '<span class="fslot on"><img src="' + sel.img + '" alt=""></span>' : '<span class="fslot"></span>';
      detail +=
        '<div class="fuse">' +
        '<div class="fuse-l"><div class="fuse-t">합성 재료</div><div class="fuse-c">' + Math.min(5, o.count) + ' / 5</div></div>' +
        '<div class="fuse-slots">' + slots + '</div>' +
        '</div>' +
        '<button class="wbig ' + (canFuse ? 'gold' : 'dim') + '" data-fuse-one' + (canFuse ? '' : ' disabled') + '>' +
        '<span class="wb-star">★</span><span class="wb-t">5개 합성</span><span class="wb-sub">' + (LG.RARITY_ORDER.indexOf(sel.rar) >= LG.RARITY_ORDER.length - 1 ? '스타 등급은 최고 등급' : LG.RARITIES[nextR].name + ' 등급 확정') + '</span></button>';
    } else {
      detail =
        '<div class="wdetail r-' + sel.rar + ' locked">' +
        '<div class="wd-head">' +
        '<div class="wd-ico dim"><img src="' + sel.img + '" alt=""></div>' +
        '<div class="wd-info">' +
        '<div class="wd-line"><span class="wd-name">' + sel.name + '</span><span class="wd-lv">미보유</span></div>' +
        '<div class="wd-stars">' + starsHTML(R.stars, R.color) + '<span class="wd-cnt">' + R.name + ' 무기</span></div>' +
        '<div class="wd-atk">기본 공격력 <b>' + LG.fmt(sel.base) + '</b></div>' +
        '</div></div>' +
        '<div class="wd-pass"><span class="pico">' + ICO.bolt + '</span>보유 효과: <b>' + sel.ptext + '</b></div>' +
        '<div class="wd-empty">뽑기에서 획득하거나, 아래 등급 무기 5개를 합성해 만날 수 있어요.</div>' +
        '</div>';
    }

    var html =
      '<div class="page-bg"></div>' +
      '<div class="page-inner">' +
      '<div class="topbar"><div class="tb-title">무기·합성 <span class="en">WEAPON</span></div>' +
      '<div class="tb-right"><div class="curr"><span class="cico">' + ICO.gold + '</span><span class="cval">' + LG.fmt(s.gold) + '</span></div></div></div>' +
      eqCard +
      '<div class="sechead"><div class="stl"><span class="gem"></span>보유 무기 <span class="cnt">' + ownedKinds + ' / ' + LG.WEAPONS.length + '</span></div>' +
      '<button class="minibtn ' + (fuseAllN > 0 ? 'gold' : 'dim') + '" data-fuse-all' + (fuseAllN > 0 ? '' : ' disabled') + '>' + (fuseAllN > 0 ? '일괄 합성 ×' + fuseAllN : '일괄 합성') + '</button></div>' +
      grid + detail +
      '<div class="pnote-bottom">· 같은 무기 5개를 합성하면 한 등급 위 무기 1개로 변신합니다. 보유 효과는 장착하지 않아도 계속 적용됩니다.</div>' +
      '<div class="padtail"></div></div>';
    page.innerHTML = html;
    var sc = page.querySelector('.page-inner');
    if (sc) sc.scrollTop = keepScroll;
  }

  function starsHTML(n, col) {
    var h = '';
    for (var i = 0; i < 6; i++) h += '<span class="' + (i < n ? 'on' : 'off') + '" style="color:' + (i < n ? col : '') + '">★</span>';
    return h;
  }

  function confirmFuse(id) {
    var w = LG.WEAPON_BY_ID[id], o = LG.state.weapons[id];
    if (!o || o.count < 5) return;
    var idx = LG.RARITY_ORDER.indexOf(w.rar);
    if (idx >= LG.RARITY_ORDER.length - 1) return;
    var nextR = LG.RARITY_ORDER[idx + 1];
    U.confirm({
      title: '5개 합성',
      body: '<div class="cf">' +
        '<div class="cf-row"><span class="cf-ico"><img src="' + w.img + '" alt=""></span><span class="cf-txt">' + w.name + ' ×5<br><small>(' + LG.RARITIES[w.rar].name + ' · 보유 ×' + o.count + ')</small></span></div>' +
        '<div class="cf-arrow">▼</div>' +
        '<div class="cf-row"><span class="cf-ico res r-' + nextR + '">★</span><span class="cf-txt"><b>' + LG.RARITIES[nextR].name + ' 등급 무기 1개 확정</b><br><small>무작위 등급 이상 · 보유 효과 즉시 적용</small></span></div>' +
        '</div><div class="cf-warn">재료 5개는 소모되며 되돌릴 수 없습니다.</div>',
      ok: '합성하기',
      onOk: function () {
        var res = LG.fuseWeapon(id);
        if (!res) return;
        ui.selW = res.weapon.id;
        if (LG.SFX) LG.SFX.play('fuse');
        LG.save();
        if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('merge');
        showFuseResult([res]);
      }
    });
  }
  function confirmFuseAll() {
    var n = LG.fuseAllCount();
    if (n <= 0) return;
    U.confirm({
      title: '일괄 합성',
      body: '<div class="cf-note">보유 중인 <b>×5 이상</b> 무기를 모두 찾아 <b>' + n + '회</b> 합성합니다.<br>결과는 등급 이상으로 확정되며, 재료는 소모됩니다.</div>',
      ok: '일괄 합성 (' + n + '회)',
      onOk: function () {
        var results = LG.fuseAll();
        if (!results.length) return;
        if (LG.SFX) LG.SFX.play('fuse');
        ui.selW = results[results.length - 1].weapon.id;
        LG.save();
        if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('merge');
        showFuseResult(results);
      }
    });
  }
  function showFuseResult(results) {
    var cards = results.map(function (r) {
      var R = LG.RARITIES[r.weapon.rar];
      return '<div class="fcard r-' + r.weapon.rar + '">' +
        '<span class="fcard-rar">' + R.name + '</span>' +
        (r.isNew ? '<span class="fcard-new">NEW</span>' : '') +
        '<img src="' + r.weapon.img + '" alt="">' +
        '<span class="fcard-name">' + r.weapon.name + '</span></div>';
    }).join('');
    var m = U.modal(
      '<div class="m-title gold">합성 성공!</div>' +
      '<div class="m-body"><div class="fres ' + (results.length > 1 ? 'many' : '') + '">' + cards + '</div>' +
      (results.length === 1 ? '<div class="fres-desc">' + results[0].weapon.name + ' — 보유 효과 <b>' + results[0].weapon.ptext + '</b> 획득!</div>' : '') + '</div>' +
      '<div class="m-actions"><button class="mbtn gold" data-ok>확인</button></div>', { cls: 'fuse-modal' });
    $('[data-ok]', m).addEventListener('click', function () {
      U.closeModal();
      if (ui.tab === 'weapons') renderWeapons();
      renderSheet(); updateBadges();
    });
  }

  /* =========================================================
     SKILLS PAGE
     ========================================================= */
  U.buildSkills = function () {
    var page = $('#page-skills');
    page.addEventListener('click', function (e) {
      var t = e.target.closest('[data-sk-eq],[data-sk-up]');
      if (!t) return;
      if (t.dataset.skEq) {
        var id = t.dataset.skEq;
        if (LG.toggleSkill(id)) {
          if (LG.SFX) LG.SFX.play('equip');
          U.buildSkillBar(); renderSkills(); LG.save();
        } else {
          U.toast('장착 슬롯이 가득 찼습니다', 'warn');
        }
      } else if (t.dataset.skUp) {
        var id2 = t.dataset.skUp;
        var n = LG.upgradeSkill(id2, 1);
        if (n > 0) { if (LG.SFX) LG.SFX.play('upgrade'); renderSkills(); LG.save(); }
        else { if (LG.SFX) LG.SFX.play('err'); U.toast('골드가 부족합니다', 'warn'); }
      }
    });
  };

  function renderSkills() {
    var s = LG.state, page = $('#page-skills');
    var scroll = page.querySelector('.page-inner');
    var keep = scroll ? scroll.scrollTop : 0;
    var eqs = LG.equippedSkills();
    var slotHtml = '';
    for (var i = 0; i < 6; i++) {
      var sk = eqs[i];
      if (sk) {
        slotHtml += '<div class="pslot ' + sk.rar + '"><span class="psdisc ' + sk.disc + '">' + SKILL_SVG[sk.id] + '</span><span class="psl">' + sk.short + '</span></div>';
      } else {
        slotHtml += '<div class="pslot empty"><span class="psdisc"><b>+</b></span><span class="psl">빈 슬롯</span></div>';
      }
    }
    var cards = LG.SKILLS.map(function (sk) {
      var st = s.skills[sk.id];
      var R = LG.RARITIES[sk.rar];
      var cost = LG.skillCost(sk, st.lv);
      var can = s.gold >= cost;
      var owned = st.owned;
      return '<div class="scard ' + (owned ? '' : 'locked') + ' r-' + sk.rar + '">' +
        '<div class="sdisc ' + sk.disc + '">' + SKILL_SVG[sk.id] + '</div>' +
        '<div class="sinfo">' +
        '<div class="sline1"><span class="sname">' + sk.name + '</span><span class="rar-chip r-' + sk.rar + '">' + R.name + '</span>' + (owned ? '<span class="slv">Lv.' + st.lv + '</span>' : '') + '</div>' +
        '<div class="sdesc">' + (owned ? sk.desc(st.lv) : '미보유 — 뽑기(스킬 소환)에서 획득') + '</div>' +
        '<div class="smeta">' + (sk.id === 'awaken' ? '게이지 100% 충전 시 발동 · 쿨타임 없음' : '쿨타임 ' + sk.cd + '초') + (owned ? '' : ' · ' + R.name) + '</div>' +
        '</div>' +
        (owned ?
          '<div class="sacts">' +
          '<button class="minibtn ' + (st.eq ? 'on' : 'cyan') + '" data-sk-eq="' + sk.id + '">' + (st.eq ? '장착 중' : '장착') + '</button>' +
          '<button class="minibtn ' + (can ? 'gold' : 'dim') + '" data-sk-up="' + sk.id + '">' + ICO.gold + ' ' + LG.fmt(cost) + '</button>' +
          '</div>'
          : '<div class="sacts"><span class="lockico">' + ICO.lock + '</span></div>') +
        '</div>';
    }).join('');

    page.innerHTML =
      '<div class="page-bg"></div>' +
      '<div class="page-inner">' +
      '<div class="topbar"><div class="tb-title">스킬 <span class="en">SKILL</span></div>' +
      '<div class="tb-right"><div class="curr"><span class="cico">' + ICO.gold + '</span><span class="cval">' + LG.fmt(s.gold) + '</span></div></div></div>' +
      '<div class="slotrow"><div class="slotrow-t">전투 슬롯 <span>' + eqs.length + ' / 6 장착</span></div><div class="pslots">' + slotHtml + '</div></div>' +
      '<div class="sechead"><div class="stl"><span class="gem"></span>보유 스킬</div><div class="hint">중복 소환 시 Lv +1</div></div>' +
      '<div class="slist">' + cards + '</div>' +
      '<div class="pnote-bottom">· 자동 전투가 켜져 있으면 쿨타임이 끝나는 대로 자동 발동합니다. (전투 화면 AUTO 버튼)</div>' +
      '<div class="padtail"></div></div>';
    var sc = page.querySelector('.page-inner');
    if (sc) sc.scrollTop = keep;
  }

  /* =========================================================
     DUNGEON PAGE
     ========================================================= */
  U.buildDungeon = function () {
    var page = $('#page-dungeon');
    page.addEventListener('click', function (e) {
      var t = e.target.closest('[data-d-enter],[data-d-sweep],[data-rebirth]');
      if (!t) return;
      if (t.dataset.dEnter) askEnterDungeon(t.dataset.dEnter);
      else if (t.dataset.dSweep) askSweep(t.dataset.dSweep);
      else if (t.dataset.rebirth !== undefined) askRebirth();
    });
  };

  var DUNG_SVG = {
    gold: '<svg viewBox="0 0 48 48"><path d="M6 40l6-22 9 8 3-16 3 16 9-8 6 22z" fill="#ffe08a" stroke="#8a4d06" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="30" r="4" fill="#fff6c9"/></svg>',
    moon: '<svg viewBox="0 0 48 48"><path d="M31 5a18 18 0 1012 24A14 14 0 0131 5z" fill="#9fd8ff" stroke="#e2f8ff" stroke-width="2.5"/><path d="M12 34l5 6 5-6" fill="none" stroke="#c9efff" stroke-width="2.5" stroke-linecap="round"/></svg>',
    raid: '<svg viewBox="0 0 48 48"><path d="M24 4l7 10 11-2-3 12 7 9-11 4-5 10-6-9-8 3 1-11-9-3 8-8-1-8 9 3z" fill="#ff8a8a" stroke="#5a1010" stroke-width="2" stroke-linejoin="round"/><circle cx="19" cy="22" r="3" fill="#fff"/><circle cx="29" cy="22" r="3" fill="#fff"/></svg>'
  };

  function renderDungeon() {
    var s = LG.state, page = $('#page-dungeon');
    var scroll = page.querySelector('.page-inner');
    var keep = scroll ? scroll.scrollTop : 0;
    LG.regenTickets();
    var c = LG.calc();
    var cards = LG.DUNGEONS.map(function (d) {
      var tk = s.dungeon.tickets[d.id] || 0;
      var cleared = s.dungeon.cleared[d.id] || 0;
      var rw = LG.dungeonReward(d.id, 1);
      var rwTxt;
      if (d.id === 'gold') rwTxt = '골드 <b>' + LG.fmt(Math.round(rw.gold * c.goldMult)) + '</b>';
      else if (d.id === 'moon') rwTxt = '달빛석 <b>' + rw.moon + '</b> · 골드 ' + LG.fmt(Math.round(rw.gold * c.goldMult));
      else rwTxt = '딜량 비례 · 최대 달빛석 <b>' + rw.moon + '</b> + 달의 정수 <b>' + rw.essence + '</b>';
      return '<div class="dcard d-' + d.id + '">' +
        '<div class="dico d-' + d.id + '">' + DUNG_SVG[d.id] + '</div>' +
        '<div class="dinfo">' +
        '<div class="dline"><span class="dname">' + d.name + '</span><span class="den">' + d.en + '</span></div>' +
        '<div class="ddesc">' + d.desc + '</div>' +
        '<div class="drew">보상 ' + rwTxt + '</div>' +
        '<div class="dtick">' + ICO.ticket + ' 티켓 <b>' + tk + '</b> / ' + d.maxT + ' <span class="regen" data-regen="' + d.id + '"></span>' + (cleared > 0 ? '<span class="dclear">클리어 ' + cleared + '회</span>' : '') + '</div>' +
        '</div>' +
        '<div class="dacts">' +
        '<button class="dbtn gold" data-d-enter="' + d.id + '"' + (tk < 1 ? ' disabled' : '') + '>입장</button>' +
        '<button class="dbtn ' + (cleared > 0 ? 'cyan' : 'dim') + '" data-d-sweep="' + d.id + '"' + (cleared > 0 && tk > 0 ? '' : ' disabled') + '>소탕</button>' +
        '</div></div>';
    }).join('');

    var ok = LG.canRebirth();
    var gain = LG.rebirthGain();
    var rb = 1 + 0.06 * s.essenceTotal;
    var bon = '<div class="blesssum">' +
      '<div class="bs-l"><span class="bs-t">달의 축복</span><span class="bs-s">누적 달의 정수 <b>' + s.essenceTotal + '</b> · 영구 배율 <b>+' + LG.pct(rb - 1) + '%</b> · 환생 <b>' + s.rebirths + '회</b></span></div>' +
      '<div class="bs-r">' + ICO.essence + '<b>' + s.essence + '</b></div></div>' +
      '<div class="bless-note">경험치·스킬·보스 축복 강화는 <b>능력치 탭 → 달의 축복</b>에서 달의 정수로 진행하세요.</div>';

    page.innerHTML =
      '<div class="page-bg"></div>' +
      '<div class="page-inner">' +
      '<div class="topbar"><div class="tb-title">던전 <span class="en">DUNGEON</span></div>' +
      '<div class="tb-right"><div class="curr"><span class="cico">' + ICO.essence + '</span><span class="cval">' + s.essence + '</span></div><div class="curr"><span class="cico">' + ICO.moon + '</span><span class="cval">' + LG.fmt(s.moon) + '</span></div></div></div>' +
      '<div class="sechead"><div class="stl"><span class="gem"></span>일일 던전</div><div class="hint">티켓은 10분마다 1장 회복</div></div>' +
      cards +
      '<div class="sechead"><div class="stl"><span class="gem"></span>환생 — 달의 각성</div></div>' +
      '<div class="rcard">' +
      '<div class="rdesc">챕터·웨이브·골드와 <b>능력치 강화</b>가 초기화되는 대신 <b>달의 정수</b>를 획득합니다.<br>무기·스킬·달빛석·달의 축복은 그대로 유지됩니다.</div>' +
      '<div class="rrow"><span>현재</span><b>Lv.' + s.level + ' · ' + s.chapter + '챕터 ' + s.wave + '/' + LG.STAGES + '</b></div>' +
      '<div class="rrow"><span>환생 조건</span><b class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '충족' : 'Lv.20 이상 · 스테이지 1-10 이상') + '</b></div>' +
      '<div class="rgain"><span>획득 예정</span><b>' + ICO.essence + ' 달의 정수 +' + gain + '</b></div>' +
      '<button class="wbig ' + (ok ? 'gold' : 'dim') + '" data-rebirth' + (ok ? '' : ' disabled') + '><span class="wb-star">✦</span><span class="wb-t">환생하기</span><span class="wb-sub">영구 배율 +6% / 정수</span></button>' +
      '</div>' + bon +
      '<div class="padtail"></div></div>';
    var sc = page.querySelector('.page-inner');
    if (sc) sc.scrollTop = keep;
    tickDungeonTimers();
  }

  function tickDungeonTimers() {
    if (ui.tab !== 'dungeon') return;
    var s = LG.state, d = s.dungeon;
    var els = $$('#page-dungeon [data-regen]');
    if (!els.length) return;
    var elapsed = Date.now() - d.lastRegen;
    var remain = LG.DUNG_REGEN - (elapsed % LG.DUNG_REGEN);
    els.forEach(function (el) {
      var id = el.dataset.regen;
      var def = LG.dungeonDef(id);
      if ((d.tickets[id] || 0) >= def.maxT) setTxt(el, '· MAX');
      else setTxt(el, '· 다음 +1 ' + LG.clock(remain));
    });
  }

  function askEnterDungeon(id) {
    var def = LG.dungeonDef(id);
    var s = LG.state;
    if ((s.dungeon.tickets[id] || 0) < 1) { U.toast('티켓이 부족합니다', 'warn'); return; }
    U.confirm({
      title: def.name + ' 입장',
      body: '<div class="cf-note">' + def.desc + '<br>티켓 1장을 사용합니다. (보유 ' + s.dungeon.tickets[id] + '/' + def.maxT + ')</div>',
      ok: '입장',
      onOk: function () {
        if (LG.Battle.startDungeon(id)) {
          U.setTab('stats');
          U.toast(def.name + ' 시작!', 'gold');
        }
      }
    });
  }
  function askSweep(id) {
    var def = LG.dungeonDef(id), s = LG.state;
    if ((s.dungeon.cleared[id] || 0) < 1) return;
    if ((s.dungeon.tickets[id] || 0) < 1) { U.toast('티켓이 부족합니다', 'warn'); return; }
    U.confirm({
      title: def.name + ' 소탕',
      body: '<div class="cf-note">티켓 1장을 사용해 전투 없이 <b>즉시 보상</b>을 받습니다.<br>보상은 직접 클리어과 동일합니다.</div>',
      ok: '소탕하기',
      onOk: function () {
        s.dungeon.tickets[id]--;
        if (LG.SFX) LG.SFX.play('reward');
        LG.Battle.grantDungeon(id, 1);
        renderDungeon();
      }
    });
  }
  function askRebirth() {
    if (!LG.canRebirth()) return;
    var gain = LG.rebirthGain();
    U.confirm({
      title: '환생 — 달의 각성',
      body: '<div class="cf-note">' +
        '<b>초기화</b> — 레벨, 챕터·웨이브, 골드, 능력치 강화, 보스 진행<br>' +
        '<b>유지</b> — 무기(레벨·보유), 스킬, 달빛석, 달의 정수, 달의 축복, 던전 티켓<br><br>' +
        '획득: <b>' + ICO.essence + ' 달의 정수 +' + gain + '</b> (모든 피해·골드 영구 +' + (gain * 6) + '%)</div>',
      ok: '환생하기',
      onOk: function () {
        var g = LG.doRebirth();
        if (LG.SFX) LG.SFX.play('awaken');
        LG.Battle.start();
        LG.Battle.setPaused(false);
        LG.save();
        if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('rebirth');
        U.buildSkillBar();
        renderAll();
        U.modal('<div class="m-title gold">환생 완료!</div>' +
          '<div class="m-body"><div class="reb-orb">' + ICO.essence + '</div><div class="reb-gain">달의 정수 <b>+' + g + '</b></div>' +
          '<div class="cf-note">누적 정수 배율 <b>+' + LG.pct(0.06 * LG.state.essenceTotal) + '%</b> · 달의 축복에서 영구 강화를 진행하세요.</div></div>' +
          '<div class="m-actions"><button class="mbtn gold" data-ok>확인</button></div>', { cls: 'center' });
        $('[data-ok]').addEventListener('click', function () { U.closeModal(); });
      }
    });
  }

  /* =========================================================
     GACHA PAGE
     ========================================================= */
  U.buildGacha = function () {
    var page = $('#page-gacha');
    page.addEventListener('click', function (e) {
      var t = e.target.closest('[data-gtype],[data-pull],[data-quest]');
      if (!t) return;
      if (t.dataset.gtype) { ui.gacha = t.dataset.gtype; renderGacha(); if (LG.SFX) LG.SFX.play('tap'); return; }
      if (t.dataset.quest !== undefined) { showQuests(); return; }
      if (t.dataset.pull) {
        var n = parseInt(t.dataset.pull, 10);
        doPull(n);
      }
    });
  };

  function doPull(n) {
    var type = ui.gacha;
    var cfg = LG.SUMMON[type];
    var cost = n === 10 ? cfg.ten : cfg.one;
    var s = LG.state;
    if (s.moon < cost) {
      if (LG.SFX) LG.SFX.play('err');
      U.toast('달빛석이 부족합니다' + (n === 10 ? ' (10회 ' + cfg.ten + ')' : ''), 'warn');
      return;
    }
    var res = type === 'weapon' ? LG.pullWeapon(n) : LG.pullSkill(n);
    if (!res) return;
    if (LG.SFX) LG.SFX.play('summon');
    var maxOrder = 0;
    res.forEach(function (r) { maxOrder = Math.max(maxOrder, LG.RARITIES[r.rar].order); });
    if (maxOrder >= 4) setTimeout(function () { if (LG.SFX) LG.SFX.play('legend'); }, 520);
    renderGacha(true);
    updateBadges();
  }

  function gachaCard(r, idx) {
    var R = LG.RARITIES[r.rar];
    var delay = 60 + idx * 55;
    if (r.kind === 'weapon') {
      var w = LG.WEAPON_BY_ID[r.id];
      var o = LG.state.weapons[r.id];
      return '<div class="gc r-' + r.rar + '" style="--d:' + delay + 'ms">' +
        '<div class="cinner">' +
        '<img src="' + w.img + '" alt="" draggable="false">' +
        '<span class="chip-rar">' + R.name + '</span>' +
        '<span class="chip-lv">Lv.' + (o ? o.lv : 1) + '</span>' +
        (r.isNew ? '<span class="ribbon-new">NEW</span>' : (o && o.count > 1 ? '<span class="ribbon-cnt">×' + o.count + '</span>' : '')) +
        '<span class="cshade"></span>' +
        '<span class="cname">' + w.name + '</span>' +
        '<span class="cstars">' + starsHTML(R.stars, R.color) + '</span>' +
        '</div></div>';
    } else {
      var sk = LG.SKILL_BY_ID[r.id], st = LG.state.skills[r.id];
      return '<div class="gc gs r-' + r.rar + '" style="--d:' + delay + 'ms">' +
        '<div class="cinner">' +
        '<span class="gsdisc ' + sk.disc + '">' + SKILL_SVG[sk.id] + '</span>' +
        '<span class="chip-rar">' + R.name + '</span>' +
        '<span class="chip-lv">Lv.' + (st ? st.lv : 1) + '</span>' +
        (r.isNew ? '<span class="ribbon-new">NEW</span>' : '<span class="ribbon-cnt">Lv +1</span>') +
        '<span class="cshade"></span>' +
        '<span class="cname">' + sk.short + '</span>' +
        '<span class="cstars">' + starsHTML(R.stars, R.color) + '</span>' +
        '</div></div>';
    }
  }

  function renderGacha(reveal) {
    var s = LG.state, page = $('#page-gacha');
    var type = ui.gacha;
    var cfg = LG.SUMMON[type];
    var sm = s.summon[type];
    var results = s.gachaLast[type] || [];
    var odds = type === 'weapon' ? LG.weaponWeights(sm.lv) : LG.skillWeights(sm.lv);
    var R = LG.RARITIES;

    var seg = '<div class="gseg">' +
      '<button class="' + (type === 'weapon' ? 'on' : '') + '" data-gtype="weapon">무기 소환</button>' +
      '<button class="' + (type === 'skill' ? 'on' : '') + '" data-gtype="skill">스킬 소환</button>' +
      '</div>';

    var titleTxt = type === 'weapon' ? '무기 소환' : '스킬 소환';
    var guar = type === 'weapon' ? '30회 확정 레전드!' : '30회 확정 에픽!';
    var feat;
    if (type === 'weapon') {
      feat = '<div class="bn-feature"><div class="halo"></div><div class="ring"></div><div class="ring2"></div><img src="img/w-lstaff.webp" alt=""><div class="pick">픽업 ★5</div></div>';
    } else {
      feat = '<div class="bn-feature"><div class="halo"></div><div class="ring"></div><div class="ring2"></div><span class="gsdisc big d-meteor">' + SKILL_SVG.meteor + '</span><div class="pick">픽업 에픽</div></div>';
    }
    var pityLeft = cfg.pityMax - sm.pity;
    var banner =
      '<div class="banner">' +
      '<div class="bn-left">' +
      '<div class="bn-eyebrow"><span>✦</span> FEATURED PICK-UP <span>✦</span></div>' +
      '<div class="bn-title1">' + (type === 'weapon' ? '월광 무기' : '달의 스킬') + '</div>' +
      '<div class="bn-title2">10회 소환</div>' +
      '<div class="bn-guar"><span class="gstar">★</span><span>' + guar + '</span></div>' +
      '<div class="bn-prog"><div class="pbar"><i style="width:' + Math.round(sm.pity / cfg.pityMax * 100) + '%"></i></div><div class="pt">확정까지 <b>' + pityLeft + '</b>회 · <b>' + sm.pity + '</b>/' + cfg.pityMax + '</div></div>' +
      '</div>' + feat + '</div>';

    var chips;
    if (results.length) {
      var leg = results.filter(function (r) { return R[r.rar].order >= 4; }).length;
      var ep = results.filter(function (r) { return R[r.rar].order === 3; }).length;
      var nw = results.filter(function (r) { return r.isNew; }).length;
      chips = '<div class="chip">' + results.length + '회 소환 완료</div>' +
        (type === 'weapon' ? '<div class="chip gold">★ 레전드 ' + leg + '</div>' : '<div class="chip gold">★ 에픽 ' + ep + '</div>') +
        '<div class="chip new">NEW ' + nw + '</div>';
    } else {
      chips = '<div class="chip">아직 소환 기록이 없어요</div>';
    }

    var grid;
    if (results.length) {
      grid = '<div class="ggrid">' + results.map(gachaCard).join('') + '</div>';
    } else {
      var ph = '';
      for (var i = 0; i < (type === 'weapon' ? 10 : 10); i++) ph += '<div class="gc empty"><div class="cinner"><span class="q">?</span></div></div>';
      grid = '<div class="ggrid">' + ph + '</div>';
    }

    // highlight = best result
    var hl = '';
    if (results.length) {
      var best = results[0];
      results.forEach(function (r) {
        var o1 = R[r.rar].order, o0 = R[best.rar].order;
        if (o1 > o0 || (o1 === o0 && r.isNew && !best.isNew)) best = r;
      });
      var BR = R[best.rar];
      if (best.kind === 'weapon') {
        var bw = LG.WEAPON_BY_ID[best.id], bo = s.weapons[best.id];
        hl = '<div class="hl r-' + best.rar + '">' +
          '<div class="hicon"><img src="' + bw.img + '" alt=""><div class="hrar">' + BR.name + '</div></div>' +
          '<div class="hbody">' +
          '<div class="hrow1"><span class="hname">' + bw.name + '</span><span class="hlv">Lv.' + (bo ? bo.lv : 1) + '</span></div>' +
          '<div class="hstars">' + starsHTML(BR.stars, BR.color) + '<span class="hnote">' + (best.isNew ? 'NEW 획득!' : '보유 ×' + (bo ? bo.count : 1)) + '</span></div>' +
          '<div class="effect"><span class="eic">' + ICO.bolt + '</span><span class="ek">보유 효과:</span><span class="ev">' + bw.ptext + '</span></div>' +
          '</div>' +
          (best.isNew ? '<div class="hnew"><span>NEW</span></div>' : '') +
          '</div>';
      } else {
        var bsk = LG.SKILL_BY_ID[best.id], bst = s.skills[best.id];
        hl = '<div class="hl gs r-' + best.rar + '">' +
          '<div class="hicon gsicon"><span class="gsdisc ' + bsk.disc + '">' + SKILL_SVG[bsk.id] + '</span><div class="hrar">' + BR.name + '</div></div>' +
          '<div class="hbody">' +
          '<div class="hrow1"><span class="hname">' + bsk.name + '</span><span class="hlv">Lv.' + bst.lv + '</span></div>' +
          '<div class="hstars">' + starsHTML(BR.stars, BR.color) + '<span class="hnote">' + (best.isNew ? 'NEW 획득!' : '중복 → Lv +1') + '</span></div>' +
          '<div class="effect"><span class="eic">' + ICO.bolt + '</span><span class="ek">스킬:</span><span class="ev2">' + bsk.desc(bst.lv) + '</span></div>' +
          '</div>' +
          (best.isNew ? '<div class="hnew"><span>NEW</span></div>' : '') +
          '</div>';
      }
    }

    var canOne = s.moon >= cfg.one, canTen = s.moon >= cfg.ten;
    var qn = LG.claimableQuests().length;
    var html =
      '<div class="page-bg gacha-bg"></div>' +
      '<div class="page-inner gacha">' +
      '<div class="topbar">' +
      '<div class="tb-title">' + titleTxt + ' <span class="en serif">SUMMON</span></div>' +
      '<div class="tb-right">' +
      '<button class="qbtn" data-quest aria-label="퀘스트">' + ICO.scroll + (qn > 0 ? '<i class="qdot">' + qn + '</i>' : '') + '</button>' +
      '<div class="summonlv"><span class="slvico">' + ICO.moon + '</span><div class="slvtxt"><span class="a">소환 Lv.' + sm.lv + '</span><span class="b">EXP ' + Math.floor(sm.exp / LG.summonExpNeed(sm.lv) * 100) + '%</span></div></div>' +
      '<div class="curr"><span class="cico">' + ICO.moon + '</span><span class="cval">' + LG.fmt(s.moon) + '</span></div>' +
      '</div></div>' +
      seg + banner +
      '<div class="sechead"><div class="stl"><span class="gem"></span>소환 결과</div><div class="chips">' + chips + '</div></div>' +
      grid + hl +
      '<div class="odds">' +
      '<span class="odds-t">소환 확률</span>' +
      (type === 'weapon'
        ? '<span class="o r-legend">레전드 ' + odds.legend.toFixed(2) + '%</span>' +
          '<span class="o r-star">스타 ' + odds.star.toFixed(2) + '%</span>' +
          '<span class="o r-epic">에픽 ' + odds.epic.toFixed(1) + '%</span>' +
          '<span class="o r-unique">유니크 ' + odds.unique.toFixed(1) + '%</span>' +
          '<span class="o r-rare">레어 ' + odds.rare.toFixed(1) + '%</span>' +
          '<span class="o r-normal">노말 ' + odds.normal.toFixed(1) + '%</span>'
        : '<span class="o r-epic">에픽 ' + odds.epic.toFixed(1) + '%</span>' +
          '<span class="o r-unique">유니크 ' + odds.unique.toFixed(1) + '%</span>' +
          '<span class="o r-rare">레어 ' + odds.rare.toFixed(1) + '%</span>') +
      '</div>' +
      '<div class="gactions">' +
      '<button class="pbtn ' + (canOne ? 'soft' : 'dim') + '" data-pull="1"><span class="pb-t">1회 소환</span><span class="pb-c">' + ICO.moon + ' ' + cfg.one + '</span></button>' +
      '<button class="pbtn ' + (canTen ? 'gold' : 'dim') + '" data-pull="10"><span class="pb-t">10회 소환</span><span class="pb-c">' + ICO.moon + ' ' + cfg.ten + '</span></button>' +
      '</div>' +
      '<div class="gnote">· 10회 소환 시 ' + (type === 'weapon' ? '유니크' : '유니크') + ' 이상 1개 확정 · 소환 Lv이 오를수록 레전드 확률 UP · ' + cfg.pityMax + '회 확정 카운터는 꽤 오래 유지됩니다.</div>' +
      '<div class="padtail"></div></div>';
    page.innerHTML = html;

    if (reveal) {
      U.ui.revT.forEach(clearTimeout); U.ui.revT = [];
      var cards = $$('#page-gacha .ggrid .gc');
      cards.forEach(function (c, i) {
        c.classList.add('pre');
        U.ui.revT.push(setTimeout(function () { c.classList.add('go'); if (LG.SFX && i < 10) LG.SFX.play('flip'); }, 70 + i * 55));
      });
    }
    updateBadges();
  }

  /* =========================================================
     QUESTS MODAL
     ========================================================= */
  function showQuests() {
    renderQuestsModal();
  }
  function renderQuestsModal() {
    var s = LG.state;
    var starter = LG.QUESTS.filter(function (q) { return q.starter; }).length;
    var rows = LG.QUESTS.map(function (q) {
      var p = Math.min(q.goal, LG.questProgress(q));
      var claimed = LG.questClaimed(q);
      var can = LG.questCanClaim(q);
      var pct = Math.round(p / q.goal * 100);
      return '<div class="qrow ' + (claimed ? 'done' : can ? 'ready' : '') + '">' +
        '<div class="qinfo"><div class="qline"><span class="qtitle">' + q.title + '</span>' + (q.daily ? '<span class="qtag">일일</span>' : '<span class="qtag one">스타터</span>') + '</div>' +
        '<div class="qdesc">' + q.desc + '</div>' +
        '<div class="qprog"><div class="qbar"><i style="width:' + pct + '%"></i></div><span>' + p + ' / ' + q.goal + '</span></div></div>' +
        '<div class="qright"><span class="qrew">' + ICO.moon + ' ' + q.reward + '</span>' +
        (claimed ? '<span class="qdone">완료</span>' : '<button class="qclaim ' + (can ? 'gold' : 'dim') + '" data-claim="' + q.id + '"' + (can ? '' : ' disabled') + '>받기</button>') +
        '</div></div>';
    }).join('');
    var m = U.modal(
      '<div class="m-head"><div class="m-title">스타터 · 일일 퀘스트</div><button class="mclose" data-close>' + ICO.close + '</button></div>' +
      '<div class="m-body qlist">' + rows + '</div>' +
      '<div class="qfoot">· 일일 퀘스트는 매일 자정에 초기화됩니다. · 보상은 달빛석으로 바로 지급됩니다.</div>', { cls: 'quest-modal' });
    $('[data-close]', m).addEventListener('click', function () { U.closeModal(); });
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-claim]');
      if (!b) return;
      var id = b.dataset.claim;
      var q = LG.QUESTS.filter(function (x) { return x.id === id; })[0];
      if (LG.claimQuest(id)) {
        if (LG.SFX) LG.SFX.play('reward');
        U.toast(q.title + ' 보상 수령! 달빛석 +' + q.reward, 'gold');
        renderQuestsModal();
        if (ui.tab === 'gacha') renderGacha();
        updateBadges();
      }
    });
  }
  U.showQuests = showQuests;

  /* =========================================================
     OFFLINE / BOSS / DUNGEON MODALS
     ========================================================= */
  U.showOffline = function (r) {
    var m = U.modal(
      '<div class="m-title gold">오프라인 방치 보상</div>' +
      '<div class="m-sub">자리를 비운 ' + LG.clock(r.sec * 1000) + ' 동안 루나가 계속 싸웠어요!</div>' +
      '<div class="m-body off-grid">' +
      '<div class="off-item"><span class="off-ico gold">' + ICO.gold + '</span><span class="off-l">골드</span><b>+' + LG.fmt(r.gold) + '</b></div>' +
      '<div class="off-item"><span class="off-ico exp">' + STAT_SVG['ri-exp'] + '</span><span class="off-l">경험치</span><b>+' + LG.fmt(r.exp) + '</b></div>' +
      '<div class="off-item"><span class="off-ico moon">' + ICO.moon + '</span><span class="off-l">달빛석</span><b>+' + r.moon + '</b></div>' +
      '</div>' +
      '<div class="m-actions"><button class="mbtn gold" data-ok>받기</button></div>', { cls: 'off-modal' });
    $('[data-ok]', m).addEventListener('click', function () {
      LG.addGold(r.gold); LG.addExp(r.exp); LG.addMoon(r.moon);
      LG.save();
      if (LG.Auth && LG.Auth.saveNow) LG.Auth.saveNow('offline');
      if (LG.SFX) LG.SFX.play('reward');
      U.closeModal();
      U.toast('오프라인 보상 수령!', 'gold');
      renderAll();
    });
  };

  U.showBossWin = function (r) {
    var s = LG.state;
    var ch = LG.chapter(r.chapter);
    var c2 = LG.calc();
    var body = '<div class="m-sub">CHAPTER ' + r.chapter + ' · ' + ch.name + '</div>' +
      '<div class="m-body">' +
      '<div class="m-bigboss">' + ch.boss + ' 격파!</div>' +
      '<div class="rew-list">' +
      '<div class="rew"><span class="off-ico gold">' + ICO.gold + '</span><span>골드</span><b>+' + LG.fmt(r.gold) + '</b></div>' +
      '<div class="rew"><span class="off-ico exp">' + STAT_SVG['ri-exp'] + '</span><span>경험치</span><b>+' + LG.fmt(r.exp) + '</b></div>' +
      '<div class="rew"><span class="off-ico moon">' + ICO.moon + '</span><span>달빛석</span><b>+' + r.moon + '</b></div>' +
      '</div>' +
      (r.advanced ? '<div class="m-unlock">새로운 챕터 해금 — <b>CHAPTER ' + s.chapter + ' · ' + LG.chapter(s.chapter).name + '</b></div>'
        : (r.chapter === 4 && r.first ? '<div class="m-unlock">흑월의 성 정복! <b>모든 챕터 클리어</b> — 재도전으로 계속 성장하세요</div>' : '<div class="m-unlock">' + ch.boss + ' 재격파 보상이 지급되었습니다</div>')) +
      '</div>' +
      '<div class="m-actions"><button class="mbtn gold" data-ok>확인</button></div>';
    var m = U.modal('<div class="m-title gold">보스 격파!</div>' + body, { cls: 'boss-modal' });
    $('[data-ok]', m).addEventListener('click', function () { U.closeModal(); renderAll(); });
  };
  U.showBossFail = function (reason) {
    var m = U.modal(
      '<div class="m-title">' + (reason === 'time' ? '시간 초과!' : '기절했습니다') + '</div>' +
      '<div class="m-body center-t"><div class="cf-note">' + (reason === 'time' ? '제한 시간 60초 안에 보스를 쓰러뜨리지 못했습니다.<br>더 강해져서 다시 도전해 보세요!' : '보스에게 쓰러졌습니다.<br>장비와 능력치를 강화한 뒤 다시 도전해 보세요!') + '</div></div>' +
      '<div class="m-actions"><button class="mbtn gold" data-ok>확인</button></div>');
    $('[data-ok]', m).addEventListener('click', function () { U.closeModal(); });
  };
  U.showDungeonEnd = function (r) {
    var title = r.id === 'raid' ? (r.success ? '레이드 격파!' : '레이드 종료') : r.name + ' 클리어!';
    var body = '<div class="m-body">' +
      (r.id === 'raid' ? '<div class="m-sub">딜량 ' + Math.round(r.frac * 100) + '% 달성</div>' : '') +
      '<div class="rew-list">' +
      (r.gold > 0 ? '<div class="rew"><span class="off-ico gold">' + ICO.gold + '</span><span>골드</span><b>+' + LG.fmt(r.gold) + '</b></div>' : '') +
      (r.exp > 0 ? '<div class="rew"><span class="off-ico exp">' + STAT_SVG['ri-exp'] + '</span><span>경험치</span><b>+' + LG.fmt(r.exp) + '</b></div>' : '') +
      (r.moon > 0 ? '<div class="rew"><span class="off-ico moon">' + ICO.moon + '</span><span>달빛석</span><b>+' + r.moon + '</b></div>' : '') +
      (r.essence > 0 ? '<div class="rew"><span class="off-ico ess">' + ICO.essence + '</span><span>달의 정수</span><b>+' + r.essence + '</b></div>' : '') +
      '</div></div>' +
      '<div class="m-actions"><button class="mbtn gold" data-ok>확인</button></div>';
    var m = U.modal('<div class="m-title gold">' + title + '</div>' + body, { cls: 'dung-modal' });
    $('[data-ok]', m).addEventListener('click', function () { U.closeModal(); });
  };

  /* =========================================================
     SETTINGS MODAL
     ========================================================= */
  U.updateCloudUI = function () {
    var A = LG.Auth;
    if (!A) return;
    var st = A.status(), txt = A.statusText();
    var chip = document.getElementById('set-cloud-chip');
    if (chip) { chip.textContent = txt; chip.dataset.st = st; }
    var stEl = document.getElementById('set-cloud-status');
    if (stEl) stEl.textContent = txt;
    var tm = document.getElementById('set-cloud-time');
    if (tm) tm.textContent = A.lastSavedText();
    var tsCloud = document.getElementById('ts-cloud');
    if (tsCloud) tsCloud.textContent = txt;
  };

  U.showSettings = function () {
    var s = LG.state;
    var A = LG.Auth;
    var acc = (A && A.account) ? A.account() : null;
    var cloudHtml;
    if (acc) {
      cloudHtml =
        '<div class="acc-card">' +
          '<div class="acc-ava"><img src="img/avatar.webp" alt=""></div>' +
          '<div class="acc-info"><b class="acc-nick">' + esc(s.profile.name || acc.nickname) + '</b><span class="acc-id">@' + esc(acc.username) + ' · Lv.' + s.level + '</span></div>' +
          '<span class="cloud-chip" id="set-cloud-chip" data-st="' + esc(A.status()) + '">' + esc(A.statusText()) + '</span>' +
        '</div>' +
        '<div class="acc-row"><span class="set-l">클라우드 저장 상태</span><b class="acc-status" id="set-cloud-status">' + esc(A.statusText()) + '</b></div>' +
        '<div class="acc-row"><span class="set-l">마지막 클라우드 저장</span><span class="acc-time" id="set-cloud-time">' + esc(A.lastSavedText()) + '</span></div>' +
        '<div class="set-btns"><button class="mbtn cloud" id="set-cloud-save">지금 클라우드 저장</button><button class="mbtn ghost" id="set-logout">로그아웃</button></div>';
    } else {
      cloudHtml =
        '<div class="acc-card">' +
          '<div class="acc-ava"><img src="img/avatar.webp" alt=""></div>' +
          '<div class="acc-info"><b class="acc-nick">게스트</b><span class="acc-id">기기에만 저장 중</span></div>' +
          '<span class="cloud-chip" data-st="guest">게스트</span>' +
        '</div>' +
        '<div class="set-note">게스트로 플레이 중이에요. 타이틀에서 로그인하면 이 진행을 계정에 이어서 <b>클라우드</b>에 저장할 수 있습니다.</div>' +
        '<div class="set-btns"><button class="mbtn cloud" id="set-login-go">계정에 연결하기</button></div>';
    }
    var m = U.modal(
      '<div class="m-head"><div class="m-title">설정</div><button class="mclose" data-close>' + ICO.close + '</button></div>' +
      '<div class="m-body">' +
      cloudHtml +
      '<div class="set-row"><span class="set-l">닉네임</span><input id="set-nick" class="nick-in" type="text" maxlength="10" value="' + esc(s.profile.name) + '"></div>' +
      '<div class="set-row"><span class="set-l">효과음</span><button class="toggle ' + (s.settings.sfx ? 'on' : '') + '" id="set-sfx">' + (s.settings.sfx ? '켜짐' : '꺼짐') + '</button></div>' +
      '<div class="set-row"><span class="set-l">전투 속도 2×</span><button class="toggle ' + (s.settings.speed2 ? 'on' : '') + '" id="set-spd">' + (s.settings.speed2 ? '2×' : '1×') + '</button></div>' +
      '<div class="set-row"><span class="set-l">스킬 자동 발동</span><button class="toggle ' + (s.settings.auto ? 'on' : '') + '" id="set-auto">' + (s.settings.auto ? '켜짐' : '꺼짐') + '</button></div>' +
      '<div class="set-sec">저장 데이터</div>' +
      '<div class="set-note">' + (acc ? '진행은 클라우드에 20초마다 자동 저장되고, 보스 처치·소환·합성·환생 같은 중요한 순간에도 바로 저장됩니다.' : '게스트 진행은 이 기기에만 자동 저장됩니다.') + '</div>' +
      '<textarea id="set-export" class="export" readonly>' + esc(JSON.stringify(s)) + '</textarea>' +
      '<div class="set-btns"><button class="mbtn soft" id="set-copy">내 저장 데이터 선택</button><button class="mbtn danger" id="set-reset">데이터 초기화</button></div>' +
      '<div class="ver-line">루나 가디언 v1.3.0 · 저장 시각 ' + new Date(s.lastSavedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + '</div>' +
      '</div>', { cls: 'settings-modal', dismiss: true });
    $('[data-close]', m).addEventListener('click', function () { U.closeModal(); });
    $('#set-sfx', m).addEventListener('click', function () {
      s.settings.sfx = !s.settings.sfx;
      syncSoundUI();
      U.showSettings();
    });
    $('#set-spd', m).addEventListener('click', function () { s.settings.speed2 = !s.settings.speed2; syncSpeedUI(); U.showSettings(); });
    $('#set-auto', m).addEventListener('click', function () { s.settings.auto = !s.settings.auto; syncAutoUI(); U.showSettings(); });
    $('#set-nick', m).addEventListener('change', function (e) {
      var v = e.target.value.trim();
      if (A && A.isAuthed && A.isAuthed()) {
        A.changeNickname(v).then(function (res) {
          if (!res.ok) { U.toast(res.message || '닉네임을 바꾸지 못했어요', 'warn'); e.target.value = s.profile.name; return; }
          s.profile.name = v; LG.save(); U.toast('닉네임이 저장되었습니다', 'gold'); U.showSettings();
        });
      } else {
        var vv = v.slice(0, 10) || '루나수호자';
        s.profile.name = vv; LG.save(); U.toast('닉네임이 저장되었습니다');
      }
    });
    $('#set-copy', m).addEventListener('click', function () {
      var ta = $('#set-export', m);
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); } catch (e) { }
      U.toast('텍스트를 길게 눌러 복사하세요');
    });
    $('#set-reset', m).addEventListener('click', function () {
      U.confirm({
        title: '정말 초기화할까요?',
        body: '<div class="cf-note">레벨, 무기, 스킬, 달빛석 등 <b>모든 진행이 삭제</b>되고 되돌릴 수 없습니다.</div>',
        ok: '초기화', cancel: '취소', cls: 'danger-modal',
        onOk: function () {
          LG.resetSave();
          LG.save();
          location.reload();
        }
      });
    });
    var cloudBtn = $('#set-cloud-save', m);
    if (cloudBtn) cloudBtn.addEventListener('click', function () {
      if (A.status() === 'saving' || cloudBtn.classList.contains('busy')) return;
      cloudBtn.classList.add('busy');
      U.toast('클라우드에 저장하는 중…');
      A.saveNow('manual').then(function (ok) {
        cloudBtn.classList.remove('busy');
        if (ok) U.toast('클라우드에 저장되었습니다', 'gold');
        else U.toast(A.status() === 'nosql' ? '클라우드 저장소가 아직 준비되지 않았어요' : '저장하지 못했어요 — 네트워크를 확인해 주세요', 'warn');
        U.updateCloudUI();
      });
    });
    var logoutBtn = $('#set-logout', m);
    if (logoutBtn) logoutBtn.addEventListener('click', function () {
      U.confirm({
        title: '로그아웃할까요?',
        body: '<div class="cf-note">이 기기의 저장 데이터가 지워집니다.<br>진행은 <b>클라우드 계정</b>에 안전하게 저장되어 있어요.</div>',
        ok: '로그아웃', cancel: '취소', cls: 'danger-modal',
        onCancel: function () { U.showSettings(); },
        onOk: function () { A.signOut().then(function () { location.reload(); }); }
      });
    });
    var loginGo = $('#set-login-go', m);
    if (loginGo) loginGo.addEventListener('click', function () {
      U.closeModal();
      location.reload();
    });
  };

  /* =========================================================
     ALL / HUD buttons
     ========================================================= */
  function syncSoundUI() {
    var b = $('#btn-sfx');
    if (b) { b.innerHTML = LG.state.settings.sfx ? ICO.sound : ICO.mute; b.classList.toggle('off', !LG.state.settings.sfx); }
  }
  function syncSpeedUI() {
    var b = $('#btn-speed');
    if (b) b.classList.toggle('active', !!LG.state.settings.speed2);
  }
  function syncAutoUI() {
    var b = $('#btn-auto');
    if (b) { b.classList.toggle('active', !!LG.state.settings.auto); var d = b.querySelector('.on-dot'); if (d) d.style.opacity = LG.state.settings.auto ? 1 : 0.25; }
  }
  U.syncHudToggles = function () { syncSoundUI(); syncSpeedUI(); syncAutoUI(); };

  U.buildHud = function () {
    $('#hud-gold-ico').innerHTML = ICO.gold;
    $('#hud-moon-ico').innerHTML = ICO.moon;
    $('#sheet-gold-ico').innerHTML = ICO.gold;
    $('#btn-settings').innerHTML = ICO.gear;
    $('#btn-sfx').innerHTML = LG.state.settings.sfx ? ICO.sound : ICO.mute;
    $('#btn-sfx').addEventListener('click', function () {
      LG.state.settings.sfx = !LG.state.settings.sfx;
      syncSoundUI(); LG.save();
      if (LG.SFX) LG.SFX.play('tap');
    });
    $('#btn-speed').addEventListener('click', function () {
      LG.state.settings.speed2 = !LG.state.settings.speed2;
      syncSpeedUI(); LG.save();
      if (LG.SFX) LG.SFX.play('tap');
      U.toast(LG.state.settings.speed2 ? '전투 속도 2×' : '전투 속도 1×');
    });
    $('#btn-auto').addEventListener('click', function () {
      LG.state.settings.auto = !LG.state.settings.auto;
      syncAutoUI(); LG.save();
      if (LG.SFX) LG.SFX.play('tap');
      U.toast(LG.state.settings.auto ? '자동 전투 ON' : '자동 전투 OFF — 스킬을 직접 누르세요');
    });
    $('#btn-settings').addEventListener('click', function () { if (LG.SFX) LG.SFX.play('tap'); U.showSettings(); });
    $('#boss-btn').addEventListener('click', function () {
      var s = LG.state, B = LG.Battle;
      if (B.mode === 'dungeon') return;
      if (!s.bossReady) { U.toast('스테이지 100을 클리어하면 챕터 보스에 도전할 수 있습니다', 'warn'); return; }
      if (B.isBossMode()) { U.toast('보스 전투가 진행 중입니다'); return; }
      if (B.enterBoss()) {
        U.toast('보스 도전 시작! 제한 시간 60초', 'gold');
      }
    });
    $('#skills').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sk],[data-auto]');
      if (!b) return;
      if (b.dataset.auto !== undefined) {
        $('#btn-auto').click();
        return;
      }
      var id = b.dataset.sk;
      if (LG.Battle.castSkill(id)) {
        if (LG.SFX) LG.SFX.play('tap');
      } else {
        if (id === 'awaken' && LG.Battle.charge < 100) U.toast('월광 게이지가 아직 부족합니다', 'warn');
        else if (LG.SFX) LG.SFX.play('err');
      }
    });
    $('#dungeonbar').addEventListener('click', function (e) {
      if (e.target.closest('#dungeon-quit')) {
        U.confirm({
          title: '던전 포기',
          body: '<div class="cf-note">진행 중인 던전을 포기하면 <b>티켓과 보상을 받을 수 없습니다</b>.<br>정말 포기할까요?</div>',
          ok: '포기하기', cancel: '계속하기', cls: 'danger-modal',
          onOk: function () {
            var B = LG.Battle;
            B.mode = 'stage'; B.dungeon = null; B.dungeonWave = 0; B.boss = null; B.raidMaxHp = 0; B.raidDealt = 0;
            B.clearField(); B.waveState = 'delay'; B.waveDelay = 0.8;
            U.toast('던전에서 나왔습니다');
          }
        });
      }
    });
    syncSoundUI(); syncSpeedUI(); syncAutoUI();
  };

  U.refreshHud = function () {
    var s = LG.state, ch = LG.chapter(s.chapter);
    setTxt($('#hud-chap'), 'CHAPTER ' + s.chapter);
    setTxt($('#hud-chapname'), ch.name);
    setTxt($('#hud-wave'), s.bossReady ? 'BOSS' : (s.wave + '/' + LG.STAGES));
    $('#hud-stagebar').style.width = (s.wave / LG.STAGES * 100).toFixed(0) + '%';
    $('#stage').dataset.theme = ch.theme;
    $('#tint').dataset.theme = ch.theme;
  };
  U.refreshHud = U.refreshHud;

  U.refresh = function () {
    U.refreshHud();
    if (ui.tab === 'stats') renderSheet();
    else if (ui.tab === 'weapons') renderWeapons();
    else if (ui.tab === 'skills') renderSkills();
    else if (ui.tab === 'dungeon') renderDungeon();
    else if (ui.tab === 'gacha') renderGacha();
    updateBadges();
  };
  U.renderHudStatic = U.refreshHud;

  function renderAll() {
    U.refresh();
    U.tick();
  }
  U.renderAll = renderAll;

  /* =========================================================
     TITLE SCREEN
     ========================================================= */
  U.initTitle = function (hadSave) {
    // v1.3.0 — 로그인/회원가입 + 저장된 세션 카드는 js/auth.js(LG.Auth)가 담당합니다.
    if (LG.Auth && LG.Auth.initTitle) { LG.Auth.initTitle(hadSave); return; }
    var fx = $('#title-fx');
    if (!fx) return;
    var html = '';
    for (var i = 0; i < 16; i++) {
      var x = Math.round(Math.random() * 100), y = Math.round(Math.random() * 100);
      var d = (6 + Math.random() * 9).toFixed(1);
      var dl = (-Math.random() * 12).toFixed(1);
      var sz = (2 + Math.random() * 3.4).toFixed(1);
      html += '<i class="tp" style="left:' + x + '%;top:' + y + '%;width:' + sz + 'px;height:' + (sz * 1.6) + 'px;animation-duration:' + d + 's;animation-delay:' + dl + 's;opacity:' + (0.35 + Math.random() * 0.5).toFixed(2) + '"></i>';
    }
    fx.innerHTML = html;
  };
})();
