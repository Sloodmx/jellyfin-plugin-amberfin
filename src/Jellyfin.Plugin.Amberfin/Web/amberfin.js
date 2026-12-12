/* Amberfin: a premium, Plex-inspired skin for jellyfin-web.
   Loaded by the Amberfin server plugin through a <script> tag injected into
   index.html. It only adds classes and a few DOM nodes and never patches the
   web client's own code, so a jellyfin-web update degrades to the stock UI
   instead of breaking it. Every injected node is idempotent (marker classes),
   because the web client is a single-page app that re-renders often. */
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
    AccentColor: '#e50914',
    DockSidebar: false,
    StreamingHome: true,
    ShowSearchBox: true,
    ShowHero: true,
    HeroItemCount: 8,
    HeroIntervalSeconds: 9,
    HeroSource: 'Latest',
    HeroTrailers: true,
    ShowTop10: true,
    HoverPreview: true,
    UnwatchedDots: false,
    HideMyMediaRow: true,
    HeroOnPhone: false,
    LoginBackdrops: false
  };
  var cfg = Object.assign({}, defaults);
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  root.classList.add('amberfin');

  /* Hover effects follow the device actually in use: a real mouse move
     (not the synthetic one browsers fire after a tap) turns them on. */
  var lastTouch = 0;
  document.addEventListener('touchstart', function () {
    lastTouch = Date.now();
    if (finePointer) {
      return;
    }
    root.classList.remove('amb-mouse');
  }, { passive: true, capture: true });
  document.addEventListener('mousemove', function (e) {
    if (Date.now() - lastTouch > 1000 && (e.movementX || e.movementY || !('ontouchstart' in window))) {
      finePointer = true;
      root.classList.add('amb-mouse');
    }
  }, { passive: true, capture: true });
  if (finePointer) {
    root.classList.add('amb-mouse');
  }

  /* =======================================================================
     Helpers
     ======================================================================= */

  function hexToRgbChannels(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) {
      return null;
    }
    var n = parseInt(m[1], 16);
    return ((n >> 16) & 255) + ' ' + ((n >> 8) & 255) + ' ' + (n & 255);
  }

  function mix(hex, amount, toward) {
    var ch = hexToRgbChannels(hex);
    if (!ch) {
      return hex;
    }
    return 'rgb(' + ch.split(' ').map(function (v) {
      return Math.max(0, Math.min(255, Math.round(+v + (toward - v) * amount)));
    }).join(',') + ')';
  }

  function applyConfig() {
    var rgb = hexToRgbChannels(cfg.AccentColor);
    if (rgb) {
      // Netflix look: the brand colour (red by default) is only used for the
      // logo, progress bars and badges; buttons and focus stay white.
      root.style.setProperty('--amb-brand', cfg.AccentColor);
      root.style.setProperty('--amb-brand-rgb', rgb);
    }
    root.style.setProperty('--amb-hero-interval', Math.max(4, cfg.HeroIntervalSeconds | 0 || 9) + 's');
    root.classList.toggle('amb-dock', !!cfg.DockSidebar);
    root.classList.toggle('nf-topnav', !cfg.DockSidebar);
    root.classList.toggle('amb-hero-phone', !!cfg.HeroOnPhone);
    root.classList.toggle('amb-hide-mymedia', !!cfg.HideMyMediaRow);
    root.classList.remove('amb-size-small', 'amb-size-large');
    if (cfg.CardSize === 'Small' || cfg.CardSize === 'Large') {
      root.classList.add('amb-size-' + cfg.CardSize.toLowerCase());
    }
    var meta = document.getElementById('themeColor');
    if (meta) {
      meta.setAttribute('content', '#141414');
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
      schedule();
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

  function icon(name) {
    var i = el('span', 'material-icons ' + name);
    i.setAttribute('aria-hidden', 'true');
    return i;
  }

  function route() {
    var h = location.hash || '';
    return h.replace(/^#!?/, '').split('?')[0] || '/';
  }

  function hashParams() {
    return new URLSearchParams(location.hash.split('?')[1] || '');
  }

  function isTv() {
    return root.classList.contains('layout-tv');
  }

  function isPhone() {
    return window.innerWidth <= 800;
  }

  function lang() {
    return (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
  }

  var strings = {
    en: {
      search: 'Search', play: 'Play', resume: 'Resume', more: 'More info', season: 'Season', seasons: 'Seasons',
      home: 'Home', myList: 'My List', favorites: 'Favorites', libraries: 'Libraries', admin: 'Administration', dashboard: 'Dashboard',
      metadata: 'Metadata', newly: 'Recently added', featured: 'Featured', top10: 'Top 10 on {0}',
      left: '{0} left', min: 'min', h: 'h', mute: 'Unmute', unmute: 'Mute', played: 'Mark as watched',
      unplayed: 'Mark as unwatched', fav: 'Add to favorites', unfav: 'Remove from favorites', episode: 'E{0}', list: 'Add to My List', unlist: 'Remove from My List', showpw: 'Show password', hidepw: 'Hide password', caps: 'Caps Lock is on', who: 'Who\u2019s watching?', manual: 'Sign in with a password'
    },
    fr: {
      search: 'Rechercher', play: 'Lecture', resume: 'Reprendre', more: 'Plus d\u2019infos', season: 'Saison', seasons: 'Saisons',
      home: 'Accueil', myList: 'Ma liste', favorites: 'Favoris', libraries: 'Biblioth\u00e8ques', admin: 'Administration', dashboard: 'Tableau de bord',
      metadata: 'M\u00e9tadonn\u00e9es', newly: 'Ajout r\u00e9cent', featured: '\u00c0 la une', top10: 'Top 10 sur {0}',
      left: '{0} restantes', min: 'min', h: 'h', mute: 'Activer le son', unmute: 'Couper le son', played: 'Marquer comme vu',
      unplayed: 'Marquer comme non vu', fav: 'Ajouter aux favoris', unfav: 'Retirer des favoris', episode: '\u00c9{0}', list: 'Ajouter \u00e0 ma liste', unlist: 'Retirer de ma liste', showpw: 'Afficher le mot de passe', hidepw: 'Masquer le mot de passe', caps: 'Verr. Maj activ\u00e9', who: 'Qui regarde ?', manual: 'Se connecter avec un mot de passe'
    },
    de: {
      search: 'Suchen', play: 'Abspielen', resume: 'Fortsetzen', more: 'Mehr Infos', season: 'Staffel', seasons: 'Staffeln',
      home: 'Startseite', myList: 'Meine Liste', favorites: 'Favoriten', libraries: 'Bibliotheken', admin: 'Verwaltung', dashboard: 'Dashboard',
      metadata: 'Metadaten', newly: 'Neu hinzugef\u00fcgt', featured: 'Empfohlen', top10: 'Top 10 auf {0}',
      left: 'noch {0}', min: 'Min.', h: 'Std.', mute: 'Ton an', unmute: 'Ton aus', played: 'Als gesehen markieren',
      unplayed: 'Als ungesehen markieren', fav: 'Zu Favoriten', unfav: 'Aus Favoriten entfernen', episode: 'F{0}', list: 'Zu Meiner Liste', unlist: 'Aus Meiner Liste entfernen', showpw: 'Passwort anzeigen', hidepw: 'Passwort verbergen', caps: 'Feststelltaste ist aktiv', who: 'Wer schaut gerade?', manual: 'Mit Passwort anmelden'
    },
    es: {
      search: 'Buscar', play: 'Reproducir', resume: 'Reanudar', more: 'M\u00e1s info', season: 'Temporada', seasons: 'Temporadas',
      home: 'Inicio', myList: 'Mi lista', favorites: 'Favoritos', libraries: 'Bibliotecas', admin: 'Administraci\u00f3n', dashboard: 'Panel',
      metadata: 'Metadatos', newly: 'A\u00f1adido recientemente', featured: 'Destacado', top10: 'Top 10 en {0}',
      left: 'quedan {0}', min: 'min', h: 'h', mute: 'Activar sonido', unmute: 'Silenciar', played: 'Marcar como visto',
      unplayed: 'Marcar como no visto', fav: 'A\u00f1adir a favoritos', unfav: 'Quitar de favoritos', episode: 'E{0}', list: 'A\u00f1adir a Mi lista', unlist: 'Quitar de Mi lista', showpw: 'Mostrar contrase\u00f1a', hidepw: 'Ocultar contrase\u00f1a', caps: 'Bloq May\u00fas activado', who: '\u00bfQui\u00e9n est\u00e1 viendo?', manual: 'Iniciar sesi\u00f3n con contrase\u00f1a'
    }
  };

  function t(key, arg) {
    var s = (strings[lang()] || strings.en)[key] || strings.en[key] || key;
    return arg != null ? s.replace('{0}', arg) : s;
  }

  function duration(ticks) {
    if (!ticks) {
      return null;
    }
    var min = Math.round(ticks / 600000000);
    if (min < 1) {
      return null;
    }
    var h = Math.floor(min / 60);
    return h ? h + ' ' + t('h') + ' ' + String(min % 60).padStart(2, '0') : min + ' ' + t('min');
  }

  function imageUrl(itemId, type, tag, width) {
    if (!tag) {
      return null;
    }
    return api().getScaledImageUrl(itemId, { type: type, maxWidth: width, tag: tag, quality: 90 });
  }

  function backdropOf(item, width) {
    if (item.BackdropImageTags && item.BackdropImageTags[0]) {
      return imageUrl(item.Id, 'Backdrop', item.BackdropImageTags[0], width);
    }
    if (item.ParentBackdropImageTags && item.ParentBackdropImageTags[0]) {
      return imageUrl(item.ParentBackdropItemId, 'Backdrop', item.ParentBackdropImageTags[0], width);
    }
    if (item.ImageTags && item.ImageTags.Thumb) {
      return imageUrl(item.Id, 'Thumb', item.ImageTags.Thumb, width);
    }
    return null;
  }

  function logoOf(item, width) {
    if (item.ImageTags && item.ImageTags.Logo) {
      return imageUrl(item.Id, 'Logo', item.ImageTags.Logo, width);
    }
    if (item.ParentLogoImageTag && item.ParentLogoItemId) {
      return imageUrl(item.ParentLogoItemId, 'Logo', item.ParentLogoImageTag, width);
    }
    return null;
  }

  function detailsHref(item) {
    return '#/details?id=' + item.Id + '&serverId=' + (item.ServerId || api().serverId());
  }

  function serverName() {
    var c = window.ApiClient;
    return (c && c._serverInfo && c._serverInfo.Name) || document.title || 'Jellyfin';
  }

  /* Builds "2021 · PG-13 · 2 h 35 · ★ 7.8" as separate spans. */
  function metaLine(item, opts) {
    opts = opts || {};
    var meta = el('div', 'amb-meta');
    function add(node, chip) {
      if (!chip && meta.querySelector(':scope > :not(.amb-chip)')) {
        node.classList.add('amb-dot');
      }
      meta.appendChild(node);
    }
    if (item.ProductionYear) {
      add(el('span', null, String(item.ProductionYear)));
    }
    if (item.OfficialRating) {
      add(el('span', 'amb-chip', item.OfficialRating), true);
    }
    var rt = item.Type === 'Series'
      ? (item.ChildCount ? item.ChildCount + ' ' + (item.ChildCount > 1 ? t('seasons') : t('season')).toLowerCase() : null)
      : duration(item.RunTimeTicks);
    if (rt) {
      add(el('span', null, rt));
    }
    if (item.CommunityRating) {
      var r = el('span');
      r.appendChild(el('span', 'amb-star', '\u2605 '));
      r.appendChild(document.createTextNode(item.CommunityRating.toFixed(1)));
      add(r);
    }
    if (opts.genres && item.Genres && item.Genres.length) {
      add(el('span', null, item.Genres.slice(0, 3).join(', ')));
    }
    return meta;
  }

  var itemCache = new Map();

  function getItem(id) {
    if (itemCache.has(id)) {
      return itemCache.get(id);
    }
    var p = api().getItem(api().getCurrentUserId(), id).catch(function (e) {
      itemCache.delete(id);
      throw e;
    });
    itemCache.set(id, p);
    return p;
  }

  /* "My List" is Jellyfin's favorites: the same list the native heart
     button and the Favorites tab use, so nothing new is stored. */
  function myListButton(item, cls) {
    var on = !!(item.UserData && item.UserData.IsFavorite);
    var b = el('button', cls + (on ? ' is-on' : ''));
    b.type = 'button';
    function paint() {
      b.title = on ? t('unlist') : t('list');
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = '';
      b.appendChild(icon(on ? 'check' : 'add'));
      b.classList.toggle('is-on', on);
    }
    paint();
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var c = api();
      if (!c) {
        return;
      }
      var next = !on;
      c.updateFavoriteStatus(c.getCurrentUserId(), item.Id, next).then(function () {
        on = next;
        if (item.UserData) {
          item.UserData.IsFavorite = next;
        }
        itemCache.delete(item.Id);
        paint();
      }).catch(function () {
        /* unchanged */
      });
    });
    return b;
  }

  /* "Play" from our own widgets goes through the details page and presses its
     native Play button, so playback always uses the web client's code path. */
  function playVia(item) {
    sessionStorage.setItem('amberfin-autoplay', item.Id);
    location.hash = detailsHref(item);
  }

  function maybeAutoplay() {
    var id = sessionStorage.getItem('amberfin-autoplay');
    if (!id || route() !== '/details' || hashParams().get('id') !== id) {
      return;
    }
    sessionStorage.removeItem('amberfin-autoplay');
    var tries = 0;
    var iv = setInterval(function () {
      var page = document.querySelector('.itemDetailPage:not(.hide)');
      var btn = page && (page.querySelector('.mainDetailButtons .btnResume:not(.hide)') || page.querySelector('.mainDetailButtons .btnPlay:not(.hide)'));
      if (btn || ++tries > 50) {
        clearInterval(iv);
        if (btn) {
          btn.click();
        }
      }
    }, 120);
  }

  /* =======================================================================
     Sidebar
     ======================================================================= */

  var noDockRoutes = /^\/(login|selectserver|addserver|wizard|forgotpassword|forgotpasswordpin|video|queue)/;
  var loginRoutes = /^\/(login|forgotpassword|forgotpasswordpin|selectserver|addserver)/;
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
      default: return '#/list?parentId=' + v.Id;
    }
  }

  function navLink(href, iconName, label, key) {
    var a = el('a', 'amb-nav-link');
    a.href = href;
    a.setAttribute('data-key', key);
    a.appendChild(icon(iconName));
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
      buildTopNav();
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
      nav.setAttribute('aria-label', t('libraries'));
      document.body.appendChild(nav);
    }
    if (nav.getAttribute('data-user') === viewsUser) {
      return;
    }
    nav.textContent = '';
    nav.setAttribute('data-user', viewsUser);
    nav.appendChild(navLink('#/home', 'home', t('home'), 'home'));
    nav.appendChild(navLink('#/home?tab=1', 'favorite_border', t('favorites'), 'favorites'));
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
      nav.appendChild(navLink('#/metadata', 'edit_note', t('metadata'), 'metadata'));
    }
    markActive();
  }

  function markActive() {
    var navs = document.querySelectorAll('.amb-sidebar, .nf-nav');
    if (!navs.length) {
      return;
    }
    var r = route();
    var params = hashParams();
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
    Array.prototype.forEach.call(document.querySelectorAll('.amb-sidebar .amb-nav-link, .nf-nav .nf-nav-link'), function (a) {
      var on = a.getAttribute('data-key') === key;
      a.classList.toggle('is-active', on);
      if (on) {
        a.setAttribute('aria-current', 'page');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  /* Netflix-style top navigation: text links in the header when the side
     menu is not docked. */
  function buildTopNav() {
    // Jellyfin 12 uses the MUI app bar; older layouts the legacy skinHeader.
    // The nav goes next to React's own Stack, never inside it.
    var stack = document.querySelector('.MuiAppBar-root .MuiToolbar-root > .MuiStack-root');
    var left = stack ? stack.parentNode : document.querySelector('.skinHeader .headerLeft');
    var nav = document.querySelector('.nf-nav');
    if (cfg.DockSidebar || isTv() || !api() || !left) {
      if (nav) {
        nav.remove();
      }
      return;
    }
    if (!viewsCache) {
      loadViews();
      return;
    }
    if (nav && nav.parentNode === left && nav.getAttribute('data-user') === viewsUser
      && (!stack || nav.previousElementSibling === stack)) {
      return;
    }
    if (nav) {
      nav.remove();
    }
    nav = el('nav', 'nf-nav');
    nav.setAttribute('aria-label', t('libraries'));
    nav.setAttribute('data-user', viewsUser);
    function link(href, label, key) {
      var a = el('a', 'nf-nav-link', label);
      a.href = href;
      a.setAttribute('data-key', key);
      nav.appendChild(a);
    }
    link('#/home', t('home'), 'home');
    var views = viewsCache.views;
    var order = ['tvshows', 'movies'];
    order.forEach(function (ct) {
      views.filter(function (v) {
        return v.CollectionType === ct;
      }).forEach(function (v) {
        link(viewHref(v), v.Name, v.Id);
      });
    });
    link('#/home?tab=1', t('myList'), 'favorites');
    views.filter(function (v) {
      return order.indexOf(v.CollectionType) < 0;
    }).forEach(function (v) {
      link(viewHref(v), v.Name, v.Id);
    });
    var title = stack || left.querySelector(':scope > .pageTitle');
    if (title) {
      title.insertAdjacentElement('afterend', nav);
    } else {
      left.appendChild(nav);
    }
    markActive();
  }

  function onScrollChrome() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    var sc = document.querySelector('.page:not(.hide) .scrollY, .mainAnimatedPage:not(.hide).scrollY');
    if (sc && sc.scrollTop > y) {
      y = sc.scrollTop;
    }
    root.classList.toggle('nf-scrolled', y > 8);
  }
  window.addEventListener('scroll', onScrollChrome, { passive: true, capture: true });

  function headerHeight() {
    var h = document.querySelector('.MuiAppBar-root .MuiToolbar-root') || document.querySelector('.skinHeader');
    var px = h ? Math.round(h.getBoundingClientRect().height) : 0;
    if (px > 0) {
      root.style.setProperty('--amb-top-px', px + 'px');
    }
  }

  function updateChrome() {
    var r = route();
    var playing = !!document.querySelector('.videoPlayerContainer:not(.hide)');
    var ownDrawer = !!document.querySelector('.MuiDrawer-docked');
    var loggedIn = !!api();
    if (!loggedIn) {
      viewsCache = null;
      viewsUser = null;
    }
    document.body.classList.toggle('amb-nodock', !loggedIn || playing || ownDrawer || isTv() || noDockRoutes.test(r));
    document.body.classList.toggle('amb-login', loginRoutes.test(r));
    if (loggedIn && !noDockRoutes.test(r)) {
      buildSidebar();
      buildTopNav();
      headerHeight();
    }
    markActive();
    onScrollChrome();
  }

  /* =======================================================================
     Header search
     ======================================================================= */

  function ensureSearch() {
    if (!cfg.ShowSearchBox || isTv()) {
      var old = document.querySelector('.amb-search');
      if (old) {
        old.remove();
      }
      root.classList.remove('amb-has-search');
      return;
    }
    var mui = document.querySelector('.MuiAppBar-root .MuiToolbar-root');
    var host = mui || document.querySelector('.skinHeader .headerLeft');
    if (!host || !api()) {
      return;
    }
    var nativeIcon = document.querySelector('.MuiAppBar-root [data-testid="SearchIcon"]');
    var nativeBtn = nativeIcon && nativeIcon.closest('a,button');
    if (nativeBtn) {
      nativeBtn.classList.add('amb-search-native');
    }
    var box = document.querySelector('.amb-search');
    if (!box) {
      box = el('label', 'amb-search');
      var input = el('input');
      input.type = 'search';
      input.placeholder = t('search');
      input.setAttribute('aria-label', t('search'));
      input.autocomplete = 'off';
      input.spellcheck = false;
      var timer = null;
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          goSearch(input.value);
        } else if (e.key === 'Escape') {
          input.value = '';
          input.blur();
        }
      });
      input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (input.value.trim().length >= 2 || route() === '/search') {
            goSearch(input.value);
          }
        }, 250);
      });
      box.appendChild(icon('search'));
      box.appendChild(input);
    }
    var anchorOk = function (n) {
      return n && (n.classList.contains('nf-nav') || (n.classList.contains('MuiStack-root') && !mui.querySelector(':scope > .nf-nav')));
    };
    if (box.parentNode !== host || (mui && !anchorOk(box.previousElementSibling))) {
      var stack = mui && (mui.querySelector(':scope > .nf-nav') || mui.querySelector(':scope > .MuiStack-root'));
      if (stack) {
        stack.insertAdjacentElement('afterend', box);
      } else {
        host.appendChild(box);
      }
    }
    root.classList.add('amb-has-search');
    var i = box.querySelector('input');
    if (document.activeElement !== i) {
      i.value = route() === '/search' ? (hashParams().get('query') || '') : '';
    }
  }

  function goSearch(q) {
    q = (q || '').trim();
    var target = '#/search' + (q ? '?query=' + encodeURIComponent(q) : '');
    if (location.hash !== target) {
      location.hash = target;
    }
  }

  /* =======================================================================
     Home: spotlight
     ======================================================================= */

  var hero = { timer: null, node: null, slides: [], current: 0, trailerTimer: null };

  function activeHomeTab() {
    var page = document.querySelector('.homePage:not(.hide)');
    if (!page || page.offsetParent === null) {
      return null;
    }
    var tab = page.querySelector('.tabContent.is-active') || page;
    var sections = tab.querySelector('.homeSectionsContainer');
    return sections ? { page: page, tab: tab, sections: sections } : null;
  }

  function stopHero() {
    clearInterval(hero.timer);
    clearTimeout(hero.trailerTimer);
    hero.timer = null;
    hero.trailerTimer = null;
  }

  function ensureHome() {
    var ctx = activeHomeTab();
    if (!ctx || !api() || hashParams().get('tab') === '1') {
      stopHero();
      return;
    }
    var heroHere = cfg.ShowHero && !(isPhone() && !cfg.HeroOnPhone);
    ctx.page.classList.toggle('amb-with-hero', heroHere);
    if (heroHere && !ctx.tab.querySelector('.amb-hero')) {
      var node = el('section', 'amb-hero amb-skeleton');
      node.setAttribute('aria-roledescription', 'carousel');
      node.setAttribute('aria-label', t('featured'));
      ctx.sections.parentNode.insertBefore(node, ctx.sections);
      ctx.page.classList.add('amb-with-hero');
      loadHero(node);
    }
    if (cfg.ShowTop10 && !ctx.tab.querySelector('.amb-top10')) {
      var row = el('section', 'amb-top10');
      row.hidden = true;
      ctx.sections.parentNode.insertBefore(row, ctx.sections);
      loadTop10(row);
    }
    if (hero.node && hero.node.isConnected && !hero.timer && hero.slides.length > 1 && !hero.node.classList.contains('is-paused')) {
      restartHero();
    }
  }

  function heroQuery() {
    var q = {
      IncludeItemTypes: 'Movie,Series',
      Recursive: true,
      Limit: Math.max(1, Math.min(20, cfg.HeroItemCount | 0 || 8)),
      ImageTypes: 'Backdrop',
      HasOverview: true,
      Fields: 'Overview,Genres,OfficialRating,CommunityRating,RunTimeTicks,ProductionYear,ChildCount,UserData,RemoteTrailers,DateCreated',
      EnableImageTypes: 'Backdrop,Logo,Primary,Thumb',
      EnableTotalRecordCount: false
    };
    if (cfg.HeroSource === 'Random') {
      q.SortBy = 'Random';
    } else if (cfg.HeroSource === 'Unwatched') {
      q.SortBy = 'Random';
      q.IsPlayed = false;
    } else {
      q.SortBy = 'DateCreated,SortName';
      q.SortOrder = 'Descending';
    }
    return q;
  }

  function loadHero(node) {
    var client = api();
    client.getItems(client.getCurrentUserId(), heroQuery()).then(function (res) {
      var items = (res && res.Items) || [];
      node.classList.remove('amb-skeleton');
      if (!items.length) {
        node.remove();
        var ctx = activeHomeTab();
        if (ctx) {
          ctx.page.classList.remove('amb-with-hero');
        }
        return;
      }
      renderHero(node, items);
    }).catch(function () {
      node.remove();
    });
  }

  function youtubeId(item) {
    var list = item.RemoteTrailers || [];
    for (var i = 0; i < list.length; i++) {
      var m = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/.exec(list[i].Url || '');
      if (m) {
        return m[1];
      }
    }
    return null;
  }

  function trailersAllowed() {
    return cfg.HeroTrailers && !isTv() && !isPhone() && !reducedMotion && finePointer
      && !(navigator.connection && navigator.connection.saveData);
  }

  function renderHero(node, items) {
    stopHero();
    hero.node = node;
    hero.slides = [];
    hero.current = 0;
    items.forEach(function (item) {
      var s = el('div', 'amb-hero-slide');
      s.setAttribute('role', 'group');
      s.setAttribute('aria-label', item.Name);
      var bg = el('div', 'amb-hero-bg');
      var url = backdropOf(item, 1920);
      if (url) {
        s.setAttribute('data-bg', url);
      }
      s.appendChild(bg);
      s.appendChild(el('div', 'amb-hero-shade'));

      var body = el('div', 'amb-hero-body');
      var logo = logoOf(item, 800);
      if (logo) {
        var l = el('img', 'amb-hero-logo');
        l.alt = item.Name;
        l.src = logo;
        l.decoding = 'async';
        body.appendChild(l);
      } else {
        body.appendChild(el('h2', 'amb-hero-title', item.Name));
      }
      body.appendChild(metaLine(item, { genres: true }));
      body.appendChild(el('p', 'amb-hero-overview', item.Overview || ''));

      var actions = el('div', 'amb-hero-actions');
      var resumable = item.UserData && item.UserData.PlaybackPositionTicks > 0;
      var play = el('button', 'amb-btn amb-btn-primary focusable');
      play.type = 'button';
      play.appendChild(icon('play_arrow'));
      play.appendChild(document.createTextNode(resumable ? t('resume') : t('play')));
      play.addEventListener('click', function () {
        playVia(item);
      });
      var info = el('a', 'amb-btn amb-btn-ghost focusable');
      info.href = detailsHref(item);
      info.appendChild(icon('info_outline'));
      info.appendChild(document.createTextNode(t('more')));
      actions.appendChild(play);
      actions.appendChild(info);
      if (cfg.MyListButton !== false) {
        actions.appendChild(myListButton(item, 'amb-icon-btn amb-hero-list focusable'));
      }
      body.appendChild(actions);
      s.appendChild(body);

      s._item = item;
      s._yt = youtubeId(item);
      node.appendChild(s);
      hero.slides.push(s);
    });

    var side = el('div', 'amb-hero-side');
    var mute = el('button', 'amb-icon-btn amb-hero-mute');
    mute.type = 'button';
    mute.setAttribute('aria-label', t('mute'));
    mute.appendChild(icon('volume_off'));
    mute.addEventListener('click', function () {
      var on = mute.getAttribute('aria-pressed') === 'true';
      mute.setAttribute('aria-pressed', on ? 'false' : 'true');
      mute.setAttribute('aria-label', on ? t('mute') : t('unmute'));
      mute.querySelector('.material-icons').className = 'material-icons ' + (on ? 'volume_off' : 'volume_up');
      var frame = node.querySelector('.amb-hero-slide.is-active iframe');
      ytCommand(frame, on ? 'mute' : 'unMute');
    });
    side.appendChild(mute);
    hero.mute = mute;
    var rating = el('span', 'nf-maturity');
    side.appendChild(rating);
    hero.rating = rating;

    var dots = el('div', 'amb-hero-dots');
    if (items.length > 1) {
      hero.slides.forEach(function (s, i) {
        var d = el('button');
        d.type = 'button';
        d.setAttribute('aria-label', s._item.Name);
        d.addEventListener('click', function () {
          showSlide(i);
          restartHero();
        });
        dots.appendChild(d);
      });
    }
    side.appendChild(dots);
    node.appendChild(side);
    hero.dots = dots;

    node.addEventListener('mouseenter', function () {
      node.classList.add('is-paused');
      stopHero();
    });
    node.addEventListener('mouseleave', function () {
      if (node.contains(document.activeElement) && isTv()) {
        return;
      }
      node.classList.remove('is-paused');
      restartHero();
    });
    // Remote or keyboard focus inside the spotlight holds the slide.
    node.addEventListener('focusin', function () {
      node.classList.add('is-paused');
      stopHero();
    });
    node.addEventListener('focusout', function (e) {
      if (e.relatedTarget && node.contains(e.relatedTarget)) {
        return;
      }
      node.classList.remove('is-paused');
      restartHero();
    });
    showSlide(0);
    restartHero();

    // TV remotes: the web client focused the first row before the spotlight
    // existed; start on the spotlight's Play button instead.
    if (isTv()) {
      var act = document.activeElement;
      if (!act || act === document.body || (act.closest && act.closest('.homeSectionsContainer'))) {
        var first = node.querySelector('.amb-hero-slide.is-active .amb-btn-primary');
        if (first) {
          first.focus({ preventScroll: true });
          var scroller = node.closest('.scrollY') || document.scrollingElement;
          if (scroller) {
            scroller.scrollTop = 0;
          }
          window.scrollTo(0, 0);
        }
      }
    }
  }

  function ytCommand(frame, func) {
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: [] }), '*');
    }
  }

  function showSlide(i) {
    var slides = hero.slides;
    if (!slides.length) {
      return;
    }
    var focused = document.activeElement;
    var focusIndex = -1;
    if (focused && hero.node && hero.node.contains(focused)) {
      focusIndex = Array.prototype.indexOf.call(focused.parentNode.children, focused);
    }
    hero.current = (i + slides.length) % slides.length;
    clearTimeout(hero.trailerTimer);
    slides.forEach(function (s, k) {
      var active = k === hero.current;
      var next = k === (hero.current + 1) % slides.length;
      if ((active || next) && s.getAttribute('data-bg')) {
        s.querySelector('.amb-hero-bg').style.backgroundImage = 'url("' + s.getAttribute('data-bg') + '")';
        s.removeAttribute('data-bg');
      }
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
      s.querySelectorAll('a,button').forEach(function (b) {
        b.tabIndex = active ? 0 : -1;
        // The TV focus manager only walks elements with this class.
        b.classList.toggle('focusable', active);
      });
      if (!active) {
        var f = s.querySelector('iframe');
        if (f) {
          f.remove();
        }
        s.classList.remove('is-trailer');
      }
    });
    if (hero.dots) {
      Array.prototype.forEach.call(hero.dots.children, function (d, k) {
        d.classList.toggle('is-active', k === hero.current);
        d.setAttribute('aria-current', k === hero.current ? 'true' : 'false');
        // restart the progress animation
        d.style.animation = 'none';
        void d.offsetWidth;
        d.style.animation = '';
      });
    }
    var slide = slides[hero.current];
    if (hero.rating) {
      hero.rating.textContent = slide._item.OfficialRating || '';
      hero.rating.hidden = !slide._item.OfficialRating;
    }
    if (focusIndex >= 0 && focused.closest('.amb-hero-actions')) {
      var target = slide.querySelector('.amb-hero-actions').children[focusIndex];
      if (target) {
        target.focus({ preventScroll: true });
      }
    }
    hero.node.classList.toggle('has-trailer', false);
    if (slide._yt && trailersAllowed()) {
      hero.trailerTimer = setTimeout(function () {
        startTrailer(slide);
      }, 3000);
    }
  }

  function startTrailer(slide) {
    if (!slide.classList.contains('is-active') || !hero.node.isConnected || document.hidden) {
      return;
    }
    var muted = hero.mute.getAttribute('aria-pressed') !== 'true';
    var f = el('iframe', 'amb-hero-video');
    f.title = slide._item.Name;
    f.allow = 'autoplay; encrypted-media';
    f.setAttribute('tabindex', '-1');
    f.setAttribute('aria-hidden', 'true');
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = 'https://www.youtube-nocookie.com/embed/' + slide._yt
      + '?autoplay=1&mute=' + (muted ? 1 : 0) + '&controls=0&playsinline=1&loop=1&playlist=' + slide._yt
      + '&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    // Only reveal the video once YouTube reports it is really playing:
    // an error page, an age gate or a "confirm you're not a bot" screen
    // must never replace the artwork.
    f.addEventListener('load', function () {
      if (f.contentWindow) {
        f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'amberfin' }), '*');
      }
    });
    function onMessage(e) {
      if (e.source !== f.contentWindow || !/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) {
        return;
      }
      var data;
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch (err) {
        return;
      }
      var info = data && data.info;
      var playing = (info && (info.playerState === 1 || info.currentTime > 0.3)) || (data && data.event === 'onStateChange' && data.info === 1);
      if (playing && f.isConnected) {
        slide.classList.add('is-trailer');
        hero.node.classList.add('has-trailer');
        window.removeEventListener('message', onMessage);
      }
    }
    window.addEventListener('message', onMessage);
    setTimeout(function () {
      // No playback after 8 s: drop the frame, keep the artwork.
      if (!slide.classList.contains('is-trailer')) {
        window.removeEventListener('message', onMessage);
        f.remove();
        if (slide.classList.contains('is-active')) {
          hero.node.classList.remove('has-trailer');
          restartHero();
        }
      }
    }, 8000);
    slide.insertBefore(f, slide.querySelector('.amb-hero-shade'));
    // Let the trailer play: hold the carousel for 40 s, then move on.
    stopHero();
    hero.trailerTimer = setTimeout(function () {
      if (!hero.node.classList.contains('is-paused')) {
        showSlide(hero.current + 1);
        restartHero();
      }
    }, 40000);
  }

  function restartHero() {
    clearInterval(hero.timer);
    hero.timer = null;
    if (hero.slides.length > 1 && !(hero.node && hero.node.classList.contains('has-trailer'))) {
      hero.timer = setInterval(function () {
        if (!hero.node || !hero.node.isConnected) {
          stopHero();
          return;
        }
        if (!document.hidden) {
          showSlide(hero.current + 1);
        }
      }, Math.max(4, cfg.HeroIntervalSeconds | 0 || 9) * 1000);
    }
  }

  /* =======================================================================
     Home: Top 10
     ======================================================================= */

  function loadTop10(row) {
    var client = api();
    client.getItems(client.getCurrentUserId(), {
      IncludeItemTypes: 'Movie,Series',
      Recursive: true,
      Limit: 10,
      SortBy: 'PlayCount,CommunityRating,SortName',
      SortOrder: 'Descending',
      ImageTypes: 'Primary',
      Fields: 'PrimaryImageAspectRatio',
      EnableImageTypes: 'Primary',
      EnableTotalRecordCount: false
    }).then(function (res) {
      var items = (res && res.Items) || [];
      if (items.length < 5) {
        row.remove();
        return;
      }
      row.appendChild(el('h2', 'amb-top10-title', t('top10', serverName())));
      var track = el('div', 'amb-top10-track');
      items.forEach(function (item, i) {
        var a = el('a', 'amb-top10-item focusable');
        a.href = detailsHref(item);
        a.setAttribute('aria-label', (i + 1) + '. ' + item.Name);
        a.setAttribute('data-id', item.Id);
        a.appendChild(el('span', 'amb-top10-num', String(i + 1)));
        var poster = el('span', 'amb-top10-poster');
        var url = imageUrl(item.Id, 'Primary', item.ImageTags && item.ImageTags.Primary, 300);
        if (url) {
          poster.style.backgroundImage = 'url("' + url + '")';
        }
        a.appendChild(poster);
        track.appendChild(a);
      });
      row.appendChild(track);
      row.hidden = false;
    }).catch(function () {
      row.remove();
    });
  }

  /* =======================================================================
     Cards: unwatched dot, time left on Continue Watching
     ======================================================================= */

  var pendingLeft = new Set();
  var leftTimer = null;

  function decorateCards() {
    var scope = document.querySelector('.page:not(.hide)');
    if (!scope) {
      return;
    }
    if (cfg.UnwatchedDots) {
      scope.querySelectorAll('.card[data-type="Movie"]:not(.amb-dec), .card[data-type="Episode"]:not(.amb-dec)').forEach(function (card) {
        card.classList.add('amb-dec');
        var ps = card.querySelector('[is="emby-playstatebutton"]');
        var hasProgress = card.querySelector('.itemProgressBar, .cardProgressBar');
        if (ps && ps.getAttribute('data-played') === 'false' && !hasProgress && !card.closest('.amb-login-card')) {
          var scal = card.querySelector('.cardScalable');
          if (scal) {
            scal.appendChild(el('span', 'amb-unwatched-dot'));
          }
        }
      });
    }
    scope.querySelectorAll('.card:not(.amb-left)').forEach(function (card) {
      if (!card.querySelector('.itemProgressBar, .cardProgressBar')) {
        return;
      }
      card.classList.add('amb-left');
      var id = card.getAttribute('data-id');
      if (id) {
        pendingLeft.add(id);
      }
    });
    if (pendingLeft.size && !leftTimer) {
      leftTimer = setTimeout(flushLeft, 120);
    }
  }

  function flushLeft() {
    leftTimer = null;
    var ids = Array.from(pendingLeft);
    pendingLeft.clear();
    var client = api();
    if (!client || !ids.length) {
      return;
    }
    client.getItems(client.getCurrentUserId(), { Ids: ids.join(','), Fields: 'UserData', EnableImageTypes: 'Primary', EnableTotalRecordCount: false }).then(function (res) {
      ((res && res.Items) || []).forEach(function (item) {
        var ud = item.UserData || {};
        if (!item.RunTimeTicks || !ud.PlaybackPositionTicks) {
          return;
        }
        var left = duration(item.RunTimeTicks - ud.PlaybackPositionTicks);
        if (!left) {
          return;
        }
        document.querySelectorAll('.card.amb-left[data-id="' + item.Id + '"]').forEach(function (card) {
          if (card.querySelector('.amb-time-left')) {
            return;
          }
          var texts = card.querySelectorAll('.cardText');
          var host = texts[texts.length - 1];
          if (host) {
            var span = el('div', 'cardText cardText-secondary amb-time-left', t('left', left));
            host.insertAdjacentElement('afterend', span);
          }
        });
      });
    }).catch(function () {
      /* decoration only */
    });
  }

  /* =======================================================================
     Hover preview card (desktop)
     ======================================================================= */

  var preview = { node: null, card: null, enterTimer: null, leaveTimer: null, id: null };
  var previewTypes = { Movie: 1, Series: 1, Episode: 1, Season: 1, BoxSet: 1, MusicVideo: 1, Video: 1 };

  function previewEnabled() {
    // The nf-preview module owns the hover card when it is loaded.
    if (window.Amberfin && window.Amberfin.hoverOwner) {
      return false;
    }
    return cfg.HoverPreview && finePointer && !isTv() && !isPhone();
  }

  function onCardOver(e) {
    if (!previewEnabled()) {
      return;
    }
    var card = e.target.closest && e.target.closest('.card[data-id], .amb-top10-item[data-id]');
    if (!card || card === preview.card || card.closest('.amb-preview, .itemDetailPage .detailImageContainer, .amb-login-card, .dialog')) {
      return;
    }
    var type = card.getAttribute('data-type');
    if (type && !previewTypes[type]) {
      return;
    }
    clearTimeout(preview.enterTimer);
    clearTimeout(preview.leaveTimer);
    preview.card = card;
    preview.enterTimer = setTimeout(function () {
      openPreview(card);
    }, preview.node && preview.node.classList.contains('is-open') ? 150 : 650);
  }

  function onCardOut(e) {
    if (!preview.card) {
      return;
    }
    var to = e.relatedTarget;
    if (to && (preview.card.contains(to) || (preview.node && preview.node.contains(to)))) {
      return;
    }
    clearTimeout(preview.enterTimer);
    preview.leaveTimer = setTimeout(closePreview, 120);
  }

  function closePreview() {
    clearTimeout(preview.enterTimer);
    preview.card = null;
    preview.id = null;
    if (preview.node) {
      preview.node.classList.remove('is-open');
    }
  }

  function ensurePreviewNode() {
    if (preview.node) {
      return preview.node;
    }
    var n = el('div', 'amb-preview');
    n.setAttribute('role', 'dialog');
    n.addEventListener('mouseleave', function (e) {
      if (preview.card && e.relatedTarget && preview.card.contains(e.relatedTarget)) {
        return;
      }
      preview.leaveTimer = setTimeout(closePreview, 120);
    });
    n.addEventListener('mouseenter', function () {
      clearTimeout(preview.leaveTimer);
    });
    document.body.appendChild(n);
    preview.node = n;
    return n;
  }

  function openPreview(card) {
    var id = card.getAttribute('data-id');
    if (!api() || !id || !card.isConnected) {
      return;
    }
    preview.id = id;
    getItem(id).then(function (item) {
      if (preview.id !== id || preview.card !== card || !card.isConnected) {
        return;
      }
      var n = ensurePreviewNode();
      n.textContent = '';
      n.setAttribute('aria-label', item.Name);

      var media = el('a', 'amb-preview-media');
      media.href = detailsHref(item);
      var bg = backdropOf(item, 720) || imageUrl(item.Id, 'Primary', item.ImageTags && item.ImageTags.Primary, 720);
      if (bg) {
        media.style.backgroundImage = 'url("' + bg + '")';
      }
      var logo = logoOf(item, 400);
      if (logo) {
        var l = el('img', 'amb-preview-logo');
        l.alt = '';
        l.src = logo;
        media.appendChild(l);
      }
      n.appendChild(media);

      var body = el('div', 'amb-preview-body');
      var actions = el('div', 'amb-preview-actions');
      var ud = item.UserData || {};
      var play = el('button', 'amb-btn amb-btn-primary');
      play.type = 'button';
      play.appendChild(icon('play_arrow'));
      play.appendChild(document.createTextNode(ud.PlaybackPositionTicks > 0 ? t('resume') : t('play')));
      play.addEventListener('click', function () {
        closePreview();
        playVia(item);
      });
      actions.appendChild(play);

      var watched = el('button', 'amb-icon-btn' + (ud.Played ? ' is-on' : ''));
      watched.type = 'button';
      watched.title = ud.Played ? t('unplayed') : t('played');
      watched.appendChild(icon(ud.Played ? 'check_circle' : 'check'));
      watched.addEventListener('click', function () {
        var c = api();
        var now = !watched.classList.contains('is-on');
        (now ? c.markPlayed(c.getCurrentUserId(), item.Id, new Date()) : c.markUnplayed(c.getCurrentUserId(), item.Id)).then(function () {
          itemCache.delete(item.Id);
          watched.classList.toggle('is-on', now);
          watched.title = now ? t('unplayed') : t('played');
          watched.querySelector('.material-icons').className = 'material-icons ' + (now ? 'check_circle' : 'check');
        });
      });
      actions.appendChild(watched);

      if (cfg.MyListButton !== false) {
        actions.appendChild(myListButton(item, 'amb-icon-btn'));
      }

      var more = el('a', 'amb-icon-btn');
      more.href = detailsHref(item);
      more.title = t('more');
      more.appendChild(icon('expand_more'));
      actions.appendChild(more);
      body.appendChild(actions);

      var title = item.Type === 'Episode' && item.SeriesName
        ? item.SeriesName + ' \u2022 ' + (item.ParentIndexNumber != null ? 'S' + item.ParentIndexNumber + ':' : '') + t('episode', item.IndexNumber || '') + ' ' + item.Name
        : item.Name;
      body.appendChild(el('h3', 'amb-preview-title', title));
      body.appendChild(metaLine(item));
      if (item.Overview) {
        body.appendChild(el('p', 'amb-preview-overview', item.Overview));
      }
      if (item.Genres && item.Genres.length) {
        body.appendChild(el('div', 'amb-preview-genres', item.Genres.slice(0, 4).join(' \u2022 ')));
      }
      n.appendChild(body);
      positionPreview(n, card);
      requestAnimationFrame(function () {
        n.classList.add('is-open');
      });
    }).catch(function () {
      /* no preview */
    });
  }

  function positionPreview(n, card) {
    var target = card.querySelector('.cardScalable, .amb-top10-poster') || card;
    var r = target.getBoundingClientRect();
    var w = 340;
    n.style.width = w + 'px';
    n.style.visibility = 'hidden';
    n.classList.add('is-measuring');
    var h = n.offsetHeight;
    n.classList.remove('is-measuring');
    n.style.visibility = '';
    var left = r.left + r.width / 2 - w / 2;
    var top = r.top + r.height / 2 - h / 2;
    var sidebar = document.body.classList.contains('amb-nodock') ? 0 : (document.querySelector('.amb-sidebar') ? document.querySelector('.amb-sidebar').getBoundingClientRect().right : 0);
    left = Math.max(sidebar + 12, Math.min(window.innerWidth - w - 12, left));
    top = Math.max(76, Math.min(window.innerHeight - h - 12, top));
    n.style.left = Math.round(left) + 'px';
    n.style.top = Math.round(top) + 'px';
    var ox = r.left + r.width / 2 - left;
    var oy = r.top + r.height / 2 - top;
    n.style.transformOrigin = Math.round(ox) + 'px ' + Math.round(oy) + 'px';
  }

  document.addEventListener('mouseover', onCardOver, true);
  document.addEventListener('mouseout', onCardOut, true);
  window.addEventListener('scroll', closePreview, true);
  window.addEventListener('blur', closePreview);

  /* =======================================================================
     Details page
     ======================================================================= */

  function ensureDetails() {
    if (route() !== '/details') {
      return;
    }
    var page = document.querySelector('.itemDetailPage:not(.hide)');
    var client = api();
    var id = hashParams().get('id');
    if (!page || !client || !id) {
      return;
    }
    labelPlayButtons(page);
    if (page.getAttribute('data-amb-id') === id) {
      // The web client re-renders parts of the page after load: put our
      // nodes back if they were dropped.
      if (page._amb && page._amb.id === id) {
        placeDetailExtras(page, page._amb);
      }
      return;
    }
    page.setAttribute('data-amb-id', id);
    page.classList.remove('amb-has-logo', 'amb-has-parent-logo');
    page.querySelectorAll('.amb-detail-logo, .amb-detail-chips').forEach(function (n) {
      n.remove();
    });
    getItem(id).then(function (item) {
      if (page.getAttribute('data-amb-id') !== id) {
        return;
      }
      var band = page.querySelector('.itemBackdrop');
      if (band && getComputedStyle(band).backgroundImage === 'none') {
        var url = backdropOf(item, 1920);
        if (url) {
          band.style.backgroundImage = 'url("' + url + '")';
        }
      }
      page._amb = {
        id: id,
        logo: item.Type !== 'Episode' && item.Type !== 'Person' ? logoOf(item, 960) : null,
        name: item.Name,
        // Seasons inherit the series logo: keep their own "Season 1" title.
        logoClass: item.Type === 'Season' ? 'amb-has-parent-logo' : 'amb-has-logo',
        chips: qualityChips(item)
      };
      placeDetailExtras(page, page._amb);
      smartPlayLabel(page, item);
    }).catch(function () {
      /* keep stock */
    });
  }

  function placeDetailExtras(page, st) {
    var name = page.querySelector('.detailRibbon .nameContainer') || page.querySelector('.nameContainer');
    if (st.logo && name && !name.querySelector('.amb-detail-logo')) {
      var img = el('img', 'amb-detail-logo');
      img.alt = st.name;
      img.src = st.logo;
      img.addEventListener('load', function () {
        page.classList.add(st.logoClass || 'amb-has-logo');
      });
      img.addEventListener('error', function () {
        st.logo = null;
        img.remove();
        page.classList.remove('amb-has-logo', 'amb-has-parent-logo');
      });
      name.insertBefore(img, name.firstChild);
    }
    var misc = page.querySelector('.detailRibbon .itemMiscInfo-primary') || page.querySelector('.itemMiscInfo-primary');
    if (st.chips && misc && !page.querySelector('.amb-detail-chips')) {
      misc.insertAdjacentElement('afterend', st.chips.cloneNode(true));
    }
  }

  function qualityChips(item) {
    var src = item.MediaSources && item.MediaSources[0];
    if (!src || !src.MediaStreams) {
      return null;
    }
    var v = src.MediaStreams.filter(function (s) {
      return s.Type === 'Video';
    })[0];
    var a = src.MediaStreams.filter(function (s) {
      return s.Type === 'Audio';
    });
    var out = [];
    if (v) {
      var w = v.Width || 0;
      out.push(w >= 3200 ? '4K' : w >= 1900 ? 'HD' : w >= 1200 ? '720p' : 'SD');
      if (v.VideoRangeType && /DOVI/i.test(v.VideoRangeType)) {
        out.push('DOLBY VISION');
      } else if (v.VideoRange === 'HDR') {
        out.push('HDR');
      }
    }
    var best = a.reduce(function (m, s) {
      return (s.Channels || 0) > (m.Channels || 0) ? s : m;
    }, {});
    if (a.some(function (s) {
      return /atmos/i.test((s.Profile || '') + (s.DisplayTitle || ''));
    })) {
      out.push('ATMOS');
    } else if (best.Channels >= 8) {
      out.push('7.1');
    } else if (best.Channels >= 6) {
      out.push('5.1');
    }
    if (src.MediaStreams.some(function (s) {
      return s.Type === 'Subtitle';
    })) {
      out.push('CC');
    }
    if (!out.length) {
      return null;
    }
    var box = el('div', 'amb-detail-chips');
    out.forEach(function (c) {
      box.appendChild(el('span', 'amb-chip', c));
    });
    return box;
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

  function smartPlayLabel(page, item) {
    if (item.Type !== 'Series') {
      return;
    }
    var client = api();
    client.getJSON(client.getUrl('Shows/NextUp', {
      SeriesId: item.Id,
      UserId: client.getCurrentUserId(),
      Limit: 1,
      EnableTotalRecordCount: false,
      DisableFirstEpisode: false
    })).then(function (res) {
      var ep = res && res.Items && res.Items[0];
      if (!ep || page.getAttribute('data-amb-id') !== item.Id) {
        return;
      }
      var code = 'S' + (ep.ParentIndexNumber || 1) + ':' + t('episode', ep.IndexNumber || 1);
      var started = ep.UserData && ep.UserData.PlaybackPositionTicks > 0;
      page.querySelectorAll('.mainDetailButtons .btnPlay .amb-label, .mainDetailButtons .btnResume .amb-label').forEach(function (lbl) {
        lbl.textContent = (started ? t('resume') : t('play')) + ' ' + code;
      });
    }).catch(function () {
      /* keep the plain label */
    });
  }

  /* =======================================================================
     Sign-in page
     ======================================================================= */

  var loginBg = null;

  function ensureLogin() {
    var page = document.querySelector('#loginPage:not(.hide)');
    if (!page) {
      if (loginBg) {
        loginBg.remove();
        loginBg = null;
      }
      return;
    }
    var card = page.firstElementChild;
    if (card && !card.classList.contains('amb-login-card')) {
      card.classList.add('amb-login-card');
    }
    var visual = page.querySelector('.visualLoginForm');
    // Account tiles stay off unless the admin opts in: by default the page
    // always shows the username/password form.
    if (!cfg.ShowProfilePicker && visual && !visual.classList.contains('hide')) {
      var manual = page.querySelector('.btnManual');
      if (manual) {
        manual.click();
      }
    }
    document.body.classList.toggle('amb-no-profiles', !cfg.ShowProfilePicker);
    if (card) {
      card.classList.toggle('amb-login-profiles', !!(visual && !visual.classList.contains('hide')));
    }
    var vTitle = visual && visual.querySelector('h1');
    if (vTitle && !vTitle.classList.contains('amb-who')) {
      vTitle.classList.add('amb-who');
      vTitle.textContent = t('who');
    }
    // Profiles without a picture get a coloured tile with their initial,
    // like streaming services, instead of the grey person icon.
    var palette = ['#0071eb', '#e50914', '#2f9e44', '#8e4ec6', '#d6409f', '#12a594', '#c2410c', '#4b5563'];
    page.querySelectorAll('#divUsers .card:not(.amb-avatar)').forEach(function (u) {
      u.classList.add('amb-avatar');
      var iconNode = u.querySelector('.cardImageIcon');
      var box = u.querySelector('.cardImage, .cardImageContainer');
      var nameNode = u.querySelector('.cardText');
      var label = (nameNode && nameNode.textContent.trim()) || '?';
      if (iconNode && box) {
        var h = 0;
        for (var k = 0; k < label.length; k++) {
          h = (h * 31 + label.charCodeAt(k)) >>> 0;
        }
        box.style.backgroundColor = palette[h % palette.length];
        box.style.position = 'absolute';
        box.style.inset = '0';
        iconNode.remove();
        box.appendChild(el('span', 'amb-avatar-letter', label.charAt(0).toUpperCase()));
      }
    });
    var manualBtn = page.querySelector('.btnManual:not(.hide)');
    if (manualBtn && !manualBtn.classList.contains('amb-manual')) {
      manualBtn.classList.add('amb-manual');
      var span = manualBtn.querySelector('span');
      if (span) {
        span.textContent = t('manual');
      }
    }
    if (card && !card.querySelector('.amb-login-brand')) {
      var brand = el('div', 'amb-login-brand');
      var name = el('span', 'amb-login-name', '');
      brand.appendChild(name);
      card.insertBefore(brand, card.firstChild);
      fetch(base + 'System/Info/Public').then(function (r) {
        return r.ok ? r.json() : {};
      }).then(function (info) {
        name.textContent = (info && info.ServerName) || 'Jellyfin';
      }).catch(function () {
        name.textContent = 'Jellyfin';
      });
    }
    var mode = loginMode();
    document.body.classList.toggle('amb-login-own-bg', mode !== 'Jellyfin');
    enhanceLoginForm(page);
    if (!loginBg && mode !== 'Jellyfin') {
      loginBg = el('div', 'amb-login-bg');
      loginBg.setAttribute('aria-hidden', 'true');
      document.body.appendChild(loginBg);
      if (mode === 'PosterWall') {
        fetch(base + 'Amberfin/LoginBackdrops').then(function (r) {
          return r.ok ? r.json() : [];
        }).then(function (ids) {
          if (loginBg && ids && ids.length) {
            buildPosterWall(loginBg, ids);
          }
        }).catch(function () {
          /* plain background */
        });
      }
    }
  }

  function loginMode() {
    var m = cfg.LoginBackground;
    if (m === 'PosterWall' || m === 'Plain' || m === 'Jellyfin') {
      return m;
    }
    return cfg.LoginBackdrops ? 'PosterWall' : 'Jellyfin';
  }

  function safeUrl(u) {
    var raw = String(u || '').trim();
    // Absolute http(s) links only: an empty or relative value would resolve
    // against the page itself.
    if (!/^https?:\/\//i.test(raw)) {
      return null;
    }
    try {
      var url = new URL(raw);
      return /^https?:$/.test(url.protocol) ? url.href : null;
    } catch (e) {
      return null;
    }
  }

  /* Password field extras (show/hide, Caps Lock hint) and the optional
     external "Forgot password" link. Without a link set in the settings the
     web client's own reset flow runs untouched. */
  function enhanceLoginForm(page) {
    var pw = page.querySelector('#txtManualPassword');
    if (pw && !pw.parentNode.querySelector('.amb-pw-toggle')) {
      var holder = pw.parentNode;
      holder.classList.add('amb-pw-field');
      var toggle = el('button', 'amb-pw-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-label', t('showpw'));
      toggle.appendChild(icon('visibility'));
      toggle.addEventListener('click', function () {
        var show = pw.type === 'password';
        pw.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-label', show ? t('hidepw') : t('showpw'));
        toggle.querySelector('.material-icons').className = 'material-icons ' + (show ? 'visibility_off' : 'visibility');
        pw.focus();
      });
      holder.appendChild(toggle);
      var caps = el('div', 'amb-caps', t('caps'));
      caps.hidden = true;
      holder.appendChild(caps);
      var onKey = function (e) {
        if (e.getModifierState) {
          caps.hidden = !e.getModifierState('CapsLock');
        }
      };
      pw.addEventListener('keydown', onKey);
      pw.addEventListener('keyup', onKey);
      pw.addEventListener('blur', function () {
        caps.hidden = true;
      });
    }
    // Netflix heading: reuse the localized "Sign In" button label.
    var head = page.querySelector('.manualLoginForm .sectionTitle');
    var submitLabel = page.querySelector('.manualLoginForm .button-submit span');
    if (head && submitLabel && !head.classList.contains('amb-login-title') && submitLabel.textContent.trim()) {
      head.classList.add('amb-login-title');
      head.textContent = submitLabel.textContent.trim();
    }
    // A blank placeholder lets the CSS float the labels (:placeholder-shown).
    page.querySelectorAll('.manualLoginForm .emby-input').forEach(function (inp) {
      if (!inp.hasAttribute('placeholder')) {
        inp.setAttribute('placeholder', ' ');
        if (inp.parentNode) {
          inp.parentNode.classList.add('amb-float');
        }
      }
    });
    var forgot = page.querySelector('.btnForgotPassword');
    if (forgot && !forgot.classList.contains('amb-forgot')) {
      forgot.classList.add('amb-forgot');
      forgot.addEventListener('click', function (e) {
        var url = safeUrl(cfg.ForgotPasswordUrl);
        if (!url) {
          return;
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        window.open(url, '_blank', 'noopener');
      }, true);
    }
  }

  function buildPosterWall(host, ids) {
    var wall = el('div', 'amb-login-wall');
    var cells = Math.max(48, ids.length);
    var loaded = 0;
    for (var i = 0; i < cells; i++) {
      var id = ids[(i * 7) % ids.length];
      var s = el('span');
      s.style.backgroundImage = 'url("' + base + 'Items/' + encodeURIComponent(id) + '/Images/Primary?maxWidth=300&quality=80")';
      wall.appendChild(s);
    }
    host.insertBefore(wall, host.firstChild);
    var probe = new Image();
    probe.onload = probe.onerror = function () {
      loaded++;
      wall.classList.add('is-ready');
    };
    probe.src = base + 'Items/' + encodeURIComponent(ids[0]) + '/Images/Primary?maxWidth=300&quality=80';
  }

  /* =======================================================================
     Page transitions
     ======================================================================= */

  var lastPage = null;

  function animatePage() {
    if (reducedMotion) {
      return;
    }
    var page = document.querySelector('.mainAnimatedPage:not(.hide)');
    if (!page || page === lastPage) {
      return;
    }
    lastPage = page;
    page.classList.remove('amb-page-enter');
    void page.offsetWidth;
    page.classList.add('amb-page-enter');
    setTimeout(function () {
      page.classList.remove('amb-page-enter');
    }, 400);
  }

  /* =======================================================================
     Public API for feature modules (Web/modules/*.js)
     Modules call Amberfin.module(name, { run: fn, route: fn }) and read
     settings from Amberfin.cfg at run time (it changes once /Config loads).
     ======================================================================= */

  var modules = [];

  window.Amberfin = {
    version: 2,
    base: base,
    get cfg() {
      return cfg;
    },
    api: api,
    el: el,
    icon: icon,
    t: t,
    addStrings: function (table) {
      Object.keys(table).forEach(function (l) {
        strings[l] = Object.assign(strings[l] || {}, table[l]);
      });
    },
    lang: lang,
    route: route,
    hashParams: hashParams,
    isTv: isTv,
    isPhone: isPhone,
    isMouse: function () {
      return finePointer;
    },
    reducedMotion: reducedMotion,
    duration: duration,
    imageUrl: imageUrl,
    backdropOf: backdropOf,
    logoOf: logoOf,
    detailsHref: detailsHref,
    serverName: serverName,
    metaLine: metaLine,
    getItem: getItem,
    forgetItem: function (id) {
      itemCache.delete(id);
    },
    playVia: playVia,
    schedule: function () {
      schedule();
    },
    module: function (name, def) {
      if (modules.some(function (m) {
        return m.name === name;
      })) {
        return;
      }
      def.name = name;
      modules.push(def);
      schedule();
    }
  };

  function runModules(changedRoute) {
    modules.forEach(function (m) {
      try {
        if (changedRoute && m.route) {
          m.route(route());
        }
        if (m.run) {
          m.run(route());
        }
      } catch (e) {
        if (window.console) {
          console.warn('Amberfin module ' + m.name + ':', e);
        }
      }
    });
  }

  /* =======================================================================
     Wiring
     ======================================================================= */

  var scheduled = false;
  var lastHash = null;

  function schedule() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    requestAnimationFrame(run);
  }

  function run() {
    scheduled = false;
    var changedRoute = false;
    try {
      if (location.hash !== lastHash) {
        lastHash = location.hash;
        changedRoute = true;
        closePreview();
      }
      updateChrome();
      ensureSearch();
      if (/^\/home/.test(route())) {
        ensureHome();
      } else {
        stopHero();
      }
      ensureDetails();
      ensureLogin();
      decorateCards();
      animatePage();
      maybeAutoplay();
    } catch (e) {
      if (window.console) {
        console.warn('Amberfin:', e);
      }
    }
    runModules(changedRoute);
  }

  document.addEventListener('viewshow', schedule, true);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopHero();
    }
    schedule();
  });

  /* The web client builds the header, the drawer and the rows lazily;
     a MutationObserver coalesced through requestAnimationFrame is enough. */
  var mo = new MutationObserver(schedule);
  function observe() {
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
      schedule();
    } else {
      document.addEventListener('DOMContentLoaded', observe);
    }
  }
  observe();
})();
