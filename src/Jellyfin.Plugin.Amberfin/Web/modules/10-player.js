/* Amberfin module: player (OSD skin, skip button, Up Next card, pause screen) */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) { return; }

  A.addStrings({
    en: { plWatching: 'You are watching', plUpNext: 'Up next', plPlayNow: 'Play now', plEp: 'S{0}:E{1}' },
    fr: { plWatching: 'Vous regardez', plUpNext: 'A suivre', plPlayNow: 'Lire maintenant', plEp: 'S{0}:E{1}' },
    de: { plWatching: 'Sie sehen gerade', plUpNext: 'Als N\u00e4chstes', plPlayNow: 'Jetzt abspielen', plEp: 'S{0}:F{1}' },
    es: { plWatching: 'Est\u00e1s viendo', plUpNext: 'A continuaci\u00f3n', plPlayNow: 'Reproducir ahora', plEp: 'T{0}:E{1}' }
  });

  var root = document.documentElement;
  var state = {
    video: null,
    itemId: null,
    item: null,
    nextFor: null,
    next: null,
    timer: null,
    pause: null,
    countMax: 0
  };

  function on(v) {
    return v !== false;
  }

  function cfg() {
    return A.cfg || {};
  }

  function inPlayer() {
    return A.route() === '/video';
  }

  function idFromVideo(v) {
    var m = v && /\/(?:Videos|Audio)\/([0-9a-f]{32})\//i.exec(v.currentSrc || v.src || '');
    return m ? m[1] : null;
  }

  function epLabel(item) {
    if (!item || item.Type !== 'Episode') { return ''; }
    var s = item.ParentIndexNumber;
    var e = item.IndexNumber;
    if (s == null || e == null) { return item.Name || ''; }
    return A.t('plEp', s).replace('{1}', e) + ' \u00b7 ' + (item.Name || '');
  }

  function titleOf(item) {
    return item ? (item.SeriesName || item.Name || '') : '';
  }

  /* ---------------- current item ---------------- */

  function loadItem(id) {
    if (!id || id === state.itemId) { return; }
    state.itemId = id;
    state.item = null;
    try {
      A.getItem(id).then(function (item) {
        if (state.itemId !== id) { return; }
        state.item = item;
        fillOsdInfo();
        loadNext(item);
      }, function () {});
    } catch (e) { /* ignore */ }
  }

  function loadNext(item) {
    var api = A.api();
    if (!api || !item || item.Type !== 'Episode' || !item.SeriesId || state.nextFor === item.Id) { return; }
    state.nextFor = item.Id;
    state.next = null;
    try {
      api.getEpisodes(item.SeriesId, {
        userId: api.getCurrentUserId(),
        StartItemId: item.Id,
        Limit: 2,
        Fields: 'Overview'
      }).then(function (r) {
        var list = (r && r.Items) || [];
        if (state.nextFor === item.Id && list.length > 1) {
          state.next = list[1];
          decorateUpNext(true);
        }
      }, function () {});
    } catch (e) { /* ignore */ }
  }

  /* ---------------- OSD skin ---------------- */

  function fillOsdInfo() {
    var page = document.getElementById('videoOsdPage');
    if (!page) { return; }
    var box = page.querySelector('.amb-osd-info');
    if (!box) {
      box = A.el('div', 'amb-osd-info');
      box.appendChild(A.el('div', 'amb-osd-title'));
      box.appendChild(A.el('div', 'amb-osd-sub'));
      var bottom = page.querySelector('.videoOsdBottom');
      page.insertBefore(box, bottom || null);
    }
    var item = state.item;
    var key = item ? item.Id : '';
    if (box.getAttribute('data-id') === key) { return; }
    box.setAttribute('data-id', key);
    box.querySelector('.amb-osd-title').textContent = titleOf(item);
    var sub = epLabel(item);
    if (!sub && item && item.ProductionYear) { sub = String(item.ProductionYear); }
    box.querySelector('.amb-osd-sub').textContent = sub;
  }

  /* ---------------- Up Next ---------------- */

  function decorateUpNext(force) {
    var dlg = document.querySelector('#videoOsdPage .upNextDialog');
    if (!dlg) { return; }
    var next = state.next;
    var card = dlg.querySelector('.amb-un-thumb');
    if (!card) {
      card = A.el('div', 'amb-un-thumb');
      card.appendChild(A.el('div', 'amb-un-bar'));
      dlg.insertBefore(card, dlg.firstChild);
      force = true;
    }
    if (force) {
      var img = next && next.ImageTags && next.ImageTags.Primary ?
        A.imageUrl(next.Id, 'Primary', next.ImageTags.Primary, 480) :
        (next ? A.backdropOf(next, 480) : null);
      card.style.backgroundImage = img ? 'url("' + img + '")' : '';
      card.classList.toggle('has-img', !!img);
      var sub = dlg.querySelector('.amb-un-ep');
      if (!sub) {
        sub = A.el('div', 'amb-un-ep');
        var title = dlg.querySelector('.upNextDialog-title');
        if (title && title.parentNode) { title.parentNode.insertBefore(sub, title.nextSibling); }
      }
      sub.textContent = next ? epLabel(next) : '';
    }
    var start = dlg.querySelector('.btnStartNow');
    if (start && !start.classList.contains('amb-un-start')) {
      start.classList.add('amb-un-start');
      start.textContent = A.t('plPlayNow');
    }
    var hide = dlg.querySelector('.btnHide');
    if (hide) { hide.classList.add('amb-un-hide'); }

    /* countdown bar from the native seconds text */
    var cd = dlg.querySelector('.upNextDialog-countdownText');
    var bar = card.querySelector('.amb-un-bar');
    if (dlg.classList.contains('upNextDialog-hidden') || dlg.classList.contains('hide')) {
      state.countMax = 0;
    }
    if (cd && bar) {
      var secs = parseInt((cd.textContent || '').replace(/[^0-9]/g, ''), 10);
      if (!isNaN(secs)) {
        if (secs > state.countMax) { state.countMax = secs; }
        bar.style.width = (state.countMax ? Math.max(0, Math.min(1, secs / state.countMax)) * 100 : 0) + '%';
        bar.parentNode.classList.add('has-count');
      }
    }
  }

  /* ---------------- Pause screen ---------------- */

  function menuOpen() {
    return !!document.querySelector('.dialogContainer .dialog, .actionSheet.opened, .dialog.opened');
  }

  function clearTimer() {
    if (state.timer) {
      clearTimeout(state.timer);
      state.timer = null;
    }
  }

  function hidePause() {
    clearTimer();
    if (state.pause) {
      state.pause.classList.remove('is-on');
    }
  }

  function armPause() {
    clearTimer();
    var v = state.video;
    if (!v || !v.paused || !on(cfg().PauseScreen)) { return; }
    var d = parseInt(cfg().PauseScreenDelay, 10);
    if (isNaN(d) || d < 0) { d = 5; }
    state.timer = setTimeout(function () {
      state.timer = null;
      var vv = state.video;
      if (!vv || !vv.paused || vv.seeking || vv.ended || !inPlayer() || menuOpen() || !on(cfg().PauseScreen)) { return; }
      showPause();
    }, Math.max(1, d) * 1000);
  }

  function buildPause(host) {
    var ov = A.el('div', 'amb-pause');
    ov.setAttribute('aria-hidden', 'true');
    var inner = A.el('div', 'amb-pause-inner');
    inner.appendChild(A.el('div', 'amb-pause-kicker', A.t('plWatching')));
    inner.appendChild(A.el('div', 'amb-pause-brand'));
    inner.appendChild(A.el('div', 'amb-pause-ep'));
    inner.appendChild(A.el('div', 'amb-pause-meta'));
    inner.appendChild(A.el('p', 'amb-pause-overview'));
    ov.appendChild(inner);
    host.appendChild(ov);
    return ov;
  }

  function fillPause(ov) {
    var item = state.item;
    if (!item || ov.getAttribute('data-id') === item.Id) { return; }
    ov.setAttribute('data-id', item.Id);
    var brand = ov.querySelector('.amb-pause-brand');
    brand.textContent = '';
    var logo = null;
    try { logo = A.logoOf(item, 600); } catch (e) { logo = null; }
    if (logo) {
      var img = A.el('img', 'amb-pause-logo');
      img.alt = titleOf(item);
      img.src = logo;
      img.onerror = function () {
        brand.textContent = '';
        brand.appendChild(A.el('h1', 'amb-pause-title', titleOf(item)));
      };
      brand.appendChild(img);
    } else {
      brand.appendChild(A.el('h1', 'amb-pause-title', titleOf(item)));
    }
    ov.querySelector('.amb-pause-ep').textContent = epLabel(item);
    var meta = ov.querySelector('.amb-pause-meta');
    meta.textContent = '';
    var parts = [];
    if (item.ProductionYear) { parts.push(String(item.ProductionYear)); }
    if (item.OfficialRating) { parts.push(item.OfficialRating); }
    if (item.RunTimeTicks) { parts.push(A.duration(item.RunTimeTicks)); }
    if (item.CommunityRating) { parts.push('\u2605 ' + Number(item.CommunityRating).toFixed(1)); }
    parts.forEach(function (p, i) {
      if (i) { meta.appendChild(A.el('span', 'amb-pause-dot', '\u00b7')); }
      meta.appendChild(A.el('span', null, p));
    });
    ov.querySelector('.amb-pause-overview').textContent = item.Overview || '';
  }

  function showPause() {
    var v = state.video;
    if (!v || !state.item) { return; }
    var host = v.parentNode;
    if (!host) { return; }
    var ov = host.querySelector(':scope > .amb-pause');
    if (!ov) { ov = buildPause(host); }
    state.pause = ov;
    fillPause(ov);
    ov.classList.add('is-on');
  }

  function onInteract() {
    if (!state.pause || !state.pause.classList.contains('is-on')) {
      if (state.timer && state.video && state.video.paused) { armPause(); }
      return;
    }
    hidePause();
    armPause();
  }

  function bindVideo(v) {
    if (v.getAttribute('data-amb-player')) { return; }
    v.setAttribute('data-amb-player', '1');
    v.addEventListener('pause', armPause);
    v.addEventListener('play', hidePause);
    v.addEventListener('playing', hidePause);
    v.addEventListener('seeking', function () {
      hidePause();
      if (v.paused) { armPause(); }
    });
    v.addEventListener('emptied', hidePause);
  }

  ['mousemove', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
    document.addEventListener(ev, onInteract, { passive: true, capture: true });
  });

  /* ---------------- wiring ---------------- */

  A.module('player', {
    route: function () {
      if (!inPlayer()) {
        hidePause();
        state.video = null;
      }
    },
    run: function () {
      var c = cfg();
      root.classList.toggle('amb-player-skin', on(c.PlayerSkin));
      root.classList.toggle('amb-pause-screen', on(c.PauseScreen));
      if (!inPlayer()) { return; }
      var v = document.querySelector('.videoPlayerContainer video, video.htmlvideoplayer');
      if (v) {
        state.video = v;
        bindVideo(v);
        loadItem(idFromVideo(v));
      }
      if (on(c.PlayerSkin)) {
        if (state.item) { fillOsdInfo(); }
        decorateUpNext(false);
      }
    }
  });
})();
