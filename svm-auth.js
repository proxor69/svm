/* svm-auth.js — кнопки «Войти» и «Регистрация» и сам вход на сайте СВМ.
   Аккаунты хранятся в браузере (localStorage), пароль — только в виде SHA-256-хеша с солью.
   Если позже подключить Supabase — логику внутри login/register можно заменить на sb.auth.* */
(function () {
  if (window.SVMAuth && window.SVMAuth.__ready) return;

  var USERS_KEY = 'svm_auth_users_v1';
  var SESS_KEY = 'svm_auth_session_v1';

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function normEmail(s) { return String(s || '').trim().toLowerCase(); }
  function randSalt() {
    var a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.from(a).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function hashPass(pass, salt) {
    var s = salt + '|' + pass;
    if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return Promise.resolve('fnv' + h.toString(16));
  }
  function users() { var u = lsGet(USERS_KEY, []); return Array.isArray(u) ? u : []; }
  function findUser(email) {
    email = normEmail(email);
    return users().filter(function (u) { return u && u.email === email; })[0] || null;
  }
  function current() {
    var s = lsGet(SESS_KEY, null);
    if (!s || !s.email) return null;
    var u = findUser(s.email);
    return u ? { email: u.email, nick: u.nick || '' } : null;
  }

  function register(email, pass, nick) {
    email = normEmail(email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.reject('Введи корректный email.');
    if (!pass || pass.length < 6) return Promise.reject('Пароль должен быть минимум 6 символов.');
    if (findUser(email)) return Promise.reject('Такой email уже зарегистрирован — перейди на вкладку «Вход».');
    var salt = randSalt();
    return hashPass(pass, salt).then(function (hash) {
      var all = users();
      all.push({ email: email, nick: String(nick || '').trim().slice(0, 30), salt: salt, hash: hash, created: Date.now() });
      if (!lsSet(USERS_KEY, all)) throw 'Браузер не даёт сохранить аккаунт (запрещено хранилище).';
      lsSet(SESS_KEY, { email: email, ts: Date.now() });
      emit();
      return current();
    });
  }

  function login(email, pass) {
    email = normEmail(email);
    if (!email) return Promise.reject('Введи email.');
    var u = findUser(email);
    if (!u) return Promise.reject('Аккаунт с таким email не найден. Нажми «Регистрация».');
    return hashPass(pass || '', u.salt).then(function (hash) {
      if (hash !== u.hash) throw 'Неверный email или пароль.';
      lsSet(SESS_KEY, { email: email, ts: Date.now() });
      emit();
      return current();
    });
  }

  function logout() {
    try { localStorage.removeItem(SESS_KEY); } catch (e) {}
    emit();
  }

  // Секрет аккаунта для серверного кабинета (не пароль: случайная соль + хеш пароля).
  // Используется только для доступа к своему кабинету на сервере (svm-store.js).
  function secret() {
    var s = lsGet(SESS_KEY, null);
    if (!s || !s.email) return '';
    var u = findUser(s.email);
    return u ? (u.salt + '$' + u.hash) : '';
  }

  function emit() {
    try { window.dispatchEvent(new CustomEvent('svm-auth-change')); } catch (e) {}
    render();
  }

  window.SVMAuth = { current: current, secret: secret, register: register, login: login, logout: logout, open: openModal, __ready: true };

  /* ================= интерфейс ================= */
  var css = [
    '.svm-auth-nav{display:inline-flex; align-items:center; gap:6px; margin-left:6px;}',
    '.svm-auth-btn{display:inline-flex; align-items:center; justify-content:center; padding:7px 12px; border-radius:8px;',
    '  font:700 .86rem/1.1 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; cursor:pointer; white-space:nowrap;',
    '  border:1px solid #f2c832; background:transparent; color:#f2c832; text-decoration:none;}',
    '.svm-auth-btn:hover{background:rgba(242,200,50,.14); color:#fff;}',
    '.svm-auth-btn.svm-auth-solid{background:#f2c832; color:#14161a;}',
    '.svm-auth-btn.svm-auth-solid:hover{background:#ffd94a; color:#14161a;}',
    '.svm-auth-user{display:inline-flex; align-items:center; gap:6px; padding:6px 10px; border-radius:999px;',
    '  background:rgba(242,200,50,.12); border:1px solid rgba(242,200,50,.45); color:#f2c832;',
    '  font:700 .82rem/1.1 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; max-width:190px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}',
    '.svm-auth-pill{position:fixed; right:14px; top:14px; z-index:118; display:flex; gap:6px; align-items:center;}',
    '.svm-auth-box{padding:12px 14px; border-bottom:1px solid #2a2f38; display:flex; flex-direction:column; gap:8px;}',
    '.svm-auth-box .svm-auth-row{display:flex; gap:8px;}',
    '.svm-auth-box .svm-auth-row .svm-auth-btn{flex:1 1 0; padding:9px 8px;}',
    '.svm-auth-box .svm-auth-hi{font-size:.82rem; color:#8b93a0; line-height:1.35; word-break:break-word;}',
    '.svm-auth-box .svm-auth-hi b{color:#e8eaee; display:block; font-size:.92rem;}',
    '.svm-auth-box .svm-auth-btn{font-size:.82rem;}',
    '.svm-auth-ov{position:fixed; inset:0; z-index:300; background:rgba(6,8,11,.72); backdrop-filter:blur(3px);',
    '  display:none; align-items:center; justify-content:center; padding:18px;}',
    '.svm-auth-ov.show{display:flex;}',
    '.svm-auth-card{position:relative; width:100%; max-width:380px; background:#161a21; border:1px solid #2a2f38;',
    '  border-radius:16px; padding:24px 22px 20px; box-shadow:0 24px 70px rgba(0,0,0,.6); color:#e8eaee;',
    '  font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; max-height:92vh; overflow-y:auto;}',
    '.svm-auth-x{position:absolute; right:12px; top:12px; width:32px; height:32px; border-radius:50%; border:1px solid #2a2f38;',
    '  background:transparent; color:#8b93a0; font-size:14px; cursor:pointer;}',
    '.svm-auth-x:hover{color:#fff; border-color:#f2c832;}',
    '.svm-auth-card h3{margin:0 0 4px; font-size:1.25rem; font-family:"Arial Black","Impact",system-ui,Arial,sans-serif;',
    '  text-transform:uppercase; letter-spacing:.01em; padding-right:34px;}',
    '.svm-auth-card .svm-auth-sub{margin:0 0 14px; color:#8b93a0; font-size:.85rem; line-height:1.4;}',
    '.svm-auth-tabs{display:flex; gap:6px; margin:0 0 14px; background:#12151b; border:1px solid #2a2f38; border-radius:10px; padding:4px;}',
    '.svm-auth-tabs button{flex:1 1 0; padding:9px 8px; border:none; border-radius:8px; background:transparent; color:#9aa4b5;',
    '  font:700 .85rem system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; cursor:pointer;}',
    '.svm-auth-tabs button.on{background:#f2c832; color:#14161a;}',
    '.svm-auth-card label{display:block; font-size:.78rem; color:#9aa4b5; margin:0 0 4px; letter-spacing:.03em;}',
    '.svm-auth-card input{width:100%; box-sizing:border-box; padding:11px 12px; margin:0 0 12px; border-radius:9px;',
    '  border:1px solid #2a2f38; background:#0e1116; color:#e8eaee; font:500 .95rem system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;}',
    '.svm-auth-card input:focus{outline:none; border-color:#f2c832;}',
    '.svm-auth-card .svm-auth-submit{width:100%; padding:12px; border:none; border-radius:10px; background:#f2c832; color:#14161a;',
    '  font:800 .95rem system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; cursor:pointer; text-transform:uppercase; letter-spacing:.04em;}',
    '.svm-auth-card .svm-auth-submit:hover{background:#ffd94a;}',
    '.svm-auth-card .svm-auth-submit:disabled{opacity:.6; cursor:default;}',
    '.svm-auth-msg{min-height:18px; margin:10px 0 0; font-size:.85rem; line-height:1.35; color:#9aa4b5;}',
    '.svm-auth-msg.err{color:#ff7a7a;}',
    '.svm-auth-msg.ok{color:#7fd18b;}',
    '.svm-auth-switch{margin:10px 0 0; font-size:.82rem; color:#8b93a0; text-align:center;}',
    '.svm-auth-switch button{background:none; border:none; color:#f2c832; cursor:pointer; font:700 .82rem system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; padding:0; text-decoration:underline;}',
    '.svm-auth-note{margin:12px 0 0; font-size:.72rem; color:#6f7785; line-height:1.35; text-align:center;}',
    '@media (max-width:560px){ .svm-auth-nav .svm-auth-btn{padding:6px 9px; font-size:.8rem;} .svm-auth-user{max-width:120px;} }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'svmAuthStyle';
  st.textContent = css;
  document.head.appendChild(st);

  var activeTab = 'login';

  /* ----- модальное окно ----- */
  var ov = document.createElement('div');
  ov.className = 'svm-auth-ov';
  ov.id = 'svmAuthOv';
  ov.innerHTML =
    '<div class="svm-auth-card" role="dialog" aria-modal="true" aria-labelledby="svmAuthTitle">' +
      '<button class="svm-auth-x" type="button" id="svmAuthX" aria-label="Закрыть">✕</button>' +
      '<h3 id="svmAuthTitle">Вход на сайт</h3>' +
      '<p class="svm-auth-sub">Аккаунт СВМ: чтобы сохранить имя на этом устройстве и вернуться к своим данным.</p>' +
      '<div class="svm-auth-tabs">' +
        '<button type="button" data-tab="login" id="svmAuthTabLogin">Вход</button>' +
        '<button type="button" data-tab="reg" id="svmAuthTabReg">Регистрация</button>' +
      '</div>' +
      '<form id="svmAuthForm" novalidate autocomplete="on">' +
        '<div id="svmAuthNickWrap" style="display:none">' +
          '<label for="svmAuthNick">Имя или ник</label>' +
          '<input id="svmAuthNick" type="text" maxlength="30" placeholder="Например, Прохор" autocomplete="nickname">' +
        '</div>' +
        '<label for="svmAuthEmail">Email</label>' +
        '<input id="svmAuthEmail" type="email" placeholder="you@mail.ru" autocomplete="email" inputmode="email">' +
        '<label for="svmAuthPass">Пароль</label>' +
        '<input id="svmAuthPass" type="password" placeholder="Минимум 6 символов" autocomplete="current-password">' +
        '<div id="svmAuthPass2Wrap" style="display:none">' +
          '<label for="svmAuthPass2">Повтори пароль</label>' +
          '<input id="svmAuthPass2" type="password" placeholder="Ещё раз" autocomplete="new-password">' +
        '</div>' +
        '<button class="svm-auth-submit" type="submit" id="svmAuthSubmit">Войти</button>' +
      '</form>' +
      '<p class="svm-auth-msg" id="svmAuthMsg"></p>' +
      '<p class="svm-auth-switch"><span id="svmAuthSwitchTxt"></span> <button type="button" id="svmAuthSwitch"></button></p>' +
      '<p class="svm-auth-note">Данные аккаунта хранятся только в этом браузере. Пароль не хранится — только его хеш.</p>' +
    '</div>';
  document.body.appendChild(ov);

  var elTitle = ov.querySelector('#svmAuthTitle');
  var elSub = ov.querySelector('.svm-auth-sub');
  var form = ov.querySelector('#svmAuthForm');
  var inNick = ov.querySelector('#svmAuthNick');
  var inEmail = ov.querySelector('#svmAuthEmail');
  var inPass = ov.querySelector('#svmAuthPass');
  var inPass2 = ov.querySelector('#svmAuthPass2');
  var wrapNick = ov.querySelector('#svmAuthNickWrap');
  var wrapPass2 = ov.querySelector('#svmAuthPass2Wrap');
  var btnSubmit = ov.querySelector('#svmAuthSubmit');
  var msg = ov.querySelector('#svmAuthMsg');
  var btnSwitch = ov.querySelector('#svmAuthSwitch');
  var txtSwitch = ov.querySelector('#svmAuthSwitchTxt');
  var tabLogin = ov.querySelector('#svmAuthTabLogin');
  var tabReg = ov.querySelector('#svmAuthTabReg');

  function setMsg(text, kind) {
    msg.textContent = text || '';
    msg.className = 'svm-auth-msg' + (kind ? ' ' + kind : '');
  }

  function setTab(tab) {
    activeTab = tab === 'reg' ? 'reg' : 'login';
    var reg = activeTab === 'reg';
    tabLogin.className = reg ? '' : 'on';
    tabReg.className = reg ? 'on' : '';
    elTitle.textContent = reg ? 'Регистрация' : 'Вход на сайт';
    elSub.textContent = reg
      ? 'Создай аккаунт СВМ — имя и email, пароль минимум 6 символов.'
      : 'Введи email и пароль, чтобы войти в свой аккаунт СВМ.';
    wrapNick.style.display = reg ? '' : 'none';
    wrapPass2.style.display = reg ? '' : 'none';
    btnSubmit.textContent = reg ? 'Зарегистрироваться' : 'Войти';
    inPass.setAttribute('autocomplete', reg ? 'new-password' : 'current-password');
    txtSwitch.textContent = reg ? 'Уже есть аккаунт?' : 'Нет аккаунта?';
    btnSwitch.textContent = reg ? 'Войти' : 'Зарегистрироваться';
    setMsg('');
  }

  function openModal(tab) {
    setTab(tab || 'login');
    ov.classList.add('show');
    var focusEl = activeTab === 'reg' ? inNick : inEmail;
    setTimeout(function () { try { focusEl.focus(); } catch (e) {} }, 40);
    var drawer = document.getElementById('svmSbDrawer');
    if (drawer) { drawer.classList.remove('show'); var o2 = document.getElementById('svmSbOv'); if (o2) o2.classList.remove('show'); var tab2 = document.getElementById('svmSbTab'); if (tab2) tab2.setAttribute('aria-expanded', 'false'); }
  }
  function closeModal() {
    ov.classList.remove('show');
    form.reset();
    setMsg('');
  }
  ov.querySelector('#svmAuthX').addEventListener('click', closeModal);
  ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('show')) closeModal(); });
  tabLogin.addEventListener('click', function () { setTab('login'); });
  tabReg.addEventListener('click', function () { setTab('reg'); });
  btnSwitch.addEventListener('click', function () { setTab(activeTab === 'reg' ? 'login' : 'reg'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = inEmail.value;
    var pass = inPass.value;
    var task;
    if (activeTab === 'reg') {
      if (pass !== inPass2.value) { setMsg('Пароли не совпадают.', 'err'); return; }
      task = SVMAuth.register(email, pass, inNick.value);
    } else {
      task = SVMAuth.login(email, pass);
    }
    btnSubmit.disabled = true;
    setMsg('Секунду…');
    task.then(function (user) {
      btnSubmit.disabled = false;
      closeModal();
      toast(activeTab === 'reg' ? 'Аккаунт создан. Привет, ' + (user.nick || user.email) + '!' : 'С возвращением, ' + (user.nick || user.email) + '!');
    }).catch(function (err) {
      btnSubmit.disabled = false;
      setMsg(typeof err === 'string' ? err : ((err && err.message) || 'Что-то пошло не так. Попробуй ещё раз.'), 'err');
    });
  });

  /* ----- маленькое всплывающее уведомление ----- */
  function toast(text) {
    var t = document.createElement('div');
    t.style.cssText = 'position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:320; background:#1d222b; color:#e8eaee; border:1px solid #f2c832; border-radius:12px; padding:11px 16px; font:600 .88rem system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; box-shadow:0 12px 34px rgba(0,0,0,.5); max-width:90vw; text-align:center;';
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; }, 2600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3100);
  }

  /* ----- отрисовка кнопок в шапке/сайдбаре/плашке ----- */
  var navBox = null, pillBox = null, drawerBox = null;

  function makeBtns(compact) {
    var box = document.createElement('span');
    box.className = 'svm-auth-nav';
    if (compact) box.style.marginLeft = '0';
    var user = current();
    if (user) {
      var u = document.createElement('span');
      u.className = 'svm-auth-user';
      u.title = user.email;
      u.textContent = '👤 ' + (user.nick || user.email);
      var out = document.createElement('button');
      out.type = 'button'; out.className = 'svm-auth-btn'; out.textContent = 'Выйти';
      out.addEventListener('click', logout);
      box.appendChild(u); box.appendChild(out);
    } else {
      var b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'svm-auth-btn'; b1.textContent = 'Войти';
      b1.addEventListener('click', function () { openModal('login'); });
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.className = 'svm-auth-btn svm-auth-solid'; b2.textContent = 'Регистрация';
      b2.addEventListener('click', function () { openModal('reg'); });
      box.appendChild(b1); box.appendChild(b2);
    }
    return box;
  }

  function render() {
    var user = current();
    // 1) шапка (nav), если есть
    if (navBox) {
      navBox.innerHTML = '';
      navBox.appendChild(makeBtns(false));
    }
    // 2) плашка для страниц без nav
    if (pillBox) {
      pillBox.innerHTML = '';
      pillBox.appendChild(makeBtns(true));
    }
    // 3) блок в боковом меню
    if (drawerBox) {
      drawerBox.innerHTML = '';
      if (user) {
        var hi = document.createElement('div');
        hi.className = 'svm-auth-hi';
        hi.innerHTML = '<b>' + escapeHtml(user.nick || user.email) + '</b>' + escapeHtml(user.email);
        drawerBox.appendChild(hi);
        var row1 = document.createElement('div');
        row1.className = 'svm-auth-row';
        var out = document.createElement('button');
        out.type = 'button'; out.className = 'svm-auth-btn'; out.textContent = 'Выйти';
        out.addEventListener('click', logout);
        row1.appendChild(out);
        drawerBox.appendChild(row1);
      } else {
        var cap = document.createElement('div');
        cap.className = 'svm-auth-hi';
        cap.innerHTML = '<b>Личный аккаунт</b>Войди или зарегистрируйся на сайте';
        drawerBox.appendChild(cap);
        var row = document.createElement('div');
        row.className = 'svm-auth-row';
        var l = document.createElement('button');
        l.type = 'button'; l.className = 'svm-auth-btn'; l.textContent = 'Войти';
        l.addEventListener('click', function () { openModal('login'); });
        var r = document.createElement('button');
        r.type = 'button'; r.className = 'svm-auth-btn svm-auth-solid'; r.textContent = 'Регистрация';
        r.addEventListener('click', function () { openModal('reg'); });
        row.appendChild(l); row.appendChild(r);
        drawerBox.appendChild(row);
      }
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function init() {
    // шапка
    var nav = document.querySelector('header.site nav') || document.querySelector('header.site .headbar nav');
    if (!nav) {
      var navs = document.querySelectorAll('nav');
      for (var i = 0; i < navs.length; i++) {
        if (navs[i].className && String(navs[i].className).indexOf('svm-sb') >= 0) continue;
        if (navs[i].id && navs[i].id.indexOf('svm') === 0) continue;
        nav = navs[i]; break;
      }
    }
    if (nav && !nav.closest('.svm-sb-drawer')) {
      navBox = document.createElement('span');
      navBox.id = 'svmAuthNav';
      nav.appendChild(navBox);
    } else {
      pillBox = document.createElement('div');
      pillBox.className = 'svm-auth-pill';
      pillBox.id = 'svmAuthPill';
      document.body.appendChild(pillBox);
    }
    // боковое меню
    var drawer = document.getElementById('svmSbDrawer');
    if (drawer) {
      drawerBox = document.createElement('div');
      drawerBox.className = 'svm-auth-box';
      drawerBox.id = 'svmAuthBox';
      var head = drawer.querySelector('.svm-sb-head');
      if (head && head.nextSibling) drawer.insertBefore(drawerBox, head.nextSibling);
      else drawer.appendChild(drawerBox);
    }
    render();
    window.addEventListener('storage', function (e) { if (e.key === USERS_KEY || e.key === SESS_KEY) render(); });
    window.addEventListener('focus', render);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
