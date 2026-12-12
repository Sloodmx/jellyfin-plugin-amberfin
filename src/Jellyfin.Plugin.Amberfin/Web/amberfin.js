/* Amberfin: a Plex-inspired skin for jellyfin-web.
   Loaded by the Amberfin server plugin through a <script> tag injected into
   index.html. It only adds classes and a few DOM nodes; it never patches the
   web client's own code, so a jellyfin-web update degrades to the stock UI
   instead of breaking it. */
(function () {
  'use strict';

  if (window.__amberfinLoaded) {
    return;
  }
  window.__amberfinLoaded = true;

  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/Amberfin\/amberfin\.js.*$/, '') : '/';
  var root = document.documentElement;
  var defaults = {
    AccentColor: '#e5a00d',
    DockSidebar: true,
    ShowSearchBox: true,
    ShowHero: true,
    HeroItemCount: 8,
    HeroIntervalSeconds: 9,
    HeroSource: 'Latest',
    HideMyMediaRow: true
  };
  var cfg = Object.assign({}, defaults);
  var heroTimer = null;

  root.classList.add('amberfin');

  function hexToRgbChannels(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) {
      return null;
    }
    var n = parseInt(m[1], 16);
    return ((n >> 16) & 255) + ' ' + ((n >> 8) & 255) + ' ' + (n & 255);
  }

  function lighten(hex, amount) {
    var ch = hexToRgbChannels(hex);
    if (!ch) {
      return hex;
    }
    return 'rgb(' + ch.split(' ').map(function (v) {
      return Math.min(255, Math.round(+v + (255 - v) * amount));
    }).join(',') + ')';
  }

  function applyConfig() {
    var rgb = hexToRgbChannels(cfg.AccentColor);
    if (rgb) {
      root.style.setProperty('--amb-accent', cfg.AccentColor);
      root.style.setProperty('--amb-accent-rgb', rgb);
      root.style.setProperty('--amb-accent-hover', lighten(cfg.AccentColor, 0.18));
    }
    root.classList.toggle('amb-dock', !!cfg.DockSidebar);
    root.classList.toggle('amb-hide-mymedia', !!cfg.HideMyMediaRow);
    var meta = document.getElementById('themeColor');
    if (meta) {
      meta.setAttribute('content', '#0f1012');
    }
  }

  applyConfig();

  fetch(base + 'Amberfin/Config', { credentials: 'same-origin' })
    .then(function (r) {
      return r.ok ? r.json() : {};
    })
    .then(function (data) {
      cfg = Object.assign({}, defaults, data || {});
      applyConfig();
      onRoute();
    })
    .catch(function () {
      /* keep defaults */
    });

  function api() {
    return window.ApiClient && window.ApiClient.getCurrentUserId && window.ApiClient.getCurrentUserId()
      ? window.ApiClient
      : null;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) {
      e.className = cls;
    }
    if (text != null) {
      e.textContent = text;
    }
    return e;
  }

  function route() {
    var h = location.hash || '';
    return h.replace(/^#!?/, '').split('?')[0] || '/';
  }

  /* ---------- Sidebar ---------- */

  var noDockRoutes = /^\/(login|selectserver|addserver|wizard|forgotpassword|forgotpasswordpin|video|queue)/;
  var viewsCache = null;
  var viewsUser = null;
  var viewsLoading = false;

  var collectionIcons = {
    movies: 'movie',
    tvshows: 'tv',
    music: 'library_music',
    musicvideos: 'music_video',
    books: 'menu_book',
    photos: 'photo_library',
    homevideos: 'video_library',
    boxsets: 'collections',
    playlists: 'queue_music',
    livetv: 'live_tv',
    folders: 'folder'
  };

  function viewHref(v) {
    var ct = v.CollectionType || '';
    var q = '?topParentId=' + v.Id + (ct ? '&collectionType=' + ct : '');
    switch (ct) {
      case 'movies': return '#/movies' + q;
      case 'tvshows': return '#/tv' + q;
      case 'music': return '#/music' + q;
      case 'livetv': return '#/livetv?collectionType=livetv';
      case 'homevideos':
      case 'photos': return '#/homevideos' + q;
      case 'books': return '#/books' + q;
      case 'musicvideos': return '#/musicvideos' + q;
      case 'playlists': return '#/list?parentId=' + v.Id;
      default: return '#/list?parentId=' + v.Id;
    }
  }

  function navLink(href, icon, label, key) {
    var a = el('a', 'amb-nav-link');
    a.href = href;
    a.setAttribute('data-key', key);
    var i = el('span', 'material-icons ' + icon);
    i.setAttribute('aria-hidden', 'true');
    a.appendChild(i);
    a.appendChild(el('span', null, label));
    return a;
  }

  function loadViews() {
    var client = api();
    if (!client || viewsLoading) {
      return;
    }
    var uid = client.getCurrentUserId();
    if (viewsCache && viewsUser === uid) {
      return;
    }
    viewsLoading = true;
    Promise.all([
      client.getUserViews({}, uid),
      client.getCurrentUser ? client.getCurrentUser() : Promise.resolve(null)
    ]).then(function (res) {
      viewsCache = { views: (res[0] && res[0].Items) || [], user: res[1] };
      viewsUser = uid;
      viewsLoading = false;
      buildSidebar();
    }).catch(function () {
      viewsLoading = false;
    });
  }

  function buildSidebar() {
    var nav = document.querySelector('.amb-sidebar');
    if (!cfg.DockSidebar) {
      if (nav) {
        nav.remove();
      }
      return;
    }
    if (!viewsCache) {
      loadViews();
      return;
    }
    if (!nav) {
      nav = el('nav', 'amb-sidebar');
      nav.setAttribute('aria-label', 'Libraries');
      document.body.appendChild(nav);
    }
    if (nav.getAttribute('data-user') === viewsUser) {
      return;
    }
    nav.textContent = '';
    nav.setAttribute('data-user', viewsUser);
    nav.appendChild(navLink('#/home', 'home', t('home'), 'home'));
    nav.appendChild(navLink('#/home?tab=1', 'favorite', t('favorites'), 'favorites'));
    if (viewsCache.views.length) {
      nav.appendChild(el('div', 'amb-nav-title', t('libraries')));
      viewsCache.views.forEach(function (v) {
        nav.appendChild(navLink(viewHref(v), collectionIcons[v.CollectionType] || 'folder', v.Name, v.Id));
      });
    }
    var u = viewsCache.user;
    if (u && u.Policy && u.Policy.IsAdministrator) {
      nav.appendChild(el('div', 'amb-nav-title', t('admin')));
      nav.appendChild(navLink('#/dashboard', 'dashboard', t('dashboard'), 'dashboard'));
      nav.appendChild(navLink('#/metadata', 'mode_edit', t('metadata'), 'metadata'));
    }
    markActive();
  }

  function markActive() {
    var nav = document.querySelector('.amb-sidebar');
    if (!nav) {
      return;
    }
    var r = route();
    var params = new URLSearchParams((location.hash.split('?')[1]) || '');
    var parent = params.get('topParentId') || params.get('parentId');
    var key = null;
    if (parent) {
      key = parent;
    } else if (/^\/home/.test(r) || r === '/') {
      key = params.get('tab') === '1' ? 'favorites' : 'home';
    } else if (/^\/dashboard/.test(r)) {
      key = 'dashboard';
    } else if (/^\/metadata/.test(r)) {
      key = 'metadata';
    }
    nav.querySelectorAll('.amb-nav-link').forEach(function (a) {
      var on = a.getAttribute('data-key') === key;
      a.classList.toggle('is-active', on);
      if (on) {
        a.setAttribute('aria-current', 'page');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  function headerHeight() {
    var h = document.querySelector('.MuiAppBar-root') || document.querySelector('.skinHeader');
    var px = h ? Math.round(h.getBoundingClientRect().height) : 0;
    if (px > 0) {
      root.style.setProperty('--amb-top', px + 'px');
    }
  }

  function updateDock() {
    var r = route();
    var playing = !!document.querySelector('.videoPlayerContainer:not(.hide)');
    // The dashboard has its own permanent drawer: step aside there.
    var ownDrawer = !!document.querySelector('.MuiDrawer-docked');
    var loggedIn = !!api();
    if (!loggedIn) {
      viewsCache = null;
      viewsUser = null;
    }
    document.body.classList.toggle('amb-nodock', !loggedIn || playing || ownDrawer || noDockRoutes.test(r));
    if (loggedIn) {
      buildSidebar();
      headerHeight();
    }
    markActive();
  }

  /* ---------- Header search box ---------- */

  function ensureSearch() {
    if (!cfg.ShowSearchBox) {
      var old = document.querySelector('.amb-search');
      if (old) {
        old.remove();
      }
      root.classList.remove('amb-has-search');
      return;
    }
    var mui = document.querySelector('.MuiAppBar-root .MuiToolbar-root');
    var left = mui || document.querySelector('.skinHeader .headerLeft');
    if (!left || !api()) {
      return;
    }
    hideNativeSearchButton();
    var box = document.querySelector('.amb-search');
    if (!box) {
      box = el('label', 'amb-search');
      var icon = el('span', 'material-icons search');
      icon.setAttribute('aria-hidden', 'true');
      var input = el('input');
      input.type = 'search';
      input.placeholder = searchLabel();
      input.setAttribute('aria-label', searchLabel());
      input.autocomplete = 'off';
      var t = null;
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          go(input.value);
        } else if (e.key === 'Escape') {
          input.value = '';
          input.blur();
        }
      });
      input.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          if (input.value.trim().length >= 2 || route() === '/search') {
            go(input.value);
          }
        }, 450);
      });
      box.appendChild(icon);
      box.appendChild(input);
    }
    if (box.parentNode !== left) {
      var stack = mui && mui.querySelector(':scope > .MuiStack-root');
      if (stack) {
        stack.insertAdjacentElement('afterend', box);
      } else {
        left.appendChild(box);
      }
    }
    root.classList.add('amb-has-search');
    if (route() !== '/search') {
      var i = box.querySelector('input');
      if (document.activeElement !== i) {
        i.value = '';
      }
    }
  }

  function hideNativeSearchButton() {
    var icon = document.querySelector('.MuiAppBar-root [data-testid="SearchIcon"]');
    var btn = icon && icon.closest('a,button');
    if (btn && !btn.classList.contains('amb-search-native')) {
      btn.classList.add('amb-search-native');
    }
  }

  function go(q) {
    q = (q || '').trim();
    var target = '#/search' + (q ? '?query=' + encodeURIComponent(q) : '');
    if (location.hash !== target) {
      location.hash = target;
    }
  }

  function lang() {
    return (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
  }

  var strings = {
    en: { search: 'Search', play: 'Play', resume: 'Resume', more: 'More info', season: 'Season', home: 'Home', favorites: 'Favorites', libraries: 'Libraries', admin: 'Administration', dashboard: 'Dashboard', metadata: 'Metadata' },
    fr: { search: 'Rechercher', play: 'Lecture', resume: 'Reprendre', more: 'Plus d\u2019infos', season: 'Saison', home: 'Accueil', favorites: 'Favoris', libraries: 'Biblioth\u00e8ques', admin: 'Administration', dashboard: 'Tableau de bord', metadata: 'M\u00e9tadonn\u00e9es' },
    de: { search: 'Suchen', play: 'Abspielen', resume: 'Fortsetzen', more: 'Mehr Infos', season: 'Staffel', home: 'Startseite', favorites: 'Favoriten', libraries: 'Bibliotheken', admin: 'Verwaltung', dashboard: 'Dashboard', metadata: 'Metadaten' },
    es: { search: 'Buscar', play: 'Reproducir', resume: 'Reanudar', more: 'M\u00e1s info', season: 'Temporada', home: 'Inicio', favorites: 'Favoritos', libraries: 'Bibliotecas', admin: 'Administraci\u00f3n', dashboard: 'Panel', metadata: 'Metadatos' }
  };

  function t(key) {
    return (strings[lang()] || strings.en)[key] || strings.en[key];
  }

  function searchLabel() {
    return t('search');
  }

  /* ---------- Spotlight hero ---------- */

  function activeHomePage() {
    var page = document.querySelector('#indexPage:not(.hide), .homePage:not(.hide)');
    return page && page.offsetParent !== null ? page : null;
  }

  function stopHero() {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function ensureHero() {
    var page = activeHomePage();
    if (!cfg.ShowHero || !page || !api()) {
      stopHero();
      return;
    }
    var tab = page.querySelector('.tabContent.is-active') || page;
    var sections = tab.querySelector('.homeSectionsContainer');
    if (!sections) {
      return;
    }
    if (tab.querySelector('.amb-hero')) {
      return;
    }
    var hero = el('section', 'amb-hero');
    hero.setAttribute('aria-roledescription', 'carousel');
    sections.parentNode.insertBefore(hero, sections);
    page.classList.add('amb-with-hero');
    loadHero(hero);
  }

  function loadHero(hero) {
    var client = api();
    var userId = client.getCurrentUserId();
    var query = {
      IncludeItemTypes: 'Movie,Series',
      Recursive: true,
      Limit: Math.max(1, Math.min(20, cfg.HeroItemCount | 0 || 8)),
      ImageTypes: 'Backdrop',
      HasOverview: true,
      Fields: 'Overview,Genres,OfficialRating,CommunityRating,RunTimeTicks,ProductionYear,ChildCount,UserData',
      EnableImageTypes: 'Backdrop,Logo,Primary',
      EnableTotalRecordCount: false
    };
    if (cfg.HeroSource === 'Random') {
      query.SortBy = 'Random';
    } else if (cfg.HeroSource === 'Unwatched') {
      query.SortBy = 'Random';
      query.IsPlayed = false;
    } else {
      query.SortBy = 'DateCreated,SortName';
      query.SortOrder = 'Descending';
    }
    client.getItems(userId, query).then(function (res) {
      var items = (res && res.Items) || [];
      if (!items.length) {
        hero.remove();
        var page = activeHomePage();
        if (page) {
          page.classList.remove('amb-with-hero');
        }
        return;
      }
      renderHero(hero, items);
    }).catch(function () {
      hero.remove();
    });
  }

  function img(item, type, width) {
    var tag = item.ImageTags && item.ImageTags[type];
    if (type === 'Backdrop') {
      tag = item.BackdropImageTags && item.BackdropImageTags[0];
    }
    if (!tag) {
      return null;
    }
    return api().getScaledImageUrl(item.Id, { type: type, maxWidth: width, tag: tag, quality: 90 });
  }

  function runtime(ticks) {
    if (!ticks) {
      return null;
    }
    var min = Math.round(ticks / 600000000);
    if (min < 1) {
      return null;
    }
    var h = Math.floor(min / 60);
    return h ? h + ' h ' + String(min % 60).padStart(2, '0') : min + ' min';
  }

  function detailsUrl(item) {
    return '#/details?id=' + item.Id + '&serverId=' + (item.ServerId || api().serverId());
  }

  function renderHero(hero, items) {
    var dots = el('div', 'amb-hero-dots');
    var slides = [];
    items.forEach(function (item, i) {
      var s = el('div', 'amb-hero-slide');
      var bg = el('div', 'amb-hero-bg');
      var url = img(item, 'Backdrop', 1920);
      if (url) {
        bg.style.backgroundImage = 'url("' + url + '")';
      }
      s.appendChild(bg);
      s.appendChild(el('div', 'amb-hero-shade'));

      var body = el('div', 'amb-hero-body');
      var logo = img(item, 'Logo', 600);
      if (logo) {
        var l = el('img', 'amb-hero-logo');
        l.alt = item.Name;
        l.src = logo;
        l.loading = 'lazy';
        body.appendChild(l);
      } else {
        body.appendChild(el('h2', 'amb-hero-title', item.Name));
      }

      var meta = el('div', 'amb-hero-meta');
      if (item.ProductionYear) {
        meta.appendChild(el('span', null, String(item.ProductionYear)));
      }
      if (item.OfficialRating) {
        meta.appendChild(el('span', 'amb-pill', item.OfficialRating));
      }
      var rt = item.Type === 'Movie' ? runtime(item.RunTimeTicks) : (item.ChildCount ? item.ChildCount + ' ' + t('season').toLowerCase() + (item.ChildCount > 1 ? 's' : '') : null);
      if (rt) {
        meta.appendChild(el('span', null, rt));
      }
      if (item.CommunityRating) {
        var r = el('span');
        r.appendChild(el('span', 'amb-star', '\u2605 '));
        r.appendChild(document.createTextNode(item.CommunityRating.toFixed(1)));
        meta.appendChild(r);
      }
      if (item.Genres && item.Genres.length) {
        meta.appendChild(el('span', null, item.Genres.slice(0, 3).join(', ')));
      }
      body.appendChild(meta);
      body.appendChild(el('p', 'amb-hero-overview', item.Overview || ''));

      var actions = el('div', 'amb-hero-actions');
      var resumable = item.UserData && item.UserData.PlaybackPositionTicks > 0;
      var play = el('a', 'amb-btn amb-btn-primary');
      play.href = detailsUrl(item);
      var pi = el('span', 'material-icons play_arrow');
      pi.setAttribute('aria-hidden', 'true');
      play.appendChild(pi);
      play.appendChild(document.createTextNode(resumable ? t('resume') : t('play')));
      play.addEventListener('click', function () {
        sessionStorage.setItem('amberfin-autoplay', item.Id);
      });
      var info = el('a', 'amb-btn amb-btn-ghost');
      info.href = detailsUrl(item);
      var ii = el('span', 'material-icons info_outline');
      ii.setAttribute('aria-hidden', 'true');
      info.appendChild(ii);
      info.appendChild(document.createTextNode(t('more')));
      actions.appendChild(play);
      actions.appendChild(info);
      body.appendChild(actions);
      s.appendChild(body);
      hero.appendChild(s);
      slides.push(s);

      if (items.length > 1) {
        var d = el('button');
        d.type = 'button';
        d.setAttribute('aria-label', item.Name);
        d.addEventListener('click', function () {
          show(i);
          restart();
        });
        dots.appendChild(d);
      }
    });
    if (items.length > 1) {
      hero.appendChild(dots);
    }

    var current = 0;
    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle('is-active', k === current);
      });
      Array.prototype.forEach.call(dots.children, function (d, k) {
        d.classList.toggle('is-active', k === current);
      });
    }
    function restart() {
      stopHero();
      if (slides.length > 1) {
        heroTimer = setInterval(function () {
          if (!document.hidden && hero.isConnected) {
            show(current + 1);
          } else if (!hero.isConnected) {
            stopHero();
          }
        }, Math.max(4, cfg.HeroIntervalSeconds | 0 || 9) * 1000);
      }
    }
    hero.addEventListener('mouseenter', stopHero);
    hero.addEventListener('mouseleave', restart);
    show(0);
    restart();
  }

  /* Hero "Play" goes through the details page and presses its own Play
     button, so playback uses the web client's normal code path. */
  function maybeAutoplay() {
    var id = sessionStorage.getItem('amberfin-autoplay');
    if (!id || route() !== '/details') {
      return;
    }
    var params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (params.get('id') !== id) {
      return;
    }
    var tries = 0;
    var iv = setInterval(function () {
      var page = document.querySelector('.itemDetailPage:not(.hide)');
      var btn = page && (page.querySelector('.mainDetailButtons .btnResume:not(.hide)') || page.querySelector('.mainDetailButtons .btnPlay:not(.hide)'));
      if (btn || ++tries > 40) {
        clearInterval(iv);
        sessionStorage.removeItem('amberfin-autoplay');
        if (btn) {
          btn.click();
        }
      }
    }, 150);
  }

  /* ---------- Details page ---------- */

  function ensureDetails() {
    if (route() !== '/details') {
      return;
    }
    var page = document.querySelector('.itemDetailPage:not(.hide)');
    if (!page) {
      return;
    }
    labelPlayButtons(page);
    var params = new URLSearchParams(location.hash.split('?')[1] || '');
    var id = params.get('id');
    var band = page.querySelector('.itemBackdrop');
    var client = api();
    if (!id || !band || !client || band.getAttribute('data-amb-id') === id) {
      return;
    }
    band.setAttribute('data-amb-id', id);
    if (getComputedStyle(band).backgroundImage !== 'none') {
      return;
    }
    client.getItem(client.getCurrentUserId(), id).then(function (item) {
      var ownerId = item.Id;
      var tag = item.BackdropImageTags && item.BackdropImageTags[0];
      if (!tag && item.ParentBackdropImageTags && item.ParentBackdropImageTags[0]) {
        ownerId = item.ParentBackdropItemId;
        tag = item.ParentBackdropImageTags[0];
      }
      if (!tag || band.getAttribute('data-amb-id') !== id) {
        return;
      }
      var url = client.getScaledImageUrl(ownerId, { type: 'Backdrop', maxWidth: 1920, tag: tag, quality: 90 });
      band.style.backgroundImage = 'url("' + url + '")';
      band.classList.add('amb-backdrop');
    }).catch(function () {
      /* no backdrop */
    });
  }

  function labelPlayButtons(page) {
    page.querySelectorAll('.mainDetailButtons .btnPlay, .mainDetailButtons .btnResume').forEach(function (b) {
      if (b.querySelector('.amb-label')) {
        return;
      }
      var content = b.querySelector('.detailButton-content') || b;
      content.appendChild(el('span', 'amb-label', b.classList.contains('btnResume') ? t('resume') : t('play')));
    });
  }

  /* ---------- Wiring ---------- */

  var scheduled = false;
  function onRoute() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      updateDock();
      ensureSearch();
      if (/^\/home/.test(route())) {
        ensureHero();
      } else {
        stopHero();
      }
      ensureDetails();
      maybeAutoplay();
    });
  }

  document.addEventListener('viewshow', onRoute, true);
  window.addEventListener('hashchange', onRoute);
  document.addEventListener('visibilitychange', onRoute);

  /* The web client builds the header, the drawer and the home sections
     lazily; observe the top of the tree briefly instead of polling. */
  var mo = new MutationObserver(onRoute);
  function observe() {
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener('DOMContentLoaded', observe);
    }
  }
  observe();
})();
