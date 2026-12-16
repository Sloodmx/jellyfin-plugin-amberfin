/* Jellyflix module: reco-warm
   Jellyfin Enhanced's Seerr "Recommendations" tab (a Custom Tabs page holding
   <div class="jellyfinenhanced recommendations">) is only built when the tab
   is opened: script bundle, discover API calls, rows, then TMDb posters.
   Jellyfin Enhanced fills ANY such div it finds, so once the home page is
   idle we add a hidden one off screen and let it build there. When the real
   tab container appears we move the finished content into it: the tab opens
   instantly, and filters, rows and the More info dialog keep working (the
   nodes and their listeners are moved, not copied). */
(function () {
  'use strict';
  var A = window.Jellyflix;
  if (!A) { return; }

  var HOLDER = 'amb-reco-pre';
  var SEL = '.jellyfinenhanced.recommendations';
  var started = false;
  var timer = null;

  function holder() { return document.getElementById(HOLDER); }

  function hasRecoTab() {
    /* Custom Tabs adds its buttons to the (hidden) stock toolbar */
    return !!document.querySelector('[id^="customTabButton_"]');
  }

  function prerender() {
    if (started || holder() || !window.JellyfinEnhanced || !hasRecoTab()) { return; }
    started = true;
    if (document.querySelector(SEL)) { return; } /* tab already built */
    var h = document.createElement('div');
    h.id = HOLDER;
    h.setAttribute('aria-hidden', 'true');
    h.inert = true;
    /* Off screen but laid out at the real size, so rows measure correctly. */
    h.style.cssText = 'position:fixed;left:-200vw;top:0;width:100vw;height:100vh;overflow:hidden;pointer-events:none;contain:strict';
    var box = document.createElement('div');
    box.className = 'jellyfinenhanced recommendations';
    h.appendChild(box);
    document.body.appendChild(h);
  }

  /* Real tab container showed up: hand it the prebuilt content. */
  function adopt() {
    var h = holder();
    if (!h) { return; }
    var pre = h.querySelector(SEL);
    var real = null;
    document.querySelectorAll(SEL).forEach(function (e) {
      if (!real && !h.contains(e)) { real = e; }
    });
    if (!real || !pre) { return; }
    if (!real.firstChild) {
      while (pre.firstChild) { real.appendChild(pre.firstChild); }
    }
    h.remove();
    if (A.schedule) { A.schedule(); }
  }

  function schedule() {
    if (started || timer) { return; }
    timer = setTimeout(function () {
      timer = null;
      var go = function () { if (/^\/home/.test(A.route())) { prerender(); } };
      if (window.requestIdleCallback) { window.requestIdleCallback(go, { timeout: 3000 }); } else { go(); }
    }, 2500);
  }

  A.module('reco-warm', {
    route: function () { schedule(); },
    run: function () {
      adopt();
      if (/^\/home/.test(A.route())) { schedule(); }
    }
  });
})();
