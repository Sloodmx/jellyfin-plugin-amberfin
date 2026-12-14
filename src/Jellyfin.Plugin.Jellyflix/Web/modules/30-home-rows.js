/* Jellyflix module: home-rows
   Streaming-style home page. When A.cfg.StreamingHome is on, the native home
   sections are hidden and replaced by rows built here, all with the same
   16:9 card (backdrop + title logo), so every row reads the same way:
   Continue Watching, My List, Recently added (per library), Because you
   watched, New episodes, hand-picked, genres. The Top 10 row and the
   billboard are built by the core; the Top 10 row is moved here, right
   after Continue Watching, as on Netflix. A "Recently added" ribbon marks
   at most two new titles per row. */
(function () {
  'use strict';
  var A = window.Jellyflix;
  if (!A) {
    return;
  }

  A.addStrings({
    en: { hrNewEp: 'New Episode', hrContinuePlain: 'Continue Watching', hrContinue: 'Continue Watching', hrMyList: 'My List', hrBecause: 'Because You Watched {0}', hrNewEps: 'New Episodes', hrStaff: 'Staff Picks', hrNew: 'Recently Added', hrNewSeason: 'New Episodes', hrLatest: 'New in {0}', hrNewMovies: 'New Movies', hrNewShows: 'New TV Shows', hrEp: 'S{0}:E{1}', hrRemove: 'Remove from Continue Watching' },
    fr: { hrNewEp: 'Nouvel \u00e9pisode', hrContinuePlain: 'Continuer \u00e0 regarder', hrContinue: 'Continuer \u00e0 regarder', hrMyList: 'Ma liste', hrBecause: 'Parce que vous avez regard\u00e9 {0}', hrNewEps: 'Nouveaux \u00e9pisodes', hrStaff: 'La s\u00e9lection', hrNew: 'Ajout r\u00e9cent', hrNewSeason: 'Nouveaux \u00e9pisodes', hrLatest: 'Nouveaut\u00e9s : {0}', hrNewMovies: 'Nouveaux films', hrNewShows: 'Nouvelles s\u00e9ries', hrEp: 'S{0}:\u00c9{1}', hrRemove: 'Retirer de Continuer \u00e0 regarder' },
    de: { hrNewEp: 'Neue Folge', hrContinuePlain: 'Weiterschauen', hrContinue: 'Weiterschauen', hrMyList: 'Meine Liste', hrBecause: 'Weil du {0} angesehen hast', hrNewEps: 'Neue Folgen', hrStaff: 'Unsere Auswahl', hrNew: 'Neu hinzugef\u00fcgt', hrNewSeason: 'Neue Folgen', hrLatest: 'Neu in {0}', hrNewMovies: 'Neue Filme', hrNewShows: 'Neue Serien', hrEp: 'S{0}:F{1}', hrRemove: 'Aus Weiterschauen entfernen' },
    es: { hrNewEp: 'Nuevo episodio', hrContinuePlain: 'Seguir viendo', hrContinue: 'Seguir viendo', hrMyList: 'Mi lista', hrBecause: 'Porque viste {0}', hrNewEps: 'Nuevos episodios', hrStaff: 'Nuestra selecci\u00f3n', hrNew: 'Agregado recientemente', hrNewSeason: 'Nuevos episodios', hrLatest: 'Novedades en {0}', hrNewMovies: 'Nuevas pel\u00edculas', hrNewShows: 'Nuevas series', hrEp: 'T{0}:E{1}', hrRemove: 'Quitar de Seguir viendo' }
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
    /* Portrait posters first (title is part of the artwork). Episodes use
       their series poster. */
    if (item.Type !== 'Episode' && t.Primary) {
      return { url: A.imageUrl(item.Id, 'Primary', t.Primary, 360), baked: true, poster: true };
    }
    if (item.Type === 'Episode' && item.SeriesId && item.SeriesPrimaryImageTag) {
      return { url: A.imageUrl(item.SeriesId, 'Primary', item.SeriesPrimaryImageTag, 360), baked: true, poster: true };
    }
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

  var MAX_RIBBONS = 2;
  var ribboned = new Set();

  function card(item, opts, state) {
    opts = opts || {};
    state = state || { ribbons: MAX_RIBBONS };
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
    var logo = null;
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
    // A title wears the ribbon once per page, at most twice per row.
    if (isNew(item.Id) && !opts.progress && !opts.noRibbon && state.ribbons < MAX_RIBBONS && !ribboned.has(item.Id)) {
      state.ribbons++;
      ribboned.add(item.Id);
      var label = item.Type === 'Episode' ? A.t('hrNewEp')
        : item.Type === 'Series' && item.DateLastMediaAdded && item.DateLastMediaAdded !== item.DateCreated ? A.t('hrNewSeason') : A.t('hrNew');
      scal.appendChild(A.el('span', 'nf-ribbon', label));
    }
    var ud = item.UserData || {};
    if (opts.progress && ud.PlayedPercentage) {
      var bar = A.el('div', 'nf-progress');
      var fill = A.el('div', 'nf-progress-fill');
      fill.style.width = Math.max(2, Math.min(100, ud.PlayedPercentage)) + '%';
      bar.appendChild(fill);
      a.appendChild(scal);
      a.appendChild(bar);
      var ud2 = item;
      var leftTxt = '';
      if (ud2.RunTimeTicks && ud2.UserData && ud2.UserData.PlaybackPositionTicks) {
        var minsLeft = Math.max(1, Math.round((ud2.RunTimeTicks - ud2.UserData.PlaybackPositionTicks) / 600000000));
        leftTxt = A.t('left', minsLeft + ' ' + A.t('min'));
      } else if (item.Type === 'Episode') {
        leftTxt = A.t('hrEp', item.ParentIndexNumber || 0).replace('{1}', item.IndexNumber || 0);
      }
      if (leftTxt) {
        a.appendChild(A.el('div', 'nf-card-sub', leftTxt));
      }
      // Small X: drop the title from Continue Watching (resets the
      // resume point, keeps it unwatched).
      var rm = A.el('button', 'nf-card-remove');
      rm.type = 'button';
      rm.title = A.t('hrRemove');
      rm.setAttribute('aria-label', rm.title);
      rm.appendChild(A.icon('close'));
      rm.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        removeFromContinue(item.Id, a);
      });
      a.appendChild(rm);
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
    prev.setAttribute('aria-label', A.t('prev'));
    prev.appendChild(A.icon('chevron_left'));
    var next = A.el('button', 'nf-row-arrow nf-next');
    next.type = 'button';
    next.setAttribute('aria-label', A.t('next'));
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
    // Mouse wheel: Shift+wheel or a sideways trackpad swipe scrolls the row.
    track.addEventListener('wheel', function (e) {
      var dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (!dx || Math.abs(dx) < Math.abs(e.shiftKey ? 0 : e.deltaY)) {
        return;
      }
      var total = track.scrollWidth - track.clientWidth;
      if ((dx < 0 && track.scrollLeft <= 0) || (dx > 0 && track.scrollLeft >= total - 1)) {
        return;
      }
      e.preventDefault();
      track.scrollLeft += dx;
    }, { passive: false });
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
        var state = { ribbons: 0 };
        var seen = {};
        list.forEach(function (it) {
          if (!seen[it.Id]) {
            seen[it.Id] = 1;
            track.appendChild(card(it, opts, state));
          }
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

  function dropCard(cardNode) {
    var sec = cardNode.closest('.nf-row');
    cardNode.classList.add('is-leaving');
    setTimeout(function () {
      cardNode.remove();
      if (sec && !sec.querySelector('.nf-card:not(.nf-skel)')) {
        sec.remove();
      }
    }, A.reducedMotion ? 0 : 220);
  }

  function removeFromContinue(id, cardNode) {
    var c = A.api();
    var url = c.getUrl('UserItems/' + id + '/UserData', { userId: uid() });
    return c.ajax({
      type: 'POST',
      url: url,
      data: JSON.stringify({ PlaybackPositionTicks: 0 }),
      contentType: 'application/json'
    }).then(function () {
      A.forgetItem(id);
      if (cardNode) {
        dropCard(cardNode);
      }
    }).catch(function () { /* unchanged */ });
  }

  A.removeFromContinue = function (id) {
    var cardNode = document.querySelector('.nf-row[data-row="continue"] .nf-card[data-id="' + id + '"]');
    return removeFromContinue(id, cardNode);
  };

  // Marked as watched elsewhere (hover card): it leaves Continue Watching.
  document.addEventListener('jellyflix:played', function (e) {
    var d = e.detail || {};
    if (!d.played) { return; }
    document.querySelectorAll('.nf-row[data-row="continue"] .nf-card[data-id="' + d.id + '"]').forEach(dropCard);
  });

  /* ---------------- row loaders ---------------- */

  function loadContinue() {
    return json('UserItems/Resume', { userId: uid(), limit: 16, fields: FIELDS, mediaTypes: 'Video', enableImageTypes: IMAGES, imageTypeLimit: 1, enableTotalRecordCount: false })
      .catch(function () {
        return json('Users/' + uid() + '/Items/Resume', { limit: 16, fields: FIELDS, mediaTypes: 'Video', enableImageTypes: IMAGES, imageTypeLimit: 1 });
      })
      .then(function (r) {
        var list = (r && r.Items) || [];
        var c = A.api();
        var who = c.getCurrentUser ? c.getCurrentUser().catch(function () {
          return null;
        }) : Promise.resolve(null);
        return who.then(function (u) {
          return { items: list, min: 1, title: u && u.Name ? A.t('hrContinue', u.Name) : A.t('hrContinuePlain') };
        });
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
        return { items: r.Items || [], min: 1 };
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

  function build(ctx) {
    var cfg = A.cfg;
    var host = A.el('div', 'amb-rows nf-rows');
    ctx.sections.insertAdjacentElement('afterend', host);
    calls = 0;
    ribboned.clear();
    var add = function (r) {
      host.appendChild(r);
      observeRow(r);
    };
    /* Order: Continue watching, New movies, New TV shows, Top 10,
       My List and the personalised rows. */
    var rest = function (views) {
      if (cfg.StreamingHome !== false) {
        var libs = views.filter(function (v) {
          return v.CollectionType === 'movies' || v.CollectionType === 'tvshows';
        }).sort(function (x, y) {
          return (x.CollectionType === 'movies' ? 0 : 1) - (y.CollectionType === 'movies' ? 0 : 1);
        });
        add(makeRow('continue', '', loadContinue, { progress: true }));
        libs.forEach(function (v) {
          // "New Movies" / "New TV Shows"; the library name only when two
          // libraries of the same kind would share a title.
          var twins = libs.filter(function (o) {
            return o.CollectionType === v.CollectionType;
          }).length > 1;
          var title = twins ? A.t('hrLatest', v.Name) : A.t(v.CollectionType === 'tvshows' ? 'hrNewShows' : 'hrNewMovies');
          // The row title already says "new": no ribbons there.
          add(makeRow('latest-' + v.Id, title, function () {
            return loadLatest(v);
          }, { noRibbon: true }));
        });
      }
      if (cfg.RowMyList) {
        add(makeRow('mylist', A.t('hrMyList'), loadMyList));
      }
      if (cfg.RowBecauseYouWatched) {
        add(makeRow('because', '', loadBecause));
      }
      if (cfg.RowNewEpisodes) {
        add(makeRow('neweps', A.t('hrNewEps'), loadNewEpisodes, { noRibbon: true }));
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
      placeTop10(ctx, host);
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
    } else {
      build(ctx);
      host = ctx.tab.querySelector('.amb-rows');
    }
    placeTop10(ctx, host);
  }

  /* Order: Continue Watching, New movies, New TV shows, then the Top 10. */
  function placeTop10(ctx, host) {
    var top = ctx.tab.querySelector('.amb-top10');
    if (!top || !host) {
      return;
    }
    var latest = host.querySelectorAll(':scope > [data-row^="latest-"]');
    var anchor = latest.length ? latest[latest.length - 1] : host.querySelector(':scope > [data-row="continue"]');
    if (anchor) {
      if (anchor.nextElementSibling !== top) {
        anchor.insertAdjacentElement('afterend', top);
      }
    } else if (host.firstElementChild !== top) {
      host.insertBefore(top, host.firstElementChild);
    }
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
    var box = cardNode.closest('.itemsContainer, .scrollSlider') || cardNode.parentNode;
    if (isNew(id) && box && box.querySelectorAll('.nf-ribbon').length < MAX_RIBBONS) {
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
      if (c.classList.contains('amb-nb') || c.closest('.amb-login-card') || c.querySelector('.itemProgressBar, .cardProgressBar')) {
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

  /* ---------------- scroll restoration on Back ---------------- */

  var homeY = 0;
  var backNav = false;
  var restoreTimer = null;

  function onHome() {
    return /^\/home/.test(A.route()) && A.hashParams().get('tab') !== '1';
  }

  window.addEventListener('scroll', function () {
    if (onHome() && !restoreTimer) {
      homeY = window.scrollY || document.documentElement.scrollTop || 0;
    }
  }, { passive: true });
  window.addEventListener('popstate', function () {
    backNav = true;
  });

  /* Rows load lazily, so the page may be too short at first: retry until
     the old position exists (or give up after ~3 s). */
  function restoreScroll() {
    var target = homeY;
    var tries = 0;
    clearInterval(restoreTimer);
    if (target < 50) {
      restoreTimer = null;
      return;
    }
    restoreTimer = setInterval(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max >= target - 4 || ++tries > 30) {
        clearInterval(restoreTimer);
        restoreTimer = null;
        window.scrollTo(0, Math.min(target, max));
        homeY = window.scrollY;
      }
    }, 100);
  }

  A.module('home-rows', {
    route: function () {
      if (backNav && onHome()) {
        restoreScroll();
      }
      backNav = false;
    },
    run: function (r) {
      if (/^\/home/.test(r)) {
        ensureRows();
      }
      ensureBadges();
    }
  });
})();
