(function () {
  if (document.getElementById('svmShare')) return;

  var css = [
    '.svm-share{display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:14px 0 6px;',
    '  font:600 .84rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; color:#8b93a0;}',
    '.svm-share-label{letter-spacing:.04em; margin-right:2px;}',
    '.svm-share-btn{display:inline-flex; align-items:center; gap:6px; padding:6px 10px; border-radius:8px;',
    '  border:1px solid #2a2f38; background:#161a21; color:#e8eaee; text-decoration:none; cursor:pointer; white-space:nowrap;',
    '  font:700 .79rem/1.1 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; transition:border-color .15s, color .15s, background .15s;}',
    '.svm-share-btn:hover{border-color:#f2c832; color:#fff; background:#1d222b;}',
    '.svm-share-btn:focus-visible{outline:2px solid #f2c832; outline-offset:2px;}',
    '.svm-share-copy{border-color:#f2c832; color:#f2c832;}',
    '.svm-share-copy:hover{background:rgba(242,200,50,.14); color:#fff;}',
    '.svm-share-copy.ok{border-color:#69c779; color:#8fe39b;}',
    '@media (max-width:560px){.svm-share{gap:6px; margin:12px 0 4px;} .svm-share-btn{padding:6px 9px; font-size:.78rem;}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'svmShareStyle';
  st.textContent = css;
  document.head.appendChild(st);

  var canonical = document.querySelector('link[rel="canonical"]');
  var url = canonical && canonical.href ? canonical.href : location.href;
  var title = document.title || 'СВМ — сила — это дисциплина';

  var bar = document.createElement('div');
  bar.className = 'svm-share';
  bar.id = 'svmShare';
  bar.setAttribute('aria-label', 'Поделиться страницей');

  var lab = document.createElement('span');
  lab.className = 'svm-share-label';
  lab.textContent = 'Поделиться:';
  bar.appendChild(lab);

  function addLink(href, text) {
    var a = document.createElement('a');
    a.className = 'svm-share-btn';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = text;
    bar.appendChild(a);
  }

  var u = encodeURIComponent(url);
  var t = encodeURIComponent(title);
  addLink('https://vk.com/share.php?url=' + u + '&title=' + t, 'ВКонтакте');
  addLink('https://t.me/share/url?url=' + u + '&text=' + t, 'Telegram');

  var copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'svm-share-btn svm-share-copy';
  copyBtn.textContent = 'Скопировать ссылку';
  bar.appendChild(copyBtn);

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand('copy')) resolve(); else reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  var resetTimer = 0;
  copyBtn.addEventListener('click', function () {
    clearTimeout(resetTimer);
    copy(url).then(function () {
      copyBtn.textContent = 'Ссылка скопирована ✓';
      copyBtn.classList.add('ok');
    }).catch(function () {
      copyBtn.textContent = 'Не удалось скопировать';
    }).then(function () {
      resetTimer = setTimeout(function () {
        copyBtn.textContent = 'Скопировать ссылку';
        copyBtn.classList.remove('ok');
      }, 2200);
    });
  });

  var actions = document.querySelector('.hero-actions');
  if (actions && actions.parentNode) {
    bar.style.marginTop = '18px';
    actions.parentNode.insertBefore(bar, actions.nextSibling);
  } else {
    var h1 = document.querySelector('main h1, .wrap h1, h1');
    if (h1 && h1.parentNode) {
      h1.parentNode.insertBefore(bar, h1.nextSibling);
      try {
        if (getComputedStyle(h1).textAlign === 'center') bar.style.justifyContent = 'center';
      } catch (e) {}
    } else {
      var host = document.querySelector('main') || document.querySelector('.wrap') || document.body;
      host.insertBefore(bar, host.firstChild);
    }
  }
})();
