/* Amberfin module: home-rows
   Extra personalized rows on the home page (My List, Because you watched,
   New episodes, Featured, Genres) and a NEW badge on recently added posters. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) {
    return;
  }

  A.addStrings({
    en: { hrMyList: 'My List', hrBecause: 'Because you watched {0}', hrNewEps: 'New episodes', hrStaff: 'Staff picks', hrNew: 'New', hrEp: 'S{0} E{1}' },
    fr: { hrMyList: 'Ma liste', hrBecause: 'Parce que vous avez regard\u00e9 {0}', hrNewEps: 'Nouveaux \u00e9pisodes', hrStaff: 'S\u00e9lection de l\'\u00e9quipe', hrNew: 'Nouveau', hrEp: 'S{0} \u00c9{1}' },
    de: { hrMyList: 'Meine Liste', hrBecause: 'Weil du {0} angesehen hast', hrNewEps: 'Neue Folgen', hrStaff: 'Unsere Auswahl', hrNew: 'Neu', hrEp: 'S{0} F{1}' },
    es: { hrMyList: 'Mi lista', hrBecause: 'Porque viste {0}', hrNewEps: 'Nuevos episodios', hrStaff: 'Selecci\u00f3n del equipo', hrNew: 'Nuevo', hrEp: 'T{0} E{1}' }
  });

  var MIN_ITEMS = 4;
  var MAX_CALLS = 14; /* per home page build */
  var FIELDS = 'PrimaryImageAspectRatio,ProductionYear,DateCreated,DateLastMediaAdded';
  var calls = 0;
  var io = null;

  function uid() {
    return A.api().getCurrentUserId();
  }

  /* Counted API call; resolves to an empty result once the budget is spent. */
  function items(query) {
    if (calls >= MAX_CALLS) {
      return Promise.resolve({ Items: [] });
    }
    calls++;
    var q = Object.assign({ Recursive: true, Fields: FIELDS, EnableImageTypes: 'Primary', EnableTotalRecordCount: false }, query);
    return A.api().getItems(uid(), q);
  }

  function json(path, query) {
    if (calls >= MAX_CALLS) {
      return Promise.resolve({ Items: [] });
    }
    calls++;
    var c = A.api();
    return c.getJSON(c.getUrl(path, query));
  }

  function activeTab() {
    var page = document.querySelector('.homePage:not(.hide)');
    if (!page || page.offsetParent === null) {
      return null;
    }
    var tab = page.querySelector('.tabContent.is-active') || page;
    var sections = tab.querySelector('.homeSectionsContainer');
    return sections ? { tab: tab, sections: sections } : null;
  }

  /* ---------------- cards ---------------- */

  function posterOf(item) {
    if (item.Type === 'Episode') {
      if (item.SeriesPrimaryImageTag && item.SeriesId) {
        return A.imageUrl(item.SeriesId, 'Primary', item.SeriesPrimaryImageTag, 300);
      }
    }
    return A.imageUrl(item.Id, 'Primary', item.ImageTags && item.ImageTags.Primary, 300);
  }

  function card(item) {
    var a = A.el('a', 'card amb-row-card card-hoverable focusable');
    a.href = A.detailsHref(item);
    a.setAttribute('data-id', item.Id);
    a.setAttribute('data-type', item.Type);
    a.setAttribute('data-serverid', item.ServerId || A.api().serverId());
    var box = A.el('div', 'cardBox');
    var scal = A.el('div', 'cardScalable');
    var img = A.el('div', 'amb-row-img');
    var url = posterOf(item);
    if (url) {
      img.style.backgroundImage = 'url("' + url + '")';
    } else {
      img.textContent = item.SeriesName || item.Name;
    }
    scal.appendChild(img);
    box.appendChild(scal);
    var name;
    var sub;
    if (item.Type === 'Episode') {
      name = item.SeriesName || item.Name;
      sub = A.t('hrEp', item.ParentIndexNumber || 0).replace('{1}', item.IndexNumber || 0);
    } else {
      name = item.Name;
      sub = item.ProductionYear ? String(item.ProductionYear) : '';
    }
    a.setAttribute('aria-label', name + (sub ? ', ' + sub : ''));
    box.appendChild(A.el('div', 'amb-row-name', name));
    box.appendChild(A.el('div', 'amb-row-sub', sub || '\u00a0'));
    a.appendChild(box);
    remember(item);
    return a;
  }

  function makeRow(key, title, loader) {
    var sec = A.el('section', 'amb-row is-loading');
    sec.setAttribute('data-row', key);
    var h = A.el('h2', 'amb-row-title', title || '');
    if (!title) {
      h.classList.add('amb-skeleton');
    }
    sec.appendChild(h);
    var track = A.el('div', 'amb-row-track');
    for (var i = 0; i < 8; i++) {
      var sk = A.el('div', 'amb-row-skel');
      sk.appendChild(A.el('div', 'amb-row-skel-img amb-skeleton'));
      sk.appendChild(A.el('div', 'amb-row-skel-line amb-skeleton'));
      track.appendChild(sk);
    }
    sec.appendChild(track);
    sec._ambLoad = function () {
      var p;
      try {
        p = loader();
      } catch (e) {
        p = Promise.reject(e);
      }
      Promise.resolve(p).then(function (res) {
        var list = (res && res.items) || [];
        if (list.length < (res && res.min || MIN_ITEMS)) {
          sec.remove();
          return;
        }
        if (res.title) {
          h.textContent = res.title;
          h.classList.remove('amb-skeleton');
        }
        track.textContent = '';
        list.forEach(function (it) {
          track.appendChild(card(it));
        });
        sec.classList.remove('is-loading');
        A.schedule();
      }).catch(function () {
        sec.remove();
      });
    };
    return sec;
  }

  /* ---------------- row loaders ---------------- */

  function loadMyList() {
    return items({ IncludeItemTypes: 'Movie,Series', Filters: 'IsFavorite', SortBy: 'DateCreated,SortName', SortOrder: 'Descending', Limit: 24 })
      .then(function (r) {
        return { items: r.Items || [] };
      });
  }

  /* Most recently played titles (series for episodes); the first one with
     enough similar items wins, at most three candidates are tried. */
  function loadBecause() {
    return items({ IncludeItemTypes: 'Movie,Episode', Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 12, Fields: 'SeriesInfo', EnableImageTypes: 'None' })
      .then(function (r) {
        var seen = {};
        var cands = [];
        (r.Items || []).forEach(function (it) {
          var id = it.Type === 'Episode' ? it.SeriesId : it.Id;
          if (id && !seen[id] && cands.length < 3) {
            seen[id] = 1;
            cands.push({ id: id, name: it.Type === 'Episode' ? it.SeriesName : it.Name });
          }
        });
        function next(i) {
          if (i >= cands.length) {
            return { items: [] };
          }
          return json('Items/' + cands[i].id + '/Similar', { userId: uid(), limit: 16, fields: FIELDS }).then(function (res) {
            var list = (res && res.Items) || [];
            return list.length >= MIN_ITEMS ? { title: A.t('hrBecause', cands[i].name), items: list } : next(i + 1);
          });
        }
        return next(0);
      });
  }

  function loadNewEpisodes() {
    return items({ IncludeItemTypes: 'Episode', SortBy: 'DateCreated', SortOrder: 'Descending', IsPlayed: false, Limit: 60, Fields: FIELDS + ',SeriesInfo' })
      .then(function (r) {
        var seen = {};
        var out = [];
        (r.Items || []).forEach(function (ep) {
          var k = ep.SeriesId || ep.Id;
          if (!seen[k] && out.length < 16) {
            seen[k] = 1;
            out.push(ep);
          }
        });
        /* one card per series: small libraries rarely reach four series */
        return { items: out, min: 2 };
      });
  }

  function loadFeatured(tag) {
    return items({ IncludeItemTypes: 'Movie,Series', Tags: tag, SortBy: 'SortName', Limit: 24 }).then(function (r) {
      return { items: r.Items || [] };
    });
  }

  function loadGenre(name) {
    return items({ IncludeItemTypes: 'Movie,Series', Genres: name, SortBy: 'CommunityRating,SortName', SortOrder: 'Descending', Limit: 20 })
      .then(function (r) {
        return { items: r.Items || [] };
      });
  }

  /* Top genres by item count, computed from one lightweight query. */
  function topGenres(n) {
    return items({ IncludeItemTypes: 'Movie,Series', Fields: 'Genres', EnableImageTypes: 'None', Limit: 400 }).then(function (r) {
      var count = {};
      (r.Items || []).forEach(function (it) {
        (it.Genres || []).forEach(function (g) {
          count[g] = (count[g] || 0) + 1;
        });
      });
      return Object.keys(count).filter(function (g) {
        return count[g] >= MIN_ITEMS;
      }).sort(function (a, b) {
        return count[b] - count[a] || a.localeCompare(b);
      }).slice(0, n);
    });
  }

  /* ---------------- build ---------------- */

  function observeRow(sec) {
    if (!('IntersectionObserver' in window)) {
      sec._ambLoad();
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            e.target._ambLoad();
          }
        });
      }, { rootMargin: '400px 0px' });
    }
    io.observe(sec);
  }

  function build(ctx) {
    var cfg = A.cfg;
    var host = A.el('div', 'amb-rows');
    ctx.sections.insertAdjacentElement('afterend', host);
    calls = 0;
    var rows = [];
    if (cfg.RowMyList) {
      rows.push(makeRow('mylist', A.t('hrMyList'), loadMyList));
    }
    if (cfg.RowBecauseYouWatched) {
      rows.push(makeRow('because', '', loadBecause));
    }
    if (cfg.RowNewEpisodes) {
      rows.push(makeRow('neweps', A.t('hrNewEps'), loadNewEpisodes));
    }
    var tag = (cfg.FeaturedTag || '').trim();
    if (tag) {
      rows.push(makeRow('featured', (cfg.FeaturedTitle || '').trim() || A.t('hrStaff'), function () {
        return loadFeatured(tag);
      }));
    }
    rows.forEach(function (r) {
      host.appendChild(r);
      observeRow(r);
    });
    var n = Math.max(0, Math.min(8, cfg.GenreRowCount | 0));
    if (cfg.RowGenres && n) {
      topGenres(n).then(function (genres) {
        genres.forEach(function (g) {
          var r = makeRow('genre', g, function () {
            return loadGenre(g);
          });
          host.appendChild(r);
          observeRow(r);
        });
      }).catch(function () {});
    }
  }

  function ensureRows() {
    var ctx = activeTab();
    if (!ctx || !A.api() || A.hashParams().get('tab') === '1') {
      return;
    }
    var host = ctx.tab.querySelector('.amb-rows');
    if (host) {
      /* keep it after the native sections if they were re-inserted */
      if (host.previousElementSibling !== ctx.sections && host.parentNode === ctx.sections.parentNode) {
        ctx.sections.insertAdjacentElement('afterend', host);
      }
      return;
    }
    var cfg = A.cfg;
    if (!cfg.RowMyList && !cfg.RowBecauseYouWatched && !cfg.RowNewEpisodes && !cfg.RowGenres && !(cfg.FeaturedTag || '').trim()) {
      return;
    }
    build(ctx);
  }

  /* ---------------- NEW badge ---------------- */

  var dates = new Map(); /* id -> timestamp (0 when unknown) */
  var pending = new Set();
  var badgeTimer = null;

  function remember(item) {
    var d = item.Type === 'Series' ? (item.DateLastMediaAdded || item.DateCreated) : item.DateCreated;
    if (d || !dates.has(item.Id)) {
      dates.set(item.Id, d ? Date.parse(d) || 0 : 0);
    }
  }

  function isNew(id) {
    var days = A.cfg.NewBadgeDays | 0;
    var ts = dates.get(id);
    return days > 0 && ts > 0 && Date.now() - ts < days * 86400000;
  }

  function applyBadge(cardNode) {
    var id = cardNode.getAttribute('data-id');
    var scal = cardNode.querySelector('.cardScalable');
    if (!scal || scal.querySelector('.amb-hr-badge')) {
      return;
    }
    if (isNew(id)) {
      scal.appendChild(A.el('span', 'amb-badge-new amb-hr-badge', A.t('hrNew')));
    }
  }

  function flush() {
    badgeTimer = null;
    var ids = Array.from(pending);
    pending.clear();
    if (!ids.length || !A.api()) {
      return;
    }
    var chunks = [];
    for (var i = 0; i < ids.length; i += 60) {
      chunks.push(ids.slice(i, i + 60));
    }
    chunks.forEach(function (chunk) {
      A.api().getItems(uid(), { Ids: chunk.join(','), Fields: 'DateCreated,DateLastMediaAdded', EnableImageTypes: 'None', EnableTotalRecordCount: false })
        .then(function (r) {
          chunk.forEach(function (id) {
            if (!dates.has(id)) {
              dates.set(id, 0);
            }
          });
          (r.Items || []).forEach(remember);
          A.schedule();
        }).catch(function () {
          chunk.forEach(function (id) {
            dates.set(id, 0);
          });
        });
    });
  }

  var BADGE_SEL = '.card[data-id][data-type="Movie"], .card[data-id][data-type="Series"], .card[data-id][data-type="Episode"]';

  function ensureBadges() {
    var on = (A.cfg.NewBadgeDays | 0) > 0;
    document.documentElement.classList.toggle('amb-newbadges', on);
    if (!on) {
      return;
    }
    var scope = document.querySelector('.page:not(.hide)');
    if (!scope) {
      return;
    }
    scope.querySelectorAll(BADGE_SEL).forEach(function (c) {
      if (c.classList.contains('amb-nb') || c.closest('.amb-login-card')) {
        return;
      }
      var id = c.getAttribute('data-id');
      if (dates.has(id)) {
        c.classList.add('amb-nb');
        applyBadge(c);
      } else {
        pending.add(id);
      }
    });
    if (pending.size && !badgeTimer) {
      badgeTimer = setTimeout(flush, 600);
    }
  }

  A.module('home-rows', {
    run: function (r) {
      if (/^\/home/.test(r)) {
        ensureRows();
      }
      ensureBadges();
    }
  });
})();
