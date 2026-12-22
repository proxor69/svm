/* trainer-auth.js — учётная запись тренера (СВМ).
   Сайт статический (GitHub Pages): проверка идёт прямо в браузере, исходник открыт.
   Это защита от случайных посетителей, а не полноценная охрана серверного уровня. */
(function () {
  if (window.TrainerAuth && window.TrainerAuth.__ready) return;

  var SESS_KEY = 'svm_trainer_session';
  var ACCOUNTS = [
    {
      email: 'pronator69@tutamail.com',
      name: 'Прохор',
      role: 'Тренер',
      salt: 'svm69tr',
      hashes: [
        '694e5a526e525992b6e909c56b22e418a0be6d729641853653d0733c7dc8552d', // основной пароль
        'e76b19ada6ab9f9fd068e854e268326df5da5b10d78c43f45ecf35898337eda0'  // старый общий пароль тренера
      ]
    }
  ];

  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function normEmail(s) { return String(s || '').trim().toLowerCase(); }
  function normPass(s) { return String(s || '').trim().toLowerCase(); }
  function toHex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  function hashPass(pass, salt) {
    var str = salt + '|' + normPass(pass);
    if (!(window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder)) {
      return Promise.reject('Браузер не поддерживает вход. Открой сайт по https.');
    }
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(toHex);
  }

  function findAccount(email) {
    email = normEmail(email);
    for (var i = 0; i < ACCOUNTS.length; i++) if (ACCOUNTS[i].email === email) return ACCOUNTS[i];
    return null;
  }
  function pub(acc) { return { email: acc.email, name: acc.name, role: acc.role }; }

  function login(email, pass) {
    email = normEmail(email);
    if (!email) return Promise.reject('Введи email.');
    if (!pass) return Promise.reject('Введи пароль.');
    var acc = findAccount(email);
    if (!acc) return Promise.reject('Аккаунт тренера с таким email не найден.');
    return hashPass(pass, acc.salt).then(function (h) {
      if (acc.hashes.indexOf(h) < 0) throw 'Неверный email или пароль.';
      lsSet(SESS_KEY, { email: acc.email, name: acc.name, role: acc.role, ts: Date.now() });
      return pub(acc);
    });
  }

  function current() {
    var s = lsGet(SESS_KEY);
    if (!s || !s.email) return null;
    var acc = findAccount(s.email);
    return acc ? pub(acc) : null;
  }

  function logout() { try { localStorage.removeItem(SESS_KEY); } catch (e) {} }

  window.TrainerAuth = { login: login, current: current, logout: logout, __ready: true };
})();
