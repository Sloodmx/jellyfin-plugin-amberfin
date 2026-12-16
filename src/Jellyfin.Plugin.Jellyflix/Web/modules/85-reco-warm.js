/* Jellyflix module: reco-warm
   Jellyfin Enhanced's Seerr "Recommendations" tab (a Custom Tabs page) only
   starts loading when it is opened: its script bundle, the discover API calls
   and then ~50 TMDb posters (w400 card backgrounds). Once the user is on the home page and the browser
   is idle, warm all three so the tab opens with its posters already cached.
   Runs at most once every 10 minutes (Jellyfin Enhanced's server cache TTL). */
(function () {
  'use strict';
  var A = window.Jellyflix;
  if (!A) { return; }

  var KEY = 'jellyflix-reco-warm';
  var EVERY = 10 * 60 * 1000;
  var POSTERS = 12; /* per row: what fits on screen */
  var ROWS = ['trending', 'movies', 'tv'];
  var timer = null;
  var running = false;

  function jeVersion() {
    var s = document.querySelector('script[src*="/JellyfinEnhanced/"]');
    var m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src'));
    return m ? m[1] : null;
  }

  function hasRecoTab() {
    /* Custom Tabs mirrors its buttons into the hidden stock toolbar */
    return !!document.querySelector('[id^="customTabButton_"]');
  }

  function due() {
    var last = 0;
    try { last = parseInt(sessionStorage.getItem(KEY), 10) || 0; } catch (e) { /* private mode */ }
    return Date.now() - last > EVERY;
  }

  function prefetch(href, as) {
    var l = document.createElement('link');
    l.rel = 'prefetch';
    if (as) { l.as = as; }
    l.href = href;
    document.head.appendChild(l);
  }

  function warm() {
    var api = A.api();
    var v = jeVersion();
    if (running || !api || !v || !hasRecoTab() || !due()) { return; }
    running = true;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) { /* ignore */ }
    prefetch(api.getUrl('JellyfinEnhanced/bundle.js', {
      g: 'seerr-styles,seerr,seerr-discovery,recommendations-entry,recommendations',
      v: v
    }).replace(/%2C/g, ','), 'script');
    var jobs = ROWS.map(function (row) {
      return api.ajax({ url: api.getUrl('JellyfinEnhanced/jellyseerr/discover/' + row, { page: 1 }), type: 'GET', dataType: 'json' })
        .then(function (r) {
          ((r && r.results) || []).slice(0, POSTERS).forEach(function (it) {
            if (!it.posterPath) { return; }
            var im = new Image();
            im.decoding = 'async';
            try { im.fetchPriority = 'low'; } catch (e) { /* old browsers */ }
            im.src = 'https://image.tmdb.org/t/p/w400' + it.posterPath;
          });
        }, function () { /* Seerr off or not configured: nothing to warm */ });
    });
    Promise.all(jobs).then(function () { running = false; }, function () { running = false; });
  }

  function schedule() {
    if (timer || !due()) { return; }
    timer = setTimeout(function () {
      timer = null;
      var go = function () { if (/^\/home/.test(A.route())) { warm(); } };
      if (window.requestIdleCallback) { window.requestIdleCallback(go, { timeout: 4000 }); } else { go(); }
    }, 4000);
  }

  A.module('reco-warm', {
    route: function () { schedule(); },
    run: function () { if (/^\/home/.test(A.route())) { schedule(); } }
  });
})();
