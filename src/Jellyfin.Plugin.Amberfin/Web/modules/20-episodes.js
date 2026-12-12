/* Amberfin module: episodes
   Netflix/Plex style episode rows on season pages, nicer season cards on
   series pages, optional spoiler blur of unwatched episodes. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) { return; }

  A.addStrings({
    en: { epLabel: 'Episode {0}', epSpecial: 'Special', epCount: '{0} episodes', epCount1: '1 episode', epLeft: '{0} left' },
    fr: { epLabel: 'Épisode {0}', epSpecial: 'Spécial', epCount: '{0} épisodes', epCount1: '1 épisode', epLeft: '{0} restant' },
    de: { epLabel: 'Folge {0}', epSpecial: 'Special', epCount: '{0} Folgen', epCount1: '1 Folge', epLeft: 'noch {0}' },
    es: { epLabel: 'Episodio {0}', epSpecial: 'Especial', epCount: '{0} episodios', epCount1: '1 episodio', epLeft: 'quedan {0}' }
  });

  var root = document.documentElement;
  var cache = {}; /* parentId -> { at: ms, map: {id: item}, pending: bool } */
  var TTL = 15000;

  function page() {
    return document.querySelector('.itemDetailPage:not(.hide)');
  }

  function fetchChildren(parentId, types) {
    var c = cache[parentId];
    if (c && (c.pending || Date.now() - c.at < TTL)) { return c; }
    var api = A.api();
    if (!api) { return null; }
    c = cache[parentId] = { at: Date.now(), map: c ? c.map : null, gen: c ? c.gen : 0, pending: true };
    try {
      api.getItems(api.getCurrentUserId(), {
        ParentId: parentId,
        IncludeItemTypes: types,
        Fields: 'UserData,PremiereDate,ChildCount,RecursiveItemCount,RunTimeTicks',
        EnableImages: false
      }).then(function (res) {
        var map = {};
        ((res && res.Items) || []).forEach(function (it) { map[it.Id] = it; });
        c.map = map;
        c.pending = false;
        c.at = Date.now();
        c.gen = (c.gen || 0) + 1;
        try { decorateAll(); } catch (e) { /* silent */ }
        if (A.schedule) { A.schedule(); }
      }, function () { c.pending = false; });
    } catch (e) { c.pending = false; }
    return c;
  }

  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d)) { return ''; }
      return d.toLocaleDateString(document.documentElement.lang || undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) { return ''; }
  }

  function isPlayedDom(row) {
    var b = row.querySelector('[data-played]');
    if (b) { return b.getAttribute('data-played') === 'true'; }
    return !!row.querySelector('.playedIndicator');
  }

  /* ---------- season page: episode rows ---------- */
  function decorateRow(row, item, gen) {
    var key = (item ? item.Id + ':' + gen : 'dom');
    var played = isPlayedDom(row);
    var ud = (item && item.UserData) || {};
    var pct = ud.PlayedPercentage || 0;
    if (!played && ud.Played) { played = true; }
    var inProgress = !played && (pct > 0 || (ud.PlaybackPositionTicks || 0) > 0);

    row.classList.add('amb-ep');
    row.classList.toggle('amb-ep-played', played);
    row.classList.toggle('amb-ep-progress', inProgress);
    row.classList.toggle('amb-ep-unwatched', !played && !inProgress && !!item);

    if (row.getAttribute('data-amb-ep') === key) { return; }
    row.setAttribute('data-amb-ep', key);

    var img = row.querySelector('.listItemImage');
    var body = row.querySelector('.listItemBody');
    if (!body) { return; }

    /* Episode N label */
    var label = body.querySelector('.amb-ep-label');
    if (!label) {
      label = A.el('div', 'amb-ep-label');
      body.insertBefore(label, body.firstChild);
    }
    var title = body.querySelector('.listItemBodyText:not(.secondary) bdi') || body.querySelector('.listItemBodyText bdi');
    if (item) {
      label.textContent = item.IndexNumber != null ? A.t('epLabel', item.IndexNumber) : A.t('epSpecial');
      if (title && item.Name) { title.textContent = item.Name; }
    } else if (title) {
      var m = /^(\d+)\.\s+(.*)$/.exec(title.textContent);
      if (m) { label.textContent = A.t('epLabel', m[1]); title.textContent = m[2]; }
    }
    if (title && title.parentNode) {
      title.parentNode.classList.add('amb-ep-title');
      /* Netflix: duration right-aligned on the title line */
      var dur = title.parentNode.querySelector('.amb-ep-dur');
      if (!dur) {
        dur = A.el('span', 'amb-ep-dur');
        title.parentNode.appendChild(dur);
      }
      dur.textContent = item && item.RunTimeTicks ? (A.duration(item.RunTimeTicks) || '') : '';
    }
    /* Netflix: large episode index left of the thumbnail */
    var num = row.querySelector('.amb-ep-num');
    if (!num && img && img.parentNode) {
      num = A.el('div', 'amb-ep-num');
      img.parentNode.insertBefore(num, img);
    }
    if (num) {
      var n = item ? item.IndexNumber : null;
      if (n == null) {
        var lm = /(\d+)/.exec(label.textContent || '');
        n = lm ? lm[1] : '';
      }
      num.textContent = n != null ? String(n) : '';
    }

    /* Air date in media info line */
    var info = body.querySelector('.listItemMediaInfo');
    if (!info && item && title && title.parentNode) {
      /* Mobile layout renders no media info line: build a small one. */
      info = A.el('div', 'secondary listItemMediaInfo listItemBodyText amb-ep-info');
      if (item.RunTimeTicks) { info.appendChild(A.el('div', 'mediaInfoItem', A.duration(item.RunTimeTicks))); }
      title.parentNode.parentNode.insertBefore(info, title.parentNode.nextSibling);
    }
    if (info && item && item.PremiereDate && !info.querySelector('.amb-ep-date')) {
      var ds = fmtDate(item.PremiereDate);
      if (ds) { info.appendChild(A.el('div', 'mediaInfoItem amb-ep-date', ds)); }
    }

    if (img) {
      img.classList.add('amb-ep-thumb');
      var bar = img.querySelector('.amb-ep-bar');
      if (inProgress && pct > 0) {
        if (!bar) {
          bar = A.el('div', 'amb-ep-bar');
          bar.appendChild(A.el('div', 'amb-ep-bar-fill'));
          img.appendChild(bar);
        }
        bar.firstChild.style.width = Math.max(2, Math.min(100, pct)) + '%';
      } else if (bar) {
        bar.parentNode.removeChild(bar);
      }
    }
  }

  function decorateSeason(p, seasonId) {
    var rows = p.querySelectorAll('#childrenContent .listItem[data-type="Episode"]');
    if (!rows.length) { return; }
    var c = fetchChildren(seasonId, 'Episode');
    var map = (c && c.map) || null;
    var gen = (c && c.gen) || 0;
    for (var i = 0; i < rows.length; i++) {
      var id = rows[i].getAttribute('data-id');
      decorateRow(rows[i], map ? map[id] : null, gen);
    }
  }

  /* ---------- series page: season cards ---------- */
  function decorateSeries(p, seriesId) {
    var cards = p.querySelectorAll('#childrenContent .card[data-type="Season"]');
    if (!cards.length) { return; }
    var c = fetchChildren(seriesId, 'Season');
    var map = (c && c.map) || null;
    var gen = (c && c.gen) || 0;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      card.classList.add('amb-season-card');
      var it = map && map[card.getAttribute('data-id')];
      if (!it || card.getAttribute('data-amb-season') === String(gen)) { continue; }
      card.setAttribute('data-amb-season', String(gen));
      var footer = card.querySelector('.cardFooter') || card.querySelector('.cardBox');
      if (!footer) { continue; }
      var n = it.ChildCount || it.RecursiveItemCount || 0;
      var unplayed = (it.UserData && it.UserData.UnplayedItemCount) || 0;
      var txt = n === 1 ? A.t('epCount1') : A.t('epCount', n);
      if (unplayed && unplayed < n) { txt += ' \u00b7 ' + A.t('epLeft', unplayed); }
      var sub = footer.querySelector('.amb-season-count');
      if (!sub) {
        sub = A.el('div', 'cardText cardTextCentered cardText-secondary amb-season-count');
        footer.appendChild(sub);
      }
      sub.textContent = n ? txt : '';
    }
  }

  function decorateAll() {
    if (!A.cfg.EpisodeList && !A.cfg.SpoilerBlur) { return; }
    if (A.route() !== '/details') { return; }
    var p = page();
    if (!p) { return; }
    var id = A.hashParams().get('id');
    if (!id) { return; }
    if (p.querySelector('#childrenContent .listItem[data-type="Episode"]')) {
      decorateSeason(p, id);
    } else if (A.cfg.EpisodeList && p.querySelector('#childrenContent .card[data-type="Season"]')) {
      decorateSeries(p, id);
    }
  }

  function applyClasses() {
    root.classList.toggle('amb-episodes', !!A.cfg.EpisodeList);
    root.classList.toggle('amb-spoiler', !!A.cfg.SpoilerBlur);
    root.classList.toggle('amb-spoiler-text', !!(A.cfg.SpoilerBlur && A.cfg.SpoilerBlurText));
  }

  A.module('episodes', {
    route: function () {
      applyClasses();
      /* Force a refresh of watched state after navigation (e.g. back from player). */
      Object.keys(cache).forEach(function (k) { if (!cache[k].pending) { cache[k].at = 0; } });
    },
    run: function () {
      applyClasses();
      try { decorateAll(); } catch (e) { /* silent */ }
    }
  });
})();
