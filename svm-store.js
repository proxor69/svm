/* svm-store.js — клиент хранилища СВМ (Netlify Function store).
   Вопросы с сайта и кабинеты клиентов хранятся на сервере (Netlify Blobs), чтобы владелец
   видел их в админке с любого устройства. Публичные операции — без входа; админские — по токену. */
(function () {
  if (window.SVMStore && window.SVMStore.__ready) return;

  var ENDPOINT = 'https://svm-katya-proxy.netlify.app/.netlify/functions/store';
  try {
    var cfg = JSON.parse(localStorage.getItem('svmStoreConfig') || 'null');
    if (cfg && cfg.endpoint) ENDPOINT = cfg.endpoint;
  } catch (e) {}

  function call(action, data, token) {
    var url = ENDPOINT + '?action=' + encodeURIComponent(action);
    var headers = { 'Content-Type': 'application/json' };
    if (token) headers['X-SVM-Token'] = token;
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(data || {}) })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null;
          try { j = JSON.parse(t); } catch (e) {}
          if (!r.ok) {
            var err = new Error((j && j.error) || ('http ' + r.status));
            err.status = r.status;
            err.body = j;
            err.code = j && j.code;
            throw err;
          }
          return j || {};
        });
      });
  }

  function get(action, token) {
    var url = ENDPOINT + '?action=' + encodeURIComponent(action);
    var headers = {};
    if (token) headers['X-SVM-Token'] = token;
    return fetch(url, { method: 'GET', headers: headers, cache: 'no-store' }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) {
          var err = new Error((j && j.error) || ('http ' + r.status));
          err.status = r.status;
          throw err;
        }
        return j;
      });
    });
  }

  function accountSecret() {
    try { return (window.SVMAuth && SVMAuth.secret && SVMAuth.secret()) || ''; } catch (e) { return ''; }
  }

  window.SVMStore = {
    __ready: true,
    endpoint: ENDPOINT,
    /* Публично: отправить сообщение со страницы «Написать мне» */
    sendQuestion: function (rec) {
      return call('inbox_add', {
        id: rec.id, kind: rec.kind, name: rec.name, contact: rec.contact,
        text: rec.text, plan: rec.plan || null, date: rec.date
      });
    },
    /* Кабинет клиента: прочитать с сервера (email + secret аккаунта) */
    getRoom: function (email, key) {
      return call('room_get', { email: email, key: key || accountSecret() });
    },
    /* Кабинет клиента: сохранить на сервер */
    saveRoom: function (room, key, invite) {
      return call('room_save', { email: room.email, key: key || accountSecret(), room: room, invite: invite || '' });
    },
    /* Вход в админку: email + пароль -> токен */
    login: function (email, pass) { return call('login', { email: email, pass: pass }); },
    /* Админ (по токену) */
    adminAll: function (token) { return get('all', token); },
    adminInbox: function (token) { return get('inbox', token); },
    adminInboxAns: function (token, id, ans) { return call('inbox_update', { id: id, ans: ans }, token); },
    adminInboxDel: function (token, id) { return call('inbox_del', { id: id }, token); },
    adminRoom: function (token, email, patch) { return call('room_admin', { email: email, patch: patch }, token); },
    adminRoomInvite: function (token, email) { return call('room_invite', { email: email }, token); },
    adminRoomDel: function (token, email) { return call('room_del', { email: email }, token); }
  };
})();
