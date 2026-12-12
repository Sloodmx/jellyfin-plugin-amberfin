/* Amberfin module: home-rows
   Streaming-style home page. When A.cfg.StreamingHome is on, the native home
   sections are hidden and replaced by rows built here, all with the same
   16:9 card (backdrop + title logo), so every row reads the same way:
   Continue Watching, My List, Recently added (per library), Because you
   watched, New episodes, hand-picked, genres. The Top 10 row and the
   spotlight are built by the core. A "Recently added" ribbon marks new
   items everywhere. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) {
    return;
  }

  A.addStrings({
    en: { hrContinue: 'Continue Watching for {0}', hrMyList: 'My List', hrBecause: 'Because You Watched {0}', hrNewEps: 'New Episodes', hrStaff: 'Staff Picks', hrNew: 'Recently Added', hrNewSeason: 'New Episodes', hrLatest: 'New in {0}', hrEp: 'S{0}:E{1}' },
    fr: { hrContinue: 'Reprendre avec le profil de {0}', hrMyList: 'Ma liste', hrBecause: 'Parce que vous avez regard\u00e9 {0}', hrNewEps: 'Nouveaux \u00e9pisodes', hrStaff: 'La s\u00e9lection', hrNew: 'Ajout r\u00e9cent', hrNewSeason: 'Nouveaux \u00e9pisodes', hrLatest: 'Nouveaut\u00e9s : {0}', hrEp: 'S{0}:\u00c9{1}' },
    de: { hrContinue: 'Weiterschauen f\u00fcr {0}', hrMyList: 'Meine Liste', hrBecause: 'Weil du {0} angesehen hast', hrNewEps: 'Neue Folgen', hrStaff: 'Unsere Auswahl', hrNew: 'Neu hinzugef\u00fcgt', hrNewSeason: 'Neue Folgen', hrLatest: 'Neu in {0}', hrEp: 'S{0}:F{1}' },
    es: { hrContinue: 'Seguir viendo contenido de {0}', hrMyList: 'Mi lista', hrBecause: 'Porque viste {0}', hrNewEps: 'Nuevos episodios', hrStaff: 'Nuestra selecci\u00f3n', hrNew: 'Agregado recientemente', hrNewSeason: 'Nuevos episodios', hrLatest: 'Novedades en {0}', hrEp: 'T{0}:E{1}' }
  });

  var MIN_ITEMS = 4;
  var MAX_CALLS = 18;
  var FIELDS = 'PrimaryImageAspectRatio,ProductionYear,DateCreated,DateLastMediaAdded,UserData,RunTimeTicks,SeriesInfo';
  var IMAGES = 'Primary,Backdrop,Thumb,Logo';
  var calls = 0;
  var io = null;

  function uid() {
    return A.api().getCurrentUserId();
  }

  function items(query) {
    if (calls >= MAX_CALLS) {
      return Promise.resolve({ Items: [] });
    }
    calls++;
    var q = Object.assign({ Recursive: true, Fields: FIELDS, EnableImageTypes: IMAGES, ImageTypeLimit: 1, EnableTotalRecordCount: false }, query);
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
    return sections ? { page: page, tab: tab, sections: sections } : null;
  }

  /* ---------------- cards ---------------- */

  /* 16:9 art: a clean backdrop (the title logo is drawn on top), else a
     thumb, which usually has the title baked in, so no logo then. */
  function artOf(item) {
    var t = item.ImageTags || {};
    if (item.Type === 'Episode' && t.Primary) {
      return { url: A.imageUrl(item.Id, 'Primary', t.Primary, 480), baked: false };
    }
    if (item.BackdropImageTags && item.BackdropImageTags[0]) {
      return { url: A.imageUrl(item.Id, 'Backdrop', item.BackdropImageTags[0], 480), baked: false };
    }
    if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags[0]) {
      return { url: A.imageUrl(item.ParentBackdropItemId, 'Backdrop', item.ParentBackdropImageTags[0], 480), baked: false };
    }
    if (t.Thumb) {
      return { url: A.imageUrl(item.Id, 'Thumb', t.Thumb, 480), baked: true };
    }
    if (item.ParentThumbItemId && item.ParentThumbImageTag) {
      return { url: A.imageUrl(item.ParentThumbItemId, 'Thumb', item.ParentThumbImageTag, 480), baked: true };
    }
    return { url: null, baked: false };
  }

  function logoOf(item) {
    var t = item.ImageTags || {};
    if (t.Logo) {
      return A.imageUrl(item.Id, 'Logo', t.Logo, 300);
    }
    if (item.ParentLogoItemId && item.ParentLogoImageTag) {
      return A.imageUrl(item.ParentLogoItemId, 'Logo', item.ParentLogoImageTag, 300);
    }
    return null;
  }

  function card(item, opts) {
    opts = opts || {};
    var a = A.el('a', 'card nf-card focusable');
    a.href = A.detailsHref(item);
    a.setAttribute('data-id', item.Id);
    a.setAttribute('data-type', item.Type);
    a.setAttribute('data-serverid', item.ServerId || A.api().serverId());
    var scal = A.el('div', 'cardScalable nf-card-art');
    var art = artOf(item);
    if (art.url) {
      scal.style.backgroundImage = 'url("' + art.url + '")';
    }
    var logo = art.baked || (item.Type === 'Episode' && opts.progress) ? null : logoOf(item);
    var label = item.Type === 'Episode' ? (item.SeriesName || item.Name) : item.Name;
    if (art.baked) {
      scal.classList.add('nf-baked');
    } else if (logo) {
      var img = A.el('img', 'nf-card-logo');
      img.alt = '';
      img.loading = 'lazy';
      img.src = logo;
      img.addEventListener('error', function () {
        img.replaceWith(A.el('span', 'nf-card-title', label));
      });
      scal.appendChild(img);
    } else {
      scal.appendChild(A.el('span', 'nf-card-title', label));
    }
    remember(item);
    if (isNew(item.Id) && !opts.progress) {
      scal.appendChild(A.el('span', 'nf-ribbon', item.Type === 'Series' && item.DateLastMediaAdded && item.DateLastMediaAdded !== item.DateCreated ? A.t('hrNewSeason') : A.t('hrNew')));
    }
    var ud = item.UserData || {};
    if (opts.progress && ud.PlayedPercentage) {
      var bar = A.el('div', 'nf-progress');
      var fill = A.el('div', 'nf-progress-fill');
      fill.style.width = Math.max(2, Math.min(100, ud.PlayedPercentage)) + '%';
      bar.appendChild(fill);
      a.appendChild(scal);
      a.appendChild(bar);
      if (item.Type === 'Episode') {
        a.appendChild(A.el('div', 'nf-card-sub', A.t('hrEp', item.ParentIndexNumber || 0).replace('{1}', item.IndexNumber || 0) + '  ' + item.Name));
      }
    } else {
      a.appendChild(scal);
    }
    a.setAttribute('aria-label', label);
    return a;
  }

  /* ---------------- row with paging arrows ---------------- */

  function makeRow(key, title, loader, opts) {
    opts = opts || {};
    var sec = A.el('section', 'nf-row is-loading');
    sec.setAttribute('data-row', key);
    var head = A.el('div', 'nf-row-head');
    var h = A.el('h2', 'nf-row-title', title || '\u00a0');
    head.appendChild(h);
    var dots = A.el('div', 'nf-row-pages');
    head.appendChild(dots);
    sec.appendChild(head);
    var wrap = A.el('div', 'nf-row-wrap');
    var track = A.el('div', 'nf-row-track');
    for (var i = 0; i < 7; i++) {
      track.appendChild(A.el('div', 'nf-card nf-skel amb-skeleton'));
    }
    var prev = A.el('button', 'nf-row-arrow nf-prev');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous');
    prev.appendChild(A.icon('chevron_left'));
    var next = A.el('button', 'nf-row-arrow nf-next');
    next.type = 'button';
    next.setAttribute('aria-label', 'Next');
    next.appendChild(A.icon('chevron_right'));
    wrap.appendChild(prev);
    wrap.appendChild(track);
    wrap.appendChild(next);
    sec.appendChild(wrap);

    // One page = the visible cards: the track width minus its gutters,
    // plus one gap so the next page starts exactly on a card.
    function pageWidth() {
      var cs = window.getComputedStyle(track);
      var inner = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return Math.max(1, inner + (parseFloat(cs.columnGap) || 0));
    }
    function page(dir) {
      var w = pageWidth();
      track.scrollBy({ left: dir * w, behavior: A.reducedMotion ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () {
      page(-1);
    });
    next.addEventListener('click', function () {
      page(1);
    });
    function paint() {
      if (!sec.isConnected) {
        window.removeEventListener('resize', paint);
        return;
      }
      var w = pageWidth();
      var total = track.scrollWidth - track.clientWidth;
      var pages = Math.max(1, Math.ceil(total / w - 0.05) + 1);
      var cur = Math.min(pages - 1, Math.round(track.scrollLeft / w));
      if (dots.childElementCount !== pages) {
        dots.textContent = '';
        for (var k = 0; k < pages && pages > 1; k++) {
          dots.appendChild(A.el('span'));
        }
      }
      Array.prototype.forEach.call(dots.children, function (d, k) {
        d.classList.toggle('is-on', k === cur);
      });
      sec.classList.toggle('has-prev', track.scrollLeft > 4);
      sec.classList.toggle('has-next', track.scrollLeft < total - 4);
    }
    track.addEventListener('scroll', function () {
      window.requestAnimationFrame(paint);
    }, { passive: true });
    window.addEventListener('resize', paint);

    sec._ambLoad = function () {
      var p;
      try {
        p = loader();
      } catch (e) {
        p = Promise.reject(e);
      }
      Promise.resolve(p).then(function (res) {
        var list = (res && res.items) || [];
        if (list.length < ((res && res.min) || MIN_ITEMS)) {
          sec.remove();
          return;
        }
        if (res.title) {
          h.textContent = res.title;
        }
        track.textContent = '';
        list.forEach(function (it) {
          track.appendChild(card(it, opts));
        });
        sec.classList.remove('is-loading');
        paint();
        A.schedule();
      }).catch(function () {
        sec.remove();
      });
    };
    return sec;
  }

  /* ---------------- row loaders ---------------- */

  function loadContinue() {
    return json('UserItems/Resume', { userId: uid(), limit: 16, fields: FIELDS, mediaTypes: 'Video', enableImageTypes: IMAGES, imageTypeLimit: 1, enableTotalRecordCount: false })
      .catch(function () {
        return json('Users/' + uid() + '/Items/Resume', { limit: 16, fields: FIELDS, mediaTypes: 'Video', enableImageTypes: IMAGES, imageTypeLimit: 1 });
      })
      .then(function (r) {
        return { items: (r && r.Items) || [], min: 1 };
      });
  }

  function loadMyList() {
    return items({ IncludeItemTypes: 'Movie,Series', Filters: 'IsFavorite', SortBy: 'DateCreated,SortName', SortOrder: 'Descending', Limit: 24 })
      .then(function (r) {
        return { items: r.Items || [], min: 1 };
      });
  }

  function loadLatest(view) {
    var types = view.CollectionType === 'tvshows' ? 'Series' : 'Movie';
    return items({ ParentId: view.Id, IncludeItemTypes: types, SortBy: types === 'Series' ? 'DateLastContentAdded,DateCreated' : 'DateCreated', SortOrder: 'Descending', Limit: 24 })
      .then(function (r) {
        return { items: r.Items || [] };
      });
  }

  function loadBecause() {
    return items({ IncludeItemTypes: 'Movie,Episode', Filters: 'IsPlayed', SortBy: 'DatePlayed', SortOrder: 'Descending', Limit: 12, EnableImageTypes: 'None' })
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
          return json('Items/' + cands[i].id + '/Similar', { userId: uid(), limit: 16, fields: FIELDS, enableImageTypes: IMAGES, imageTypeLimit: 1 }).then(function (res) {
            var list = (res && res.Items) || [];
            return list.length >= MIN_ITEMS ? { title: A.t('hrBecause', cands[i].name), items: list } : next(i + 1);
          });
        }
        return next(0);
      });
  }

  function loadNewEpisodes() {
    return items({ IncludeItemTypes: 'Episode', SortBy: 'DateCreated', SortOrder: 'Descending', IsPlayed: false, Limit: 60 })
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
        return { items: out, min: 2 };
      });
  }

  function loadFeatured(tag) {
    return items({ IncludeItemTypes: 'Movie,Series', Tags: tag, SortBy: 'SortName', Limit: 24 }).then(function (r) {
      return { items: r.Items || [], min: 1 };
    });
  }

  function loadGenre(name) {
    return items({ IncludeItemTypes: 'Movie,Series', Genres: name, SortBy: 'Random', Limit: 20 })
      .then(function (r) {
        return { items: r.Items || [] };
      });
  }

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
      }, { rootMargin: '600px 0px' });
    }
    io.observe(sec);
  }

  function userName() {
    var u = A.api() && A.api()._currentUser;
    return (u && u.Name) || '';
  }

  function build(ctx) {
    var cfg = A.cfg;
    var host = A.el('div', 'amb-rows nf-rows');
    ctx.sections.insertAdjacentElement('afterend', host);
    calls = 0;
    var add = function (r) {
      host.appendChild(r);
      observeRow(r);
    };
    if (cfg.StreamingHome !== false) {
      add(makeRow('continue', userName() ? A.t('hrContinue', userName()) : A.t('hrContinue', '').replace(/\s*\S*\s*$/, ''), loadContinue, { progress: true }));
    }
    if (cfg.RowMyList) {
      add(makeRow('mylist', A.t('hrMyList'), loadMyList));
    }
    var rest = function (views) {
      if (cfg.StreamingHome !== false) {
        views.filter(function (v) {
          return v.CollectionType === 'movies' || v.CollectionType === 'tvshows';
        }).forEach(function (v) {
          add(makeRow('latest', A.t('hrLatest', v.Name), function () {
            return loadLatest(v);
          }));
        });
      }
      if (cfg.RowBecauseYouWatched) {
        add(makeRow('because', '', loadBecause));
      }
      if (cfg.RowNewEpisodes) {
        add(makeRow('neweps', A.t('hrNewEps'), loadNewEpisodes));
      }
      var tag = (cfg.FeaturedTag || '').trim();
      if (tag) {
        add(makeRow('featured', (cfg.FeaturedTitle || '').trim() || A.t('hrStaff'), function () {
          return loadFeatured(tag);
        }));
      }
      var n = Math.max(0, Math.min(8, cfg.GenreRowCount | 0));
      if (cfg.RowGenres && n) {
        topGenres(n).then(function (genres) {
          genres.forEach(function (g) {
            add(makeRow('genre', g, function () {
              return loadGenre(g);
            }));
          });
        }).catch(function () {});
      }
    };
    A.api().getUserViews({}, uid()).then(function (r) {
      rest((r && r.Items) || []);
    }).catch(function () {
      rest([]);
    });
  }

  function ensureRows() {
    var ctx = activeTab();
    var streaming = A.cfg.StreamingHome !== false;
    document.documentElement.classList.toggle('nf-home', streaming);
    if (!ctx || !A.api() || A.hashParams().get('tab') === '1') {
      return;
    }
    var host = ctx.tab.querySelector('.amb-rows');
    if (host) {
      if (host.previousElementSibling !== ctx.sections && host.parentNode === ctx.sections.parentNode) {
        ctx.sections.insertAdjacentElement('afterend', host);
      }
      return;
    }
    build(ctx);
  }

  /* ---------------- "Recently added" ribbon ---------------- */

  var dates = new Map();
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
    if (!scal || scal.querySelector('.nf-ribbon')) {
      return;
    }
    if (isNew(id)) {
      scal.appendChild(A.el('span', 'nf-ribbon', A.t('hrNew')));
    }
  }

  function flush() {
    badgeTimer = null;
    var ids = Array.from(pending);
    pending.clear();
    if (!ids.length || !A.api()) {
      return;
    }
    for (var i = 0; i < ids.length; i += 60) {
      (function (chunk) {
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
      })(ids.slice(i, i + 60));
    }
  }

  var BADGE_SEL = '.card[data-id][data-type="Movie"]:not(.nf-card), .card[data-id][data-type="Series"]:not(.nf-card)';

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
