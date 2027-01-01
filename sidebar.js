(function () {
  if (document.getElementById('svmSbTab')) return;
  var css = [
    '.svm-sb-tab{position:fixed; left:0; top:50%; transform:translateY(-50%); z-index:120;',
    'display:flex; flex-direction:column; align-items:center; gap:8px; padding:12px 8px;',
    'background:rgba(22,26,33,.95); border:1px solid #f2c832; border-left:none; border-radius:0 10px 10px 0;',
    'color:#f2c832; cursor:pointer; font:800 11px/1 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;',
    'letter-spacing:.18em; text-transform:uppercase; box-shadow:4px 0 18px rgba(0,0,0,.45);}',
    '.svm-sb-tab:hover{background:#1d222b; color:#fff;}',
    '.svm-sb-tab:focus-visible{outline:2px solid #f2c832; outline-offset:2px;}',
    '.svm-sb-burger{display:flex; flex-direction:column; gap:3px; width:16px;}',
    '.svm-sb-burger i{display:block; height:2px; width:16px; background:#f2c832; border-radius:2px;}',
    '.svm-sb-tab:hover .svm-sb-burger i{background:#fff;}',
    '.svm-sb-tabtxt{writing-mode:vertical-rl; text-orientation:mixed;}',
    '.svm-sb-overlay{position:fixed; inset:0; z-index:125; background:rgba(6,8,11,.62); backdrop-filter:blur(2px);',
    'opacity:0; pointer-events:none; transition:opacity .22s ease;}',
    '.svm-sb-overlay.show{opacity:1; pointer-events:auto;}',
    '.svm-sb-drawer{position:fixed; top:0; left:0; bottom:0; z-index:130; width:290px; max-width:84vw;',
    'background:#12151b; border-right:1px solid #2a2f38; box-shadow:12px 0 40px rgba(0,0,0,.55);',
    'display:flex; flex-direction:column; transform:translateX(-102%); transition:transform .24s ease;',
    'font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; color:#e8eaee;}',
    '.svm-sb-drawer.show{transform:translateX(0);}',
    '.svm-sb-head{display:flex; align-items:center; gap:10px; padding:14px 14px; border-bottom:1px solid #2a2f38;}',
    '.svm-sb-head img{width:40px; height:40px; object-fit:contain; border-radius:8px;}',
    '.svm-sb-head b{display:block; font-size:1rem; letter-spacing:.02em;}',
    '.svm-sb-head span{display:block; font-size:.68rem; color:#8b93a0; letter-spacing:.14em; text-transform:uppercase;}',
    '.svm-sb-close{margin-left:auto; width:32px; height:32px; border-radius:50%; border:1px solid #f2c832;',
    'background:transparent; color:#f2c832; font-size:14px; cursor:pointer;}',
    '.svm-sb-close:hover{background:#f2c832; color:#111;}',
    '.svm-sb-list{display:block; flex:1 1 auto; overflow-y:auto; padding:8px 8px 14px; margin:0;}',
    '.svm-sb-grp{margin:10px 8px 4px; font-size:.66rem; font-weight:800; letter-spacing:.18em; text-transform:uppercase; color:#f2c832; opacity:.85;}',
    '.svm-sb-list a{display:flex; align-items:center; gap:10px; padding:9px 10px; border-radius:8px; color:#e8eaee;',
    'text-decoration:none; font-size:.93rem; font-weight:600;}',
    '.svm-sb-list a:hover{background:#1d222b; color:#fff;}',
    '.svm-sb-list a.now{background:rgba(242,200,50,.14); color:#f2c832; box-shadow:inset 3px 0 0 #f2c832;}',
    '.svm-sb-dot{width:6px; height:6px; border-radius:50%; background:#2a2f38; flex:0 0 auto;}',
    '.svm-sb-list a.now .svm-sb-dot{background:#f2c832;}',
    '.svm-sb-foot{padding:10px 16px 14px; border-top:1px solid #2a2f38; font-size:.72rem; color:#8b93a0; letter-spacing:.08em; text-transform:uppercase;}',
    '@media (max-width:560px){.svm-sb-tab{padding:10px 6px; font-size:10px;} .svm-sb-drawer{width:270px;}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'svmSbStyle';
  st.textContent = css;
  document.head.appendChild(st);

  var groups = [
    { title: 'Главное', items: [
      ['Главная', 'index.html'],
      ['О движении', 'index.html#manifesto'],
      ['Силачи всего мира', 'silachi.html'],
      ['Статьи', 'index.html#articles'],
      ['Тест', 'test-sport.html']
    ]},
    { title: 'Сила и тренировки', items: [
      ['Бодибилдинг', 'bodybuilding.html'],
      ['Сила хвата', 'grip.html'],
      ['Нормативы', 'normativy.html'],
      ['Силовой путь', 'silovoy-put.html'],
      ['Рейтинг силы', 'sy11.html'],
      ['Питание', 'food.html'],
      ['Герои силы', 'geroi.html'],
      ['Зал Легенд', 'legends.html'],
      ['Хоккей', 'hockey.html'],
      ['Турник и брусья', 'gimnastika.html'],
      ['Атлас упражнений', 'uprazhneniya.html'],
      ['Отрывы мышц и травмы', 'travmy.html'],
      ['Хитрости золотой эры', 'hitr.html'],
      ['Видео', 'aliom.html'],
      ['Результаты', 'results.html'],
      ['Проверка разряда по ЕВСК', 'evsk-check.html']
    ]},
    { title: 'Сообщество', items: [
      ['Мессенджер «Филин»', 'messenger.html'],
      ['Сообщество', 'community.html'],
      ['Кабинет', 'room.html'],
      ['Тренер', 'admin.html'],
      ['Написать мне', 'narisat.html'],
      ['Об авторе', 'about.html']
    ]}
  ];

  function pageName() {
    var p = (location.pathname || '').split('/').pop();
    return p || 'index.html';
  }

  var tab = document.createElement('button');
  tab.className = 'svm-sb-tab';
  tab.id = 'svmSbTab';
  tab.type = 'button';
  tab.setAttribute('aria-controls', 'svmSbDrawer');
  tab.setAttribute('aria-expanded', 'false');
  tab.setAttribute('aria-label', 'Открыть список страниц сайта');
  tab.title = 'Список страниц';
  tab.innerHTML = '<span class="svm-sb-burger"><i></i><i></i><i></i></span><span class="svm-sb-tabtxt">Разделы</span>';

  var ov = document.createElement('div');
  ov.className = 'svm-sb-overlay';
  ov.id = 'svmSbOv';

  var drawer = document.createElement('aside');
  drawer.className = 'svm-sb-drawer';
  drawer.id = 'svmSbDrawer';
  drawer.setAttribute('aria-label', 'Список страниц сайта');
  drawer.setAttribute('aria-hidden', 'true');

  var head = document.createElement('div');
  head.className = 'svm-sb-head';
  head.innerHTML = '<img src="logo-svm.jpg" alt="СВМ"><div><b>СВМ</b><span>Все страницы</span></div>' +
    '<button class="svm-sb-close" id="svmSbClose" type="button" aria-label="Закрыть">✕</button>';
  drawer.appendChild(head);

  var list = document.createElement('nav');
  list.className = 'svm-sb-list';
  list.setAttribute('aria-label', 'Разделы сайта');
  var cur = pageName();
  groups.forEach(function (g) {
    var t = document.createElement('div');
    t.className = 'svm-sb-grp';
    t.textContent = g.title;
    list.appendChild(t);
    g.items.forEach(function (it) {
      var a = document.createElement('a');
      a.href = it[1];
      var file = it[1].split('#')[0];
      if (it[1].indexOf('#') < 0 && (file === cur || (cur === '' && file === 'index.html'))) a.className = 'now';
      a.innerHTML = '<span class="svm-sb-dot"></span><span>' + it[0] + '</span>';
      list.appendChild(a);
    });
  });
  drawer.appendChild(list);

  var foot = document.createElement('div');
  foot.className = 'svm-sb-foot';
  foot.textContent = 'Сила — это дисциплина';
  drawer.appendChild(foot);

  document.body.appendChild(tab);
  document.body.appendChild(ov);
  document.body.appendChild(drawer);

  var closeBtn = head.querySelector('#svmSbClose');
  function open() {
    drawer.classList.add('show');
    ov.classList.add('show');
    drawer.setAttribute('aria-hidden', 'false');
    tab.setAttribute('aria-expanded', 'true');
  }
  function close() {
    drawer.classList.remove('show');
    ov.classList.remove('show');
    drawer.setAttribute('aria-hidden', 'true');
    tab.setAttribute('aria-expanded', 'false');
  }
  tab.addEventListener('click', function () {
    if (drawer.classList.contains('show')) close(); else open();
  });
  ov.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('show')) close();
  });
})();
