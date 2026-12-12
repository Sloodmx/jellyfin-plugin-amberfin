/* Amberfin module: instant search dropdown under the header search pill. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) { return; }

  A.addStrings({
    en: { isMovies: 'Movies', isShows: 'Shows', isEpisodes: 'Episodes', isPeople: 'People', isSeeAll: 'See all results for "{0}"', isEmpty: 'No results for "{0}"', isMovie: 'Movie', isSeries: 'Series', isEpisode: 'Episode', isPerson: 'Person' },
    fr: { isMovies: 'Films', isShows: 'S\u00e9ries', isEpisodes: '\u00c9pisodes', isPeople: 'Personnes', isSeeAll: 'Voir tous les r\u00e9sultats pour \u00ab {0} \u00bb', isEmpty: 'Aucun r\u00e9sultat pour \u00ab {0} \u00bb', isMovie: 'Film', isSeries: 'S\u00e9rie', isEpisode: '\u00c9pisode', isPerson: 'Personne' },
    de: { isMovies: 'Filme', isShows: 'Serien', isEpisodes: 'Episoden', isPeople: 'Personen', isSeeAll: 'Alle Ergebnisse f\u00fcr \u201e{0}\u201c', isEmpty: 'Keine Ergebnisse f\u00fcr \u201e{0}\u201c', isMovie: 'Film', isSeries: 'Serie', isEpisode: 'Episode', isPerson: 'Person' },
    es: { isMovies: 'Pel\u00edculas', isShows: 'Series', isEpisodes: 'Episodios', isPeople: 'Personas', isSeeAll: 'Ver todos los resultados de \u00ab{0}\u00bb', isEmpty: 'Sin resultados para \u00ab{0}\u00bb', isMovie: 'Pel\u00edcula', isSeries: 'Serie', isEpisode: 'Episodio', isPerson: 'Persona' }
  });

  var panel = null;
  var timer = null;
  var seq = 0;
  var active = -1;
  var query = '';

  function enabled() {
    return !!(A.cfg && A.cfg.InstantSearch) && !A.isTv() && !A.isPhone() && !!A.api();
  }

  function isSearchInput(t) {
    return t && t.tagName === 'INPUT' && t.closest && t.closest('.amb-search');
  }

  function inputEl() {
    return document.querySelector('.amb-search input');
  }

  function close() {
    clearTimeout(timer);
    seq++;
    active = -1;
    if (panel) {
      panel.remove();
      panel = null;
    }
    var i = inputEl();
    if (i) { i.setAttribute('aria-expanded', 'false'); }
  }

  function position() {
    var i = inputEl();
    var box = i && i.closest('.amb-search');
    if (!panel || !box) { return; }
    var r = box.getBoundingClientRect();
    var w = Math.min(520, window.innerWidth - 16);
    var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    panel.style.top = (r.bottom + 8) + 'px';
    panel.style.left = left + 'px';
    panel.style.width = w + 'px';
  }

  function ensurePanel() {
    if (!panel) {
      panel = A.el('div', 'amb-isearch');
      panel.id = 'amb-isearch';
      panel.setAttribute('role', 'listbox');
      panel.addEventListener('mousedown', function (e) { e.preventDefault(); });
      document.body.appendChild(panel);
      var i = inputEl();
      if (i) {
        i.setAttribute('aria-controls', 'amb-isearch');
        i.setAttribute('aria-expanded', 'true');
      }
    }
    position();
    return panel;
  }

  function highlight(parent, text, q) {
    text = text || '';
    var idx = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (idx < 0) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    parent.appendChild(document.createTextNode(text.slice(0, idx)));
    parent.appendChild(A.el('mark', null, text.slice(idx, idx + q.length)));
    parent.appendChild(document.createTextNode(text.slice(idx + q.length)));
  }

  function skeleton() {
    var p = ensurePanel();
    p.textContent = '';
    p.classList.add('is-loading');
    for (var n = 0; n < 5; n++) {
      var row = A.el('div', 'amb-isearch-row amb-isearch-skel');
      row.appendChild(A.el('div', 'amb-isearch-thumb amb-skeleton'));
      var tx = A.el('div', 'amb-isearch-text');
      tx.appendChild(A.el('div', 'amb-skeleton amb-isearch-l1'));
      tx.appendChild(A.el('div', 'amb-skeleton amb-isearch-l2'));
      row.appendChild(tx);
      p.appendChild(row);
    }
  }

  function subline(item) {
    var parts = [];
    if (item.Type === 'Episode') {
      if (item.SeriesName) { parts.push(item.SeriesName); }
      if (item.ParentIndexNumber != null && item.IndexNumber != null) {
        parts.push('S' + item.ParentIndexNumber + ':E' + item.IndexNumber);
      }
    } else if (item.Type === 'Person') {
      parts.push(A.t('isPerson'));
    } else {
      if (item.ProductionYear) { parts.push(item.ProductionYear); }
      parts.push(A.t(item.Type === 'Series' ? 'isSeries' : 'isMovie'));
    }
    return parts.join(' \u00b7 ');
  }

  function thumbUrl(item) {
    try {
      if (item.Type === 'Episode') {
        if (item.ImageTags && item.ImageTags.Primary) { return A.imageUrl(item.Id, 'Primary', item.ImageTags.Primary, 120); }
        if (item.SeriesId && item.SeriesPrimaryImageTag) { return A.imageUrl(item.SeriesId, 'Primary', item.SeriesPrimaryImageTag, 80); }
        return null;
      }
      var tag = item.ImageTags ? item.ImageTags.Primary : item.PrimaryImageTag;
      return A.imageUrl(item.Id, 'Primary', tag, 80);
    } catch (e) {
      return null;
    }
  }

  function row(item, q) {
    var a = A.el('a', 'amb-isearch-row');
    a.href = A.detailsHref(item);
    a.setAttribute('role', 'option');
    a.tabIndex = -1;
    var th = A.el('div', 'amb-isearch-thumb' + (item.Type === 'Person' ? ' is-person' : (item.Type === 'Episode' ? ' is-wide' : '')));
    var u = thumbUrl(item);
    if (u) {
      var img = A.el('img');
      img.loading = 'lazy';
      img.alt = '';
      img.src = u;
      th.appendChild(img);
    } else {
      th.appendChild(A.icon(item.Type === 'Person' ? 'person' : (item.Type === 'Series' ? 'tv' : 'movie')));
    }
    a.appendChild(th);
    var tx = A.el('div', 'amb-isearch-text');
    var t1 = A.el('div', 'amb-isearch-title');
    highlight(t1, item.Name, q);
    tx.appendChild(t1);
    tx.appendChild(A.el('div', 'amb-isearch-sub', subline(item)));
    a.appendChild(tx);
    a.addEventListener('click', function () { close(); });
    return a;
  }

  function render(q, items, people) {
    var p = ensurePanel();
    p.classList.remove('is-loading');
    p.textContent = '';
    active = -1;
    var groups = [
      ['isMovies', items.filter(function (i) { return i.Type === 'Movie'; }).slice(0, 5)],
      ['isShows', items.filter(function (i) { return i.Type === 'Series'; }).slice(0, 4)],
      ['isEpisodes', items.filter(function (i) { return i.Type === 'Episode'; }).slice(0, 4)],
      ['isPeople', people.slice(0, 4)]
    ];
    var any = false;
    groups.forEach(function (g) {
      if (!g[1].length) { return; }
      any = true;
      var sec = A.el('div', 'amb-isearch-group');
      sec.appendChild(A.el('div', 'amb-isearch-head', A.t(g[0])));
      g[1].forEach(function (it) { sec.appendChild(row(it, q)); });
      p.appendChild(sec);
    });
    if (!any) {
      var em = A.el('div', 'amb-isearch-empty');
      em.appendChild(A.icon('search_off'));
      em.appendChild(A.el('span', null, A.t('isEmpty', q)));
      p.appendChild(em);
    }
    var all = A.el('a', 'amb-isearch-all');
    all.href = '#/search?query=' + encodeURIComponent(q);
    all.appendChild(A.el('span', null, A.t('isSeeAll', q)));
    all.appendChild(A.icon('arrow_forward'));
    all.addEventListener('click', function () { close(); });
    p.appendChild(all);
  }

  function search(q) {
    var my = ++seq;
    var c = A.api();
    if (!c) { return; }
    var uid = c.getCurrentUserId();
    var pItems, pPeople;
    try {
      pItems = c.getItems(uid, {
        SearchTerm: q, Recursive: true, IncludeItemTypes: 'Movie,Series,Episode', Limit: 24,
        Fields: 'ProductionYear,PrimaryImageAspectRatio', EnableTotalRecordCount: false, ImageTypeLimit: 1
      }).then(function (r) { return (r && r.Items) || []; }, function () { return []; });
      pPeople = c.getJSON(c.getUrl('Persons', { searchTerm: q, limit: 4, userId: uid }))
        .then(function (r) { return (r && r.Items) || []; }, function () { return []; });
    } catch (e) {
      return;
    }
    Promise.all([pItems, pPeople]).then(function (res) {
      if (my !== seq || !panel) { return; }
      render(q, res[0], res[1]);
    }, function () {});
  }

  function rows() {
    return panel ? Array.prototype.slice.call(panel.querySelectorAll('.amb-isearch-row:not(.amb-isearch-skel), .amb-isearch-all')) : [];
  }

  function setActive(n) {
    var list = rows();
    if (!list.length) { return; }
    if (n < -1) { n = list.length - 1; }
    if (n >= list.length) { n = -1; }
    active = n;
    list.forEach(function (r, k) {
      r.classList.toggle('is-active', k === n);
      r.setAttribute('aria-selected', k === n ? 'true' : 'false');
    });
    if (n >= 0) { list[n].scrollIntoView({ block: 'nearest' }); }
  }

  function onInput(e) {
    if (!isSearchInput(e.target) || !enabled()) { return; }
    if (A.route() === '/search') {
      close();
      return; // the full search page already updates live via the core
    }
    e.stopImmediatePropagation();
    var q = e.target.value.trim();
    clearTimeout(timer);
    if (q.length < 2) {
      close();
      return;
    }
    query = q;
    if (!panel || !panel.classList.contains('is-loading')) {
      if (!panel) { skeleton(); }
    }
    timer = setTimeout(function () {
      if (!panel || !panel.querySelector('.amb-isearch-row')) { skeleton(); }
      search(q);
    }, 200);
  }

  function onKey(e) {
    if (!isSearchInput(e.target) || !panel) { return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopImmediatePropagation();
      setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter') {
      var list = rows();
      if (active >= 0 && list[active]) {
        e.preventDefault();
        e.stopImmediatePropagation();
        var href = list[active].getAttribute('href');
        close();
        e.target.blur();
        location.hash = href;
      } else {
        close(); // let the core navigate to the full search page
      }
    } else if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      close();
    }
  }

  document.addEventListener('input', onInput, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('mousedown', function (e) {
    if (panel && !panel.contains(e.target) && !(e.target.closest && e.target.closest('.amb-search'))) {
      close();
    }
  }, true);
  document.addEventListener('focusin', function (e) {
    if (isSearchInput(e.target) && enabled() && !panel && A.route() !== '/search' && e.target.value.trim().length >= 2) {
      skeleton();
      search(e.target.value.trim());
    }
  }, true);
  window.addEventListener('resize', function () { if (panel) { position(); } });

  A.module('search', {
    route: function () { close(); },
    run: function () {
      if (panel && (!enabled() || !inputEl())) { close(); }
    }
  });
})();
