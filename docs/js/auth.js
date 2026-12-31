/* =========================================================
   LUNA GUARDIAN v1.3.0 — REAL Auth + Cloud Auto-Save
   Supabase GoTrue REST (/auth/v1/*) + PostgREST (/rest/v1/*)
   Pure fetch — zero external CDN, zero bundled SDK.
   ========================================================= */
(function () {
  'use strict';
  var LG = window.LG, U = LG.U;
  var SB_URL = 'https://sonuiownexjgahkxcegt.supabase.co';
  var SB_KEY = 'sb_publishable_u9I3iEt3QeM3C6vg9t6eBQ_bX1J_ZkB';
  var DOMAIN = 'lunaguardian.app';
  var VERSION = '1.3.0';
  var AUTH_KEY = 'luna_guardian_auth_v1';
  var AUTO_KEY = 'luna_guardian_auto_login';
  var OWNER_KEY = 'luna_guardian_owner_v1';
  var SYNC_MS = 20000;
  var NET_MSG = '네트워크에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';

  var A = LG.Auth = {};
  var session = null;        // { access_token, refresh_token, expires_at, user:{id,email}, username, nickname, remember }
  var status = 'guest';      // guest | idle | saving | saved | offline | nosql | error
  var dirty = false;
  var queued = false, queuedReason = '';
  var inFlight = null;
  var tablesMissing = false;
  var lastCloudAt = 0;
  var suppress = false;      // true while adopting a cloud save (don't re-dirty)
  var refreshTimer = null;
  var syncTimer = null;
  var refreshPromise = null;
  var listeners = [];
  var hadSaveAtBoot = false;
  var tabName = 'login';

  function noop() { }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function lowerId(id) { return String(id == null ? '' : id).trim().toLowerCase(); }
  function emailOf(id) { return lowerId(id) + '@' + DOMAIN; }

  /* =========================================================
     session storage
     ========================================================= */
  function readStored() {
    var raw = null;
    try { raw = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try {
      var s = JSON.parse(raw);
      if (!s || !s.access_token || !s.refresh_token || !s.user || !s.user.id) return null;
      if (!s.username) s.username = String(s.user.email || '').split('@')[0];
      return s;
    } catch (e) { return null; }
  }
  function persist() {
    try {
      if (!session) { localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY); return; }
      var raw = JSON.stringify(session);
      if (session.remember !== false) { localStorage.setItem(AUTH_KEY, raw); sessionStorage.removeItem(AUTH_KEY); }
      else { sessionStorage.setItem(AUTH_KEY, raw); localStorage.removeItem(AUTH_KEY); }
    } catch (e) { }
  }
  function clearStored() {
    try { localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY); } catch (e) { }
  }
  A.rememberDefault = function () {
    try { return localStorage.getItem(AUTO_KEY) !== '0'; } catch (e) { return true; }
  };
  function setOwner(uid) { try { localStorage.setItem(OWNER_KEY, uid || ''); } catch (e) { } }
  function getOwner() { try { return localStorage.getItem(OWNER_KEY) || ''; } catch (e) { return ''; } }
  function hasLocalSave() {
    try { return !!localStorage.getItem(LG.SAVE_KEY); } catch (e) { return false; }
  }

  /* =========================================================
     HTTP
     ========================================================= */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'apikey': SB_KEY, 'Content-Type': 'application/json' };
    headers['Authorization'] = 'Bearer ' + (opts.token || SB_KEY);
    if (opts.headers) for (var k in opts.headers) if (Object.prototype.hasOwnProperty.call(opts.headers, k)) headers[k] = opts.headers[k];
    var init = { method: opts.method || 'GET', headers: headers };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    if (opts.keepalive) init.keepalive = true;
    return fetch(SB_URL + path, init).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt || null; }
        return { ok: res.ok, status: res.status, data: data, text: txt };
      });
    }).then(function (out) { return out; }, function (err) {
      return { ok: false, status: 0, network: true, error: String(err && err.message || err), data: null };
    });
  }
  function apiErr(r) {
    var d = r && r.data;
    if (!d) return '';
    if (typeof d === 'string') return d;
    return String(d.msg || d.error_description || d.message || d.error || '');
  }
  function isMissing(r) {
    if (!r) return false;
    if (r.status === 404) return true;
    var d = r.data;
    if (d && (d.code === 'PGRST205' || d.code === '42P01')) return true;
    if (d && typeof d.message === 'string' && /Could not find the table|does not exist/i.test(d.message)) return true;
    return false;
  }

  /* =========================================================
     token refresh
     ========================================================= */
  function scheduleRefresh() {
    if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
    if (!session) return;
    var ms = (session.expires_at || 0) - Date.now() - 90000;
    if (ms < 5000) ms = 5000;
    if (ms > 25 * 60000) ms = 25 * 60000;
    refreshTimer = setTimeout(function () {
      if (!session) return;
      refreshSession().then(function () { if (session) scheduleRefresh(); });
    }, ms);
  }
  function refreshSession() {
    if (!session || !session.refresh_token) return Promise.resolve(false);
    if (refreshPromise) return refreshPromise;
    var rt = session.refresh_token;
    refreshPromise = api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: rt } }).then(function (r) {
      refreshPromise = null;
      if (r.network) { setStatus('offline'); return false; }
      if (!r.ok || !r.data || !r.data.access_token) {
        if (r.status === 400 || r.status === 401) {
          session = null; clearStored();
          if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
          setStatus('guest');
        }
        return false;
      }
      session.access_token = r.data.access_token;
      session.refresh_token = r.data.refresh_token || session.refresh_token;
      session.expires_at = r.data.expires_at ? r.data.expires_at * 1000 : Date.now() + (r.data.expires_in || 3600) * 1000;
      if (r.data.user && r.data.user.id) session.user = { id: r.data.user.id, email: r.data.user.email || session.user.email };
      persist(); scheduleRefresh();
      if (status === 'offline') setStatus(dirty ? 'idle' : 'saved');
      return true;
    });
    return refreshPromise;
  }
  function ensureFresh() {
    if (!session) return Promise.resolve(false);
    if (session.expires_at && session.expires_at - Date.now() > 60000) return Promise.resolve(true);
    return refreshSession().then(function (ok) { return !!(ok && session); });
  }

  function authedApi(path, opts) {
    opts = opts || {};
    return ensureFresh().then(function (ok) {
      if (!ok || !session) return { ok: false, status: 401, data: null, noSession: true };
      var o = { method: opts.method || 'GET', token: session.access_token, headers: opts.headers, body: opts.body, keepalive: opts.keepalive };
      return api(path, o).then(function (r) {
        var rls = r.data && r.data.code === '42501';
        if (r.status === 401 && !r.network && !rls) {
          return refreshSession().then(function (ok2) {
            if (!ok2 || !session) return { ok: false, status: 401, data: null, noSession: true };
            o.token = session.access_token;
            return api(path, o);
          });
        }
        return r;
      });
    });
  }
  function authedPost(path, body, keepalive) {
    return authedApi(path, { method: 'POST', body: body, keepalive: !!keepalive, headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' } });
  }

  /* =========================================================
     status / events
     ========================================================= */
  function emit() {
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](status); } catch (e) { } }
    if (U && U.updateCloudUI) { try { U.updateCloudUI(); } catch (e) { } }
  }
  function setStatus(st) {
    if (status === st) { emit(); return; }
    status = st; emit();
  }
  A.status = function () { return status; };
  A.statusText = function () {
    if (!session) return '게스트 — 기기에만 저장';
    if (status === 'saving') return '저장 중…';
    if (status === 'saved') return (Date.now() - lastCloudAt < 60000) ? '방금 저장됨' : '저장됨';
    if (status === 'nosql') return '클라우드 준비 중 (기기에만 저장)';
    if (status === 'offline') return '오프라인';
    if (status === 'error') return '저장 오류 — 재시도 예정';
    return '클라우드 연결됨';
  };
  A.lastSavedText = function () {
    if (!session) return '—';
    if (!lastCloudAt) return (status === 'saving') ? '저장 중…' : '아직 없음';
    try {
      return new Date(lastCloudAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return new Date(lastCloudAt).toLocaleTimeString(); }
  };
  A.account = function () {
    if (!session) return null;
    return { uid: session.user.id, username: session.username, nickname: session.nickname, email: session.user.email, remember: session.remember !== false };
  };
  A.isAuthed = function () { return !!session; };
  A.nickname = function () { return session ? (session.nickname || session.username || '') : ''; };
  A.on = function (fn) { if (typeof fn === 'function') listeners.push(fn); };

  /* =========================================================
     cloud sync (player_saves + player_profiles)
     ========================================================= */
  A.onLocalSave = function () {
    if (!session || suppress) return;
    dirty = true;
  };

  function saveNow(reason, force) {
    if (!session) return Promise.resolve(false);
    if (tablesMissing) { setStatus('nosql'); return Promise.resolve(false); }
    if (!force && !dirty && status === 'saved') return Promise.resolve(true);
    dirty = false;
    if (inFlight) { queued = true; queuedReason = reason || ''; return inFlight; }
    setStatus('saving');
    var uid = session.user.id;
    var st;
    try { st = JSON.parse(JSON.stringify(LG.state)); } catch (e) { st = null; }
    if (st && st.rates) delete st.rates;
    var nowIso = new Date().toISOString();
    var saveRow = { user_id: uid, save_data: st, version: VERSION, updated_at: nowIso };
    var profRow = {
      id: uid,
      username: session.username,
      nickname: (LG.state.profile && LG.state.profile.name) || session.nickname || '루나수호자',
      level: LG.state.level | 0,
      chapter: LG.state.chapter | 0,
      stage: (LG.state.bossReady ? 100 : LG.state.wave) | 0,
      power: LG.power ? LG.power() : 0,
      updated_at: nowIso
    };
    var keepalive = reason === 'hide' || reason === 'pagehide';

    inFlight = authedPost('/rest/v1/player_saves', saveRow, keepalive).then(function (r) {
      if (r.noSession) { var e0 = new Error('no-session'); e0.noSession = true; throw e0; }
      if (r.network) { var e1 = new Error('net'); e1.network = true; throw e1; }
      if (isMissing(r)) { var e2 = new Error('nosql'); e2.nosql = true; throw e2; }
      if (!r.ok) { var e3 = new Error('save'); e3.res = r; throw e3; }
      return authedPost('/rest/v1/player_profiles', profRow, keepalive);
    }).then(function (r2) {
      if (r2 && r2.noSession) return;
      if (r2 && r2.network) return;           // save itself succeeded — profile will sync next round
      if (isMissing(r2)) { tablesMissing = true; return; }
      if (r2 && r2.data && r2.data.code === '23505') return; // nickname collision — keep the save
    }).then(function () {
      lastCloudAt = Date.now();
      setStatus('saved');
      return true;
    }).catch(function (e) {
      if (e && e.noSession) { setStatus('guest'); return false; }
      if (e && e.nosql) { tablesMissing = true; setStatus('nosql'); return false; }
      dirty = true;
      if (e && e.network) { setStatus('offline'); return false; }
      setStatus('error'); return false;
    }).then(function (ok) {
      inFlight = null;
      if (queued) {
        queued = false;
        if (ok) return saveNow(queuedReason || 'queued', true).then(function () { return ok; });
      }
      return ok;
    });
    return inFlight;
  }

  A.saveNow = function (reason) { return saveNow(reason || 'manual', true); };
  A.flush = function (reason) {
    if (!session || tablesMissing) return Promise.resolve(false);
    if (reason === 'manual') return saveNow('manual', true);
    if (!dirty) return Promise.resolve(true);
    return saveNow(reason || 'flush', false);
  };
  A.touch = function () { if (session && !suppress) dirty = true; };
  A.ready = function () { if (session && session.expires_at && session.expires_at - Date.now() < 120000) ensureFresh(); };

  /* =========================================================
     validation & availability
     ========================================================= */
  A.validateId = function (id) {
    id = String(id == null ? '' : id).trim();
    if (!id) return '아이디를 입력해 주세요.';
    if (!/^[A-Za-z0-9]{4,16}$/.test(id)) return '아이디는 영문·숫자 4~16자로 입력해 주세요.';
    return '';
  };
  A.validateNick = function (n) {
    n = String(n == null ? '' : n).trim();
    if (!n) return '닉네임을 입력해 주세요.';
    if (!/^[가-힣A-Za-z0-9]{2,10}$/.test(n)) return '닉네임은 한글·영문·숫자 2~10자로 입력해 주세요.';
    return '';
  };
  A.validatePw = function (pw) {
    pw = String(pw == null ? '' : pw);
    if (!pw) return '비밀번호를 입력해 주세요.';
    if (pw.length < 6) return '비밀번호는 6자 이상이어야 합니다.';
    return '';
  };

  function checkAvailability(lid, nick) {
    var q = '/rest/v1/player_profiles?or=(username.eq.' + encodeURIComponent(lid) + ',nickname.eq.' + encodeURIComponent(nick) + ')&select=username,nickname';
    return api(q).then(function (r) {
      if (r.network) return { network: true };
      if (isMissing(r)) { tablesMissing = true; return { missing: true }; }
      if (!r.ok || !Array.isArray(r.data)) return { unknown: true };
      var out = { idTaken: false, nickTaken: false };
      for (var i = 0; i < r.data.length; i++) {
        var row = r.data[i] || {};
        if (String(row.username || '').toLowerCase() === lid) out.idTaken = true;
        if (row.nickname === nick) out.nickTaken = true;
      }
      return out;
    });
  }

  /* =========================================================
     state adoption / conflict resolution
     ========================================================= */
  function cloudRank(st) {
    st = st || {};
    var bc = 0;
    try {
      var b = st.bossesCleared || {};
      for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k) && b[k]) bc++;
    } catch (e) { }
    return (st.level || 1) * 1e9 + (st.chapter || 1) * 1e7 + (st.wave || 1) * 1e5 + (st.rebirths || 0) * 1e4 + bc * 1e3 + Math.min(999, Math.floor((st.gold || 0) / 1000));
  }
  function refreshGameUI() {
    try {
      if (U && U.refresh) U.refresh();
      if (U && U.buildSkillBar) U.buildSkillBar();
      if (U && U.syncHudToggles) U.syncHudToggles();
      if (U && U.refreshHud) U.refreshHud();
    } catch (e) { }
  }
  function adoptCloud(cloudState, nick) {
    LG.state = LG.migrate(cloudState);
    if (nick) LG.state.profile.name = nick;
    LG.checkDaily(); LG.regenTickets();
    if (LG.state.wave >= LG.BOSS_STAGE) LG.state.bossReady = true;
    var prevSavedAt = LG.state.lastSavedAt;
    setOwner(session.user.id);
    suppress = true;
    try { LG.save(); } finally { suppress = false; }
    LG.state.lastSavedAt = prevSavedAt;   // keep cloud timestamp for offline rewards
    dirty = false;
    lastCloudAt = Date.now();
    refreshGameUI();
    setStatus('saved');
  }
  function adoptLocalAsAccount(nick) {
    if (nick) LG.state.profile.name = nick;
    setOwner(session.user.id);
    suppress = true;
    try { LG.save(); } finally { suppress = false; }
    refreshGameUI();
  }

  function askWhich(localState, cloudState, nick) {
    return new Promise(function (resolve) {
      var body = '<div class="cf-note">이 기기에 남아 있는 <b>게스트 진행</b>이 클라우드보다 레벨이 높습니다.<br><br>' +
        '<b>기기(게스트)</b> · Lv.' + (localState.level || 1) + ' · 챕터 ' + (localState.chapter || 1) + '-' + (localState.wave || 1) + '<br>' +
        '<b>클라우드 계정</b> · Lv.' + (cloudState.level || 1) + ' · 챕터 ' + (cloudState.chapter || 1) + '-' + (cloudState.wave || 1) + '<br><br>' +
        '선택한 진행이 이 계정에 저장됩니다.</div>';
      U.confirm({
        title: '진행 데이터 선택',
        body: body,
        ok: '기기 진행 유지', cancel: '클라우드 불러오기', cls: 'choice-modal',
        onOk: function () {
          adoptLocalAsAccount(nick);
          saveNow('keep-local', true);
          resolve({ mode: 'local', message: '기기에서 하던 진행을 계정에 저장했습니다.' });
        },
        onCancel: function () {
          adoptCloud(cloudState, nick);
          saveNow('cloud-keep', true);
          resolve({ mode: 'cloud', message: '클라우드 저장을 불러왔습니다.' });
        }
      });
    });
  }

  function createProfile(lid, nick) {
    var row = { id: session.user.id, username: lid, nickname: nick, level: 1, chapter: 1, stage: 1, power: 0, updated_at: new Date().toISOString() };
    return authedPost('/rest/v1/player_profiles', row, false).then(function (r) {
      if (r.noSession) return { ok: false, fatal: false, message: '로그인 세션이 만료되었어요.' };
      if (r.network) return { ok: false, fatal: false, message: NET_MSG };
      if (isMissing(r)) { tablesMissing = true; return { ok: true }; }
      if (r.ok) return { ok: true };
      var raw = apiErr(r);
      if (r.status === 409 || (r.data && r.data.code === '23505') || /duplicate key/i.test(raw)) {
        if (/nickname/i.test(raw)) return { ok: false, fatal: true, message: '이미 사용 중인 닉네임입니다.' };
        if (/username/i.test(raw)) return { ok: false, fatal: true, message: '이미 사용 중인 아이디입니다.' };
        return { ok: false, fatal: true, message: '이미 사용 중인 정보입니다. 다른 아이디나 닉네임으로 시도해 주세요.' };
      }
      return { ok: false, fatal: false, message: '프로필을 만들지 못했어요. 잠시 후 다시 시도해 주세요.' };
    });
  }

  function fetchProfile() {
    return authedApi('/rest/v1/player_profiles?id=eq.' + encodeURIComponent(session.user.id) + '&select=id,username,nickname,level,chapter,stage,power,updated_at');
  }
  function fetchCloud() {
    return authedApi('/rest/v1/player_saves?user_id=eq.' + encodeURIComponent(session.user.id) + '&select=save_data,version,updated_at');
  }

  /* Resolve local vs cloud progress after a session is established. */
  function resolveAfterAuth() {
    if (!session) return Promise.resolve({ mode: 'expired', message: '로그인 세션이 만료되었어요. 다시 로그인해 주세요.' });
    var uid = session.user.id;
    var hadLocal = hasLocalSave();
    var localOwner = getOwner();
    var localState = LG.state;
    return Promise.all([fetchProfile(), fetchCloud()]).then(function (rs) {
      var pr = rs[0], cr = rs[1];
      if (pr.noSession || cr.noSession || !session) {
        return { mode: 'expired', message: '로그인 세션이 만료되었어요. 다시 로그인해 주세요.' };
      }
      if (isMissing(pr) || isMissing(cr)) {
        tablesMissing = true;
        setStatus('nosql');
        return { mode: 'nosql', message: '클라우드 저장소가 아직 준비되지 않아 이 기기에만 저장됩니다.' };
      }
      if (pr.network || cr.network) {
        dirty = true;
        setStatus('offline');
        return { mode: 'offline', message: '오프라인 상태예요. 연결되면 클라우드와 동기화합니다.' };
      }
      var profile = Array.isArray(pr.data) ? pr.data[0] : null;
      var cloudRow = Array.isArray(cr.data) ? cr.data[0] : null;
      if (profile && profile.nickname) session.nickname = profile.nickname;
      var nick = session.nickname || (localState && localState.profile && localState.profile.name) || '루나수호자';
      if (!profile && pr.ok) { createProfile(session.username, nick); }  // self-heal missing profile row

      var cloudState = null;
      if (cloudRow && cloudRow.save_data) {
        if (typeof cloudRow.save_data === 'string') { try { cloudState = JSON.parse(cloudRow.save_data); } catch (e) { cloudState = null; } }
        else if (typeof cloudRow.save_data === 'object') cloudState = cloudRow.save_data;
      }
      var cloudTs = cloudRow ? (Date.parse(cloudRow.updated_at) || 0) : 0;

      if (cloudState) {
        if (!hadLocal || (localOwner && localOwner !== uid)) {
          adoptCloud(cloudState, nick);
          return { mode: 'cloud', message: '클라우드 저장을 불러왔습니다.' };
        }
        if (localOwner === uid) {
          // Same account's local cache — whichever was saved last wins
          if (((localState && localState.lastSavedAt) || 0) > cloudTs + 1500) {
            adoptLocalAsAccount(nick);
            saveNow('login-local-newer', true);
            return { mode: 'local', message: '기기에 더 최신 진행이 있어 계정에 반영합니다.' };
          }
          adoptCloud(cloudState, nick);
          return { mode: 'cloud', message: '클라우드 저장을 불러왔습니다.' };
        }
        // Guest save on this device + cloud save on the account
        if (cloudRank(localState) > cloudRank(cloudState)) {
          return askWhich(localState, cloudState, nick);
        }
        adoptCloud(cloudState, nick);
        return { mode: 'cloud', message: '클라우드 저장을 불러왔습니다.' };
      }

      // No cloud save yet
      if (hadLocal && !(localOwner && localOwner !== uid)) {
        // Guest (or same-account local) progress → migrate to this account
        adoptLocalAsAccount(nick);
        saveNow('migrate', true);
        return { mode: 'migrate', message: '기기에서 하던 진행을 계정 클라우드에 옮겼습니다.' };
      }
      // Brand-new account
      LG.state = LG.defaultState();
      LG.state.profile.name = nick;
      LG.checkDaily(); LG.regenTickets();
      setOwner(uid);
      suppress = true;
      try { LG.save(); } finally { suppress = false; }
      refreshGameUI();
      saveNow('new-account', true);
      return { mode: 'new', message: '환영합니다! 새 계정으로 모험을 시작합니다.' };
    });
  }

  /* =========================================================
     auth actions
     ========================================================= */
  function applyTokenResponse(data, username, nickname, remember) {
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at ? data.expires_at * 1000 : Date.now() + (data.expires_in || 3600) * 1000,
      user: { id: data.user.id, email: data.user.email || '' },
      username: username,
      nickname: nickname || username,
      remember: remember !== false
    };
    persist(); scheduleRefresh();
  }

  A.signIn = function (id, pw, remember) {
    id = String(id == null ? '' : id).trim(); pw = String(pw == null ? '' : pw);
    var v = A.validateId(id);
    if (v) return Promise.resolve({ ok: false, message: v });
    if (!pw) return Promise.resolve({ ok: false, message: '비밀번호를 입력해 주세요.' });
    var lid = lowerId(id);
    return api('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: emailOf(lid), password: pw } }).then(function (r) {
      if (r.network) return { ok: false, message: NET_MSG };
      if (!r.ok) {
        var code = r.data && (r.data.error_code || r.data.code);
        var raw = apiErr(r);
        if (code === 'invalid_credentials' || /invalid login credentials/i.test(raw)) return { ok: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' };
        if (code === 'email_not_confirmed' || /email.*not confirmed/i.test(raw)) return { ok: false, message: '이메일 인증이 완료되지 않아 로그인할 수 없어요.' };
        if (r.status === 429 || /rate limit/i.test(raw)) return { ok: false, message: '시도가 너무 많아요. 잠시 후 다시 시도해 주세요.' };
        return { ok: false, message: '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.' };
      }
      if (!r.data || !r.data.access_token || !r.data.user) return { ok: false, message: '로그인 응답이 올바르지 않아요. 잠시 후 다시 시도해 주세요.' };
      var meta = r.data.user.user_metadata || {};
      applyTokenResponse(r.data, lid, meta.nickname || lid, remember !== false);
      setStatus('idle');
      lastCloudAt = 0;
      return resolveAfterAuth().then(function (res) {
        return { ok: true, mode: res.mode, message: res.message };
      });
    });
  };

  A.signUp = function (id, nick, pw, remember) {
    id = String(id == null ? '' : id).trim(); nick = String(nick == null ? '' : nick).trim(); pw = String(pw == null ? '' : pw);
    var v = A.validateId(id) || A.validateNick(nick) || A.validatePw(pw);
    if (v) return Promise.resolve({ ok: false, message: v });
    var lid = lowerId(id);
    return checkAvailability(lid, nick).then(function (av) {
      if (av.network) return { ok: false, message: NET_MSG };
      if (av.idTaken) return { ok: false, message: '이미 사용 중인 아이디입니다.' };
      if (av.nickTaken) return { ok: false, message: '이미 사용 중인 닉네임입니다.' };
      return api('/auth/v1/signup', { method: 'POST', body: { email: emailOf(lid), password: pw, data: { nickname: nick, game_id: lid } } }).then(function (r) {
        if (r.network) return { ok: false, message: NET_MSG };
        if (!r.ok) {
          var code = r.data && (r.data.error_code || r.data.code);
          var raw = apiErr(r);
          if (code === 'user_already_exists' || /already.*registered/i.test(raw)) return { ok: false, message: '이미 사용 중인 아이디입니다.' };
          if (code === 'weak_password' || /password should be/i.test(raw)) return { ok: false, message: '비밀번호는 6자 이상이어야 합니다.' };
          if (r.status === 429 || /rate limit/i.test(raw)) return { ok: false, message: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' };
          if (/invalid.*email|unable to validate email/i.test(raw)) return { ok: false, message: '아이디 형식이 올바르지 않습니다.' };
          return { ok: false, message: '회원가입에 실패했어요. 잠시 후 다시 시도해 주세요.' };
        }
        if (!r.data || !r.data.access_token || !r.data.user) {
          return { ok: false, message: '이메일 확인 설정이 켜져 있어 가입을 바로 완료할 수 없어요. 잠시 후 다시 시도해 주세요.' };
        }
        applyTokenResponse(r.data, lid, nick, remember !== false);
        setStatus('idle');
        lastCloudAt = 0;
        return createProfile(lid, nick).then(function (pr) {
          if (!pr.ok) {
            if (pr.fatal) {
              var tok = session && session.access_token;
              if (tok) api('/auth/v1/logout', { method: 'POST', token: tok, body: {} });
              session = null; clearStored();
              if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
              setStatus('guest');
              return { ok: false, message: pr.message };
            }
          }
          return resolveAfterAuth().then(function (res) {
            return { ok: true, mode: res.mode, message: res.message };
          });
        });
      });
    });
  };

  A.changeNickname = function (nick) {
    nick = String(nick == null ? '' : nick).trim();
    var v = A.validateNick(nick);
    if (v) return Promise.resolve({ ok: false, message: v });
    if (!session) return Promise.resolve({ ok: true, local: true });
    var uid = session.user.id;
    return api('/rest/v1/player_profiles?nickname=eq.' + encodeURIComponent(nick) + '&select=id').then(function (r) {
      if (r.network) return { ok: false, message: NET_MSG };
      if (isMissing(r)) return { ok: false, message: '클라우드 저장소가 아직 준비되지 않았어요.' };
      if (r.ok && Array.isArray(r.data) && r.data.length && r.data[0].id !== uid) return { ok: false, message: '이미 사용 중인 닉네임입니다.' };
      return authedApi('/rest/v1/player_profiles?id=eq.' + encodeURIComponent(uid), {
        method: 'PATCH', body: { nickname: nick, updated_at: new Date().toISOString() }, headers: { 'Prefer': 'return=minimal' }
      }).then(function (r2) {
        if (r2.noSession) return { ok: false, message: '로그인 세션이 만료되었어요.' };
        if (r2.network) return { ok: false, message: NET_MSG };
        if (r2.ok) {
          session.nickname = nick; persist();
          LG.state.profile.name = nick;
          saveNow('nickname', true);
          return { ok: true };
        }
        var raw = apiErr(r2);
        if (r2.status === 409 || (r2.data && r2.data.code === '23505') || /duplicate key/i.test(raw)) return { ok: false, message: '이미 사용 중인 닉네임입니다.' };
        return { ok: false, message: '닉네임 변경에 실패했어요. 잠시 후 다시 시도해 주세요.' };
      });
    });
  };

  A.signOut = function () {
    if (!session) return Promise.resolve();
    return saveNow('logout', true).catch(noop).then(function (ok) {
      var tok = session && session.access_token;
      var p = tok ? api('/auth/v1/logout', { method: 'POST', token: tok, body: {} }) : Promise.resolve();
      return p.catch(noop).then(function () {
        if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
        var keepLocal = !ok || tablesMissing;   // never throw away unsaved progress
        session = null; clearStored();
        setOwner('');
        if (!keepLocal) { try { localStorage.removeItem(LG.SAVE_KEY); } catch (e) { } LG.state = LG.defaultState(); }
        tablesMissing = false; dirty = false; queued = false; inFlight = null; lastCloudAt = 0;
        setStatus('guest');
      });
    });
  };

  /* =========================================================
     boot
     ========================================================= */
  A.init = function () {
    hadSaveAtBoot = hasLocalSave();
    session = readStored();
    if (session) {
      status = (session.expires_at && session.expires_at < Date.now()) ? 'idle' : 'idle';
      scheduleRefresh();
    } else {
      status = 'guest';
    }
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(function () {
      if (!session) return;
      if (document.visibilityState === 'hidden') return;
      if (dirty) saveNow('auto', false);
    }, SYNC_MS);
    window.addEventListener('online', function () {
      if (session && dirty) saveNow('online', false);
    });
    document.addEventListener('visibilitychange', function () {
      if (!session) return;
      if (document.visibilityState === 'visible') A.ready();
    });
  };

  /* =========================================================
     TITLE SCREEN (login / signup tabs + saved session card)
     ========================================================= */
  function msgEl(which) { return which === 'signup' ? $('#su-msg') : $('#li-msg'); }
  function setMsg(el, text, kind) {
    if (!el) return;
    if (!text) { el.textContent = ''; el.className = 't-msg'; return; }
    el.textContent = text;
    el.className = 't-msg show ' + (kind || 'err');
  }
  function setBusy(btn, busy, txt) {
    if (!btn) return;
    var lbl = btn.querySelector('.t-cta-lbl');
    if (busy) {
      if (lbl) { btn.dataset.prev = lbl.textContent; if (txt) lbl.textContent = txt; }
      btn.classList.add('busy'); btn.disabled = true;
    } else {
      if (lbl && btn.dataset.prev) { lbl.textContent = btn.dataset.prev; delete btn.dataset.prev; }
      btn.classList.remove('busy'); btn.disabled = false;
    }
  }

  function titleParticles() {
    var fx = $('#title-fx');
    if (!fx || fx.childNodes.length) return;
    var html = '';
    for (var i = 0; i < 16; i++) {
      var x = Math.round(Math.random() * 100), y = Math.round(Math.random() * 100);
      var d = (6 + Math.random() * 9).toFixed(1);
      var dl = (-Math.random() * 12).toFixed(1);
      var sz = (2 + Math.random() * 3.4).toFixed(1);
      html += '<i class="tp" style="left:' + x + '%;top:' + y + '%;width:' + sz + 'px;height:' + (sz * 1.6) + 'px;animation-duration:' + d + 's;animation-delay:' + dl + 's;opacity:' + (0.35 + Math.random() * 0.5).toFixed(2) + '"></i>';
    }
    fx.innerHTML = html;
  }

  function renderSessionCard() {
    var s = LG.state, acc = A.account();
    var nickEl = $('#ts-nick'), metaEl = $('#ts-meta'), idEl = $('#ts-idname'), lvEl = $('#ts-lv');
    if (nickEl) nickEl.textContent = (s.profile && s.profile.name) || (acc && acc.nickname) || '루나수호자';
    if (metaEl) metaEl.textContent = 'Lv.' + s.level + ' · 챕터 ' + s.chapter + '-' + (s.bossReady ? 'BOSS' : s.wave);
    if (idEl) idEl.textContent = '@' + ((acc && acc.username) || 'luna');
    if (lvEl) lvEl.textContent = 'Lv.' + s.level;
    emit();
  }
  function showView(view) {
    var auth = $('#t-auth'), sess = $('#t-session');
    if (auth) auth.classList.toggle('hide', view !== 'auth');
    if (sess) sess.classList.toggle('hide', view !== 'session');
  }
  function switchTab(name) {
    tabName = name === 'signup' ? 'signup' : 'login';
    $$('.t-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.ttab === tabName); });
    var pl = $('#t-pane-login'), ps = $('#t-pane-signup');
    if (pl) pl.classList.toggle('hide', tabName !== 'login');
    if (ps) ps.classList.toggle('hide', tabName !== 'signup');
    setMsg($('#li-msg'), ''); setMsg($('#su-msg'), '');
    if (LG.SFX) LG.SFX.play('tap');
  }

  function finishAuth(res, view) {
    // 로그인/가입 성공 → 세션 카드 표시 후 게임으로 진입
    if (view) { showView('session'); renderSessionCard(); }
    if (res && res.message && U && U.toast) U.toast(res.message, 'gold');
    setTimeout(function () { if (LG.enterGame) LG.enterGame(); }, 430);
  }

  function submitLogin() {
    var btn = $('#li-btn');
    var mid = $('#li-id'), mpw = $('#li-pw'), el = $('#li-msg');
    if (btn && btn.classList.contains('busy')) return;
    var id = (mid && mid.value || '').trim();
    var pw = (mpw && mpw.value) || '';
    setMsg(el, '');
    var v = A.validateId(id);
    if (v) { setMsg(el, v, 'err'); if (mid) mid.focus(); return; }
    if (!pw) { setMsg(el, '비밀번호를 입력해 주세요.', 'err'); if (mpw) mpw.focus(); return; }
    var remember = true;
    var cb = $('#li-auto');
    if (cb) remember = !!cb.checked;
    try { localStorage.setItem(AUTO_KEY, remember ? '1' : '0'); } catch (e) { }
    setBusy(btn, true, '로그인 중…');
    if (LG.SFX) LG.SFX.play('tap');
    A.signIn(id, pw, remember).then(function (res) {
      setBusy(btn, false);
      if (!res.ok) { setMsg(el, res.message || NET_MSG, 'err'); if (LG.SFX) LG.SFX.play('err'); return; }
      setMsg(el, '');
      if (mpw) mpw.value = '';
      finishAuth(res, true);
    }, function () { setBusy(btn, false); setMsg(el, NET_MSG, 'err'); });
  }

  function submitSignup() {
    var btn = $('#su-btn');
    var mid = $('#su-id'), mnick = $('#su-nick'), mpw = $('#su-pw'), mpw2 = $('#su-pw2'), el = $('#su-msg');
    if (btn && btn.classList.contains('busy')) return;
    var id = (mid && mid.value || '').trim();
    var nick = (mnick && mnick.value || '').trim();
    var pw = (mpw && mpw.value) || '', pw2 = (mpw2 && mpw2.value) || '';
    setMsg(el, '');
    var v = A.validateId(id);
    if (v) { setMsg(el, v, 'err'); if (mid) mid.focus(); return; }
    v = A.validateNick(nick);
    if (v) { setMsg(el, v, 'err'); if (mnick) mnick.focus(); return; }
    v = A.validatePw(pw);
    if (v) { setMsg(el, v, 'err'); if (mpw) mpw.focus(); return; }
    if (pw !== pw2) { setMsg(el, '비밀번호가 일치하지 않습니다.', 'err'); if (mpw2) mpw2.focus(); return; }
    var remember = A.rememberDefault();
    setBusy(btn, true, '가입 중…');
    if (LG.SFX) LG.SFX.play('tap');
    A.signUp(id, nick, pw, remember).then(function (res) {
      setBusy(btn, false);
      if (!res.ok) { setMsg(el, res.message || NET_MSG, 'err'); if (LG.SFX) LG.SFX.play('err'); return; }
      setMsg(el, '');
      if (mpw) mpw.value = ''; if (mpw2) mpw2.value = '';
      finishAuth(res, true);
    }, function () { setBusy(btn, false); setMsg(el, NET_MSG, 'err'); });
  }

  A.initTitle = function (hadSave) {
    hadSaveAtBoot = !!hadSave;
    titleParticles();

    $$('.t-tab').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.dataset.ttab); });
    });
    var cb = $('#li-auto');
    if (cb) cb.checked = A.rememberDefault();

    var liBtn = $('#li-btn'); if (liBtn) liBtn.addEventListener('click', submitLogin);
    var suBtn = $('#su-btn'); if (suBtn) suBtn.addEventListener('click', submitSignup);
    var guestBtn = $('#t-guest');
    if (guestBtn) guestBtn.addEventListener('click', function () {
      if (LG.SFX) LG.SFX.play('tap');
      if (!LG.state.profile) LG.state.profile = { name: '루나수호자' };
      if (!LG.state.profile.name) LG.state.profile.name = '루나수호자';
      if (LG.enterGame) LG.enterGame();
    });

    // Enter navigation between fields
    var liId = $('#li-id'), liPw = $('#li-pw');
    if (liId) liId.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (liPw) liPw.focus(); } });
    if (liPw) liPw.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitLogin(); } });
    var suId = $('#su-id'), suNick = $('#su-nick'), suPw = $('#su-pw'), suPw2 = $('#su-pw2');
    var chain = [[suId, suNick], [suNick, suPw], [suPw, suPw2]];
    chain.forEach(function (pr) {
      if (pr[0]) pr[0].addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (pr[1]) pr[1].focus(); } });
    });
    if (suPw2) suPw2.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitSignup(); } });

    var startBtn = $('#ts-start');
    if (startBtn) startBtn.addEventListener('click', function () { if (LG.SFX) LG.SFX.play('tap'); if (LG.enterGame) LG.enterGame(); });
    var outBtn = $('#ts-logout');
    if (outBtn) outBtn.addEventListener('click', function () {
      U.confirm({
        title: '로그아웃할까요?',
        body: '<div class="cf-note">이 기기의 저장 데이터가 지워집니다.<br>진행은 <b>클라우드 계정</b>에 안전하게 저장되어 있어요.</div>',
        ok: '로그아웃', cancel: '취소', cls: 'danger-modal',
        onOk: function () { A.signOut().then(function () { location.reload(); }); }
      });
    });

    if (session) {
      // saved session → show profile card right away, then sync with cloud
      showView('session');
      renderSessionCard();
      A.restore().then(function (res) {
        if (!session || !res || res.mode === 'expired') {
          showView('auth'); switchTab('login');
          if (res && res.message) setMsg($('#li-msg'), res.message, 'err');
          return;
        }
        renderSessionCard();
      });
    } else {
      showView('auth');
      switchTab('login');
      setMsg($('#li-msg'), '');
      if (LG.SFX) { /* idle */ }
    }
  };

  /* Boot-time restore for a stored session (used by title). */
  A.restore = function () {
    if (!session) return Promise.resolve({ mode: 'none' });
    return resolveAfterAuth().then(function (res) {
      if (res && res.mode === 'expired') {
        if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
        setStatus('guest');
      }
      return res;
    });
  };
})();
