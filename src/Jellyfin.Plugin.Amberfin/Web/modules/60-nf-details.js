/* Amberfin module: nf-details - StreamFlix detail page
   Full-bleed hero over the top, badge row, red progress bar, action row,
   two-column info block, audio/subtitle track pickers, similar titles. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) { return; }

  A.addStrings({
    en: { nfdCast: 'Cast:', nfdGenres: 'Genres:', nfdDirector: 'Director:',
          nfdWriter: 'Writers:', nfdStudio: 'Studio:', nfdMore: 'More Like This',
          nfdMoreCast: 'more', nfdAudio: 'Audio', nfdSubtitles: 'Subtitles',
          nfdRestantes: '{0} left', nfdTop10: 'TOP 10', nfdRank: '#{0} Today',
          nfdResume: 'Resume', nfdPlay: 'Play', nfdPlusInfos: 'More Info' },
    fr: { nfdCast: 'Distribution :', nfdGenres: 'Genres :',
          nfdDirector: 'R\u00e9alisation :', nfdWriter: 'Sc\u00e9nario :',
          nfdStudio: 'Studio :', nfdMore: 'Titres similaires',
          nfdMoreCast: 'plus', nfdAudio: 'Audio', nfdSubtitles: 'Sous-titres',
          nfdRestantes: '{0} restantes', nfdTop10: 'TOP 10',
          nfdRank: 'N\u00b0{0} aujourd\u2019hui', nfdResume: 'Reprendre',
          nfdPlay: 'Lecture', nfdPlusInfos: 'Plus d\u2019infos' },
    de: { nfdCast: 'Besetzung:', nfdGenres: 'Genres:',
          nfdDirector: 'Regie:', nfdWriter: 'Drehbuch:', nfdStudio: 'Studio:',
          nfdMore: '\u00c4hnliche Titel', nfdMoreCast: 'mehr',
          nfdAudio: 'Audio', nfdSubtitles: 'Untertitel',
          nfdRestantes: '{0} verbleiben', nfdTop10: 'TOP 10',
          nfdRank: 'Nr. {0} heute', nfdResume: 'Fortsetzen',
          nfdPlay: 'Wiedergabe', nfdPlusInfos: 'Mehr Infos' },
    es: { nfdCast: 'Reparto:', nfdGenres: 'G\u00e9neros:',
          nfdDirector: 'Direccion:', nfdWriter: 'Guion:', nfdStudio: 'Estudio:',
          nfdMore: 'Titulos similares', nfdMoreCast: 'mas',
          nfdAudio: 'Audio', nfdSubtitles: 'Subtitulos',
          nfdRestantes: 'quedan {0}', nfdTop10: 'TOP 10',
          nfdRank: 'N.\u00b0{0} hoy', nfdResume: 'Reanudar',
          nfdPlay: 'Reproducir', nfdPlusInfos: 'M\u00e1s info' }
  });

  var TYPES = { Movie: 1, Series: 1, Episode: 1, Video: 1, MusicVideo: 1, BoxSet: 1 };
  var CARD_FIELDS = 'Overview,ProductionYear,RunTimeTicks,OfficialRating,ChildCount,UserData,PrimaryImageAspectRatio';

  function activePage() {
    return document.querySelector('.itemDetailPage:not(.hide)');
  }

  /* ---- tech specs from MediaSources ---- */
  function techSpecs(item) {
    var src = item.MediaSources && item.MediaSources[0];
    if (!src) { return []; }
    var streams = src.MediaStreams || [];
    var video = streams.filter(function (s) { return s.Type === 'Video'; })[0];
    var audio = streams.filter(function (s) { return s.Type === 'Audio'; });
    var subs = streams.filter(function (s) { return s.Type === 'Subtitle'; });
    var out = [];

    /* match percentage */
    if (item.CriticRating) { out.push({ kind: 'pct', label: item.CriticRating + '%' }); }
    /* resolution */
    if (video) {
      var w = video.Width || 0;
      if (w >= 3200) { out.push({ kind: 'res', label: '4K' }); }
      else if (w >= 1900) { out.push({ kind: 'res', label: 'HD' }); }
    }
    /* HDR */
    if (video && (video.VideoRange === 'HDR' || video.VideoRangeType === 'HDR10' || video.VideoRangeType === 'DolbyVision' || video.VideoRangeType === 'HDR10+' || (video.Width && video.Width >= 3200))) {
      out.push({ kind: 'hdr', label: video.VideoRangeType || 'HDR' });
    }
    /* audio codec */
    audio.forEach(function (a) {
      var codec = (a.Codec || '').toUpperCase();
      if (codec && !/^AAC|MP3|VORBIS|FLAC|OPUS|PCM/i.test(codec)) { out.push({ kind: 'audio', label: codec }); }
      else if (codec === 'AAC') { out.push({ kind: 'audio', label: codec }); }
    });
    /* closed captions */
    if (subs.length) { out.push({ kind: 'cc', label: 'CC' }); }
    /* One badge per label (two AAC tracks show a single AAC). */
    var seen = {};
    return out.filter(function (b) {
      if (seen[b.label]) { return false; }
      seen[b.label] = 1;
      return true;
    });
  }

  /* ---- audio / subtitle tracks ---- */
  function audioTracks(item) {
    var src = item.MediaSources && item.MediaSources[0];
    if (!src) { return []; }
    return (src.MediaStreams || []).filter(function (s) { return s.Type === 'Audio'; });
  }

  function subtitleTracks(item) {
    var src = item.MediaSources && item.MediaSources[0];
    if (!src) { return []; }
    return (src.MediaStreams || []).filter(function (s) { return s.Type === 'Subtitle'; });
  }

  /* Clean labels: "AAC - Stereo - Default" -> "AAC - Stereo". */
  function cleanLabel(text) {
    return String(text || '')
      .replace(/\s*-\s*(Default|Par d\u00e9faut|D\u00e9faut|Standard|Predeterminado)\b/gi, '')
      .replace(/\s*\(UND\)/gi, '')
      .trim();
  }

  function trackName(track) {
    return cleanLabel(track.DisplayTitle || track.Title || (track.Language || '').toUpperCase() || (track.Codec || '').toUpperCase());
  }

  /* The pickers drive Jellyfin's own track selects, so the choice is what
     the Play button actually uses. kind: 'Audio' or 'Subtitles'. */
  function nativeSelect(kind) {
    var page = activePage();
    return page && page.querySelector('.trackSelections .select' + kind);
  }

  function optionsFor(kind, tracks) {
    var sel = nativeSelect(kind);
    if (sel && sel.options.length) {
      return Array.prototype.map.call(sel.options, function (o) {
        return { value: o.value, label: cleanLabel(o.text), selected: o.value === sel.value };
      });
    }
    return tracks.map(function (t, i) {
      return { value: String(t.Index), label: trackName(t), selected: i === 0 };
    });
  }

  function trackPicker(label, tracks, kind) {
    var wrap = A.el('div', 'amb-nf-track');
    var btn = A.el('button', 'amb-nf-track-btn focusable');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.appendChild(A.el('span', 'amb-nf-track-label', label));
    var val = A.el('span', 'amb-nf-track-val', '');
    btn.appendChild(val);
    btn.appendChild(A.icon('arrow_drop_down'));
    var menu = A.el('div', 'amb-nf-track-menu');
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;

    function current() {
      var opts = optionsFor(kind, tracks);
      var cur = opts.filter(function (o) { return o.selected; })[0] || opts[0];
      val.textContent = cur ? cur.label : '';
      wrap.classList.toggle('is-single', opts.length < 2);
      return opts;
    }

    function close() {
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }

    function fill(opts) {
      menu.textContent = '';
      opts.forEach(function (o) {
        var b = A.el('button', 'amb-nf-track-opt focusable' + (o.selected ? ' is-on' : ''));
        b.type = 'button';
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', o.selected ? 'true' : 'false');
        b.textContent = o.label;
        b.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var sel = nativeSelect(kind);
          if (sel) {
            sel.value = o.value;
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          }
          val.textContent = o.label;
          close();
          btn.focus();
        });
        menu.appendChild(b);
      });
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var opts = current();
      if (opts.length < 2) { return; }
      if (!menu.hidden) { close(); return; }
      fill(opts);
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var first = menu.querySelector('.is-on') || menu.firstChild;
      if (first) { first.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) { close(); }
    });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); btn.focus(); }
    });
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    current();
    // The native selects are filled after the page renders: refresh once.
    setTimeout(current, 1200);
    return wrap;
  }

  /* ---- metadata helpers ---- */
  function runtime(item) {
    if (item.Type === 'Series') {
      var n = item.ChildCount;
      return n ? n + ' ' + (n > 1 ? A.t('seasons') : A.t('season')).toLowerCase() : null;
    }
    return A.duration(item.RunTimeTicks);
  }

  function meta(item, withQuality) {
    var m = A.el('div', 'amb-nf-meta');
    if (item.ProductionYear) {
      m.appendChild(A.el('span', 'amb-nf-year', String(item.ProductionYear) + (item.Type === 'Series' && item.Status === 'Continuing' ? '\u2013' : '')));
    }
    if (item.OfficialRating) {
      m.appendChild(A.el('span', 'amb-nf-box', item.OfficialRating));
    }
    var rt = runtime(item);
    if (rt) {
      m.appendChild(A.el('span', 'amb-nf-rt', rt));
    }
    var specs = withQuality ? techSpecs(item) : [];
    specs.forEach(function (s) {
      m.appendChild(A.el('span', 'amb-nf-tech-badge amb-nf-tech-' + s.kind, s.label));
    });
    return m;
  }

  function link(text, href) {
    var a = A.el('a', 'amb-nf-link', text);
    a.href = href;
    return a;
  }

  function labelRow(label, nodes) {
    var p = A.el('div', 'amb-nf-row');
    p.appendChild(A.el('span', 'amb-nf-label', label + ' '));
    nodes.forEach(function (n, i) {
      if (i) { p.appendChild(document.createTextNode(', ')); }
      p.appendChild(n);
    });
    return p;
  }

  function personHref(p, item) {
    return '#/details?id=' + p.Id + '&serverId=' + (item.ServerId || A.api().serverId());
  }

  /* ---- hero badge row ---- */
  var top10Promise = null;

  function top10Ids() {
    if (!top10Promise) {
      var c = A.api();
      top10Promise = c.getItems(c.getCurrentUserId(), {
        IncludeItemTypes: 'Movie,Series',
        Recursive: true,
        Limit: 10,
        SortBy: 'PlayCount,CommunityRating,SortName',
        SortOrder: 'Descending',
        EnableImageTypes: 'None',
        EnableTotalRecordCount: false
      }).then(function (r) {
        return (r.Items || []).map(function (i) {
          return i.Id;
        });
      }).catch(function () {
        return [];
      });
    }
    return top10Promise;
  }

  function buildBadgeRow(item) {
    var row = A.el('div', 'amb-nf-badge-row');
    /* type badge */
    if (item.Type) {
      row.appendChild(A.el('span', 'amb-nf-type-badge', item.Type === 'Series' ? A.t('typeSeries') : item.Type === 'Episode' ? A.t('typeEpisode') : item.Type === 'BoxSet' ? A.t('typeCollection') : A.t('typeFilm')));
    }
    /* red TOP 10 badge and rank, only for the ten most watched titles */
    top10Ids().then(function (list) {
      var rank = list.indexOf(item.Id);
      if (rank < 0 || !row.isConnected) {
        return;
      }
      var badge = A.el('span', 'amb-nf-top10-badge', A.t('nfdTop10'));
      var label = A.el('span', 'amb-nf-rank', A.t('nfdRank', String(rank + 1)));
      row.insertBefore(label, row.children[1] || null);
      row.insertBefore(badge, label);
    });
    return row;
  }

  /* ---- hero progress bar ---- */
  function buildProgress(item) {
    var ud = item.UserData || {};
    if (!ud.PlaybackPositionTicks || ud.Played) { return null; }
    var pct = item.RunTimeTicks ? Math.min(100, ud.PlaybackPositionTicks / item.RunTimeTicks * 100) : 0;
    if (pct <= 0) { return null; }
    var wrap = A.el('div', 'amb-nf-progress');
    var bar = A.el('div', 'amb-nf-progress-bar');
    var fill = A.el('span');
    fill.style.width = pct.toFixed(1) + '%';
    bar.appendChild(fill);
    wrap.appendChild(bar);
    var rest = item.RunTimeTicks ? Math.ceil((item.RunTimeTicks - ud.PlaybackPositionTicks) / 600000000) : 0;
    if (rest > 0) {
      wrap.appendChild(A.el('span', 'amb-nf-progress-txt', A.t('nfdRestantes', rest + 'm')));
    }
    return wrap;
  }

  /* ---- hero info block ---- */
  function buildInfo(item) {
    var box = A.el('div', 'amb-nf-info');
    var left = A.el('div', 'amb-nf-main-col');

    /* badge row */
    left.appendChild(buildBadgeRow(item));

    /* progress bar */
    var prog = buildProgress(item);
    if (prog) { left.appendChild(prog); }

    /* meta + tech badges */
    left.appendChild(meta(item, true));

    /* tagline */
    if (item.Taglines && item.Taglines[0]) {
      left.appendChild(A.el('p', 'amb-nf-tagline', item.Taglines[0]));
    }
    /* synopsis */
    if (item.Overview) {
      left.appendChild(A.el('p', 'amb-nf-overview', item.Overview));
    }

    /* audio / subtitle track pickers */
    var audTracks = audioTracks(item);
    var subTracks = subtitleTracks(item);
    var tracksRow = A.el('div', 'amb-nf-tracks');
    if (audTracks.length) {
      tracksRow.appendChild(trackPicker(A.t('nfdAudio'), audTracks, 'Audio'));
    }
    if (subTracks.length) {
      tracksRow.appendChild(trackPicker(A.t('nfdSubtitles'), subTracks, 'Subtitles'));
    }
    if (tracksRow.children.length) { left.appendChild(tracksRow); }

    box.appendChild(left);

    /* right column: Cast, Genres, Director, Studio */
    var right = A.el('div', 'amb-nf-side-col');
    var people = item.People || [];
    var cast = people.filter(function (p) { return p.Type === 'Actor'; });
    if (cast.length) {
      var nodes = cast.slice(0, 4).map(function (p) { return link(p.Name, personHref(p, item)); });
      if (cast.length > 4) {
        var more = A.el('a', 'amb-nf-link amb-nf-morecast', A.t('nfdMoreCast'));
        more.href = '#';
        more.addEventListener('click', function (e) {
          e.preventDefault();
          var sec = activePage() && activePage().querySelector('.personCard');
          if (sec) { sec.closest('.verticalSection').scrollIntoView({ behavior: A.reducedMotion ? 'auto' : 'smooth', block: 'center' }); }
        });
        nodes.push(more);
      }
      right.appendChild(labelRow(A.t('nfdCast'), nodes));
    }
    if (item.Genres && item.Genres.length) {
      right.appendChild(labelRow(A.t('nfdGenres'), (item.GenreItems || item.Genres.map(function (g) { return { Name: g }; })).slice(0, 4).map(function (g) {
        return g.Id ? link(g.Name, '#/list?genreId=' + g.Id + '&serverId=' + (item.ServerId || A.api().serverId())) : A.el('span', null, g.Name);
      })));
    }
    var dir = people.filter(function (p) { return p.Type === 'Director'; });
    if (dir.length) {
      right.appendChild(labelRow(A.t('nfdDirector'), dir.slice(0, 3).map(function (p) { return link(p.Name, personHref(p, item)); })));
    }
    if (item.Studios && item.Studios.length) {
      right.appendChild(labelRow(A.t('nfdStudio'), item.Studios.slice(0, 2).map(function (s) { return A.el('span', null, s.Name); })));
    }
    box.appendChild(right);
    return box;
  }

  /* ---- fav button ---- */
  function favButton(it) {
    var on = !!(it.UserData && it.UserData.IsFavorite);
    var b = A.el('button', 'amb-nf-round');
    b.type = 'button';
    function paint() {
      b.title = on ? A.t('unlist') : A.t('list');
      b.setAttribute('aria-label', b.title);
      b.textContent = '';
      b.appendChild(A.icon(on ? 'check' : 'add'));
    }
    paint();
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var c = A.api();
      c.updateFavoriteStatus(c.getCurrentUserId(), it.Id, !on).then(function () {
        on = !on;
        A.forgetItem(it.Id);
        paint();
      }).catch(function () { /* unchanged */ });
    });
    return b;
  }

  /* ---- more like this cards ---- */
  function buildMore(items) {
    var sec = A.el('div', 'amb-nf-more');
    sec.appendChild(A.el('h2', 'amb-nf-h2', A.t('nfdMore')));
    var grid = A.el('div', 'amb-nf-grid');
    items.forEach(function (it, i) {
      var card = A.el('div', 'amb-nf-card');
      var img = A.el('a', 'amb-nf-card-img');
      img.href = A.detailsHref(it);
      img.setAttribute('aria-label', it.Name);
      var url = A.backdropOf(it, 480);
      if (url) {
        img.style.backgroundImage = 'url("' + url + '")';
      } else if (it.ImageTags && it.ImageTags.Primary) {
        img.style.backgroundImage = 'url("' + A.imageUrl(it.Id, 'Primary', it.ImageTags.Primary, 480) + '")';
        img.classList.add('is-poster');
      }
      /* red rank badge */
      var rank = A.el('span', 'amb-nf-card-rank', String(i + 1));
      img.appendChild(rank);
      /* logo or title */
      var logo = A.logoOf(it, 300);
      if (logo) {
        var l = A.el('img', 'amb-nf-card-logo');
        l.alt = ''; l.src = logo; l.loading = 'lazy';
        l.addEventListener('error', function () { l.replaceWith(A.el('span', 'amb-nf-card-name', it.Name)); });
        img.appendChild(l);
      } else {
        img.appendChild(A.el('span', 'amb-nf-card-name', it.Name));
      }
      var rt = runtime(it);
      if (rt) { img.appendChild(A.el('span', 'amb-nf-card-rt', rt)); }
      card.appendChild(img);

      var body = A.el('div', 'amb-nf-card-body');
      var top = A.el('div', 'amb-nf-card-top');
      var m = A.el('div', 'amb-nf-meta');
      if (it.OfficialRating) { m.appendChild(A.el('span', 'amb-nf-box', it.OfficialRating)); }
      if (it.ProductionYear) { m.appendChild(A.el('span', 'amb-nf-year', String(it.ProductionYear))); }
      top.appendChild(m);
      top.appendChild(favButton(it));
      body.appendChild(top);
      if (it.Overview) { body.appendChild(A.el('p', 'amb-nf-card-ov', it.Overview)); }
      card.appendChild(body);
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    return sec;
  }

  /* ---- place content on the page ---- */
  function place(page, s) {
    page.classList.add('amb-nf');
    var content = page.querySelector('.detailPagePrimaryContent');
    if (s.info && content && !content.querySelector('.amb-nf-info')) {
      content.insertBefore(s.info, content.firstChild);
    }
    /* StreamFlix order: badges sit above the title, over the artwork. */
    var badges = s.badges || (s.info && s.info.querySelector('.amb-nf-badge-row'));
    var name = page.querySelector('.nameContainer');
    if (badges && name && badges.nextElementSibling !== name) {
      s.badges = badges;
      badges.classList.add('amb-nf-badge-top');
      name.parentNode.insertBefore(badges, name);
    }
    var similar = page.querySelector('.similarContent');
    var simSec = similar && similar.closest('.verticalSection');
    if (s.more) {
      if (simSec) { simSec.classList.add('amb-nf-hidden'); }
      var host = page.querySelector('.detailPageSecondaryContainer');
      if (host && !host.querySelector('.amb-nf-more')) { host.appendChild(s.more); }
    }
    var cast = page.querySelector('.personCard');
    var castSec = cast && cast.closest('.verticalSection');
    if (castSec) { castSec.classList.add('amb-nf-cast'); }
  }

  function setup(page, id) {
    page.setAttribute('data-nf-id', id);
    page.classList.remove('amb-nf');
    page.querySelectorAll('.amb-nf-info, .amb-nf-more, .amb-nf-badge-top').forEach(function (n) { n.remove(); });
    page.querySelectorAll('.amb-nf-hidden').forEach(function (n) { n.classList.remove('amb-nf-hidden'); });
    page._nf = null;
    A.getItem(id).then(function (item) {
      if (page.getAttribute('data-nf-id') !== id || !TYPES[item.Type]) { return; }
      var s = { id: id, info: buildInfo(item), more: null };
      page._nf = s;
      page.classList.toggle('amb-nf-series', item.Type === 'Series');
      place(page, s);
      var c = A.api();
      return c.getSimilarItems(id, { userId: c.getCurrentUserId(), limit: 12, fields: CARD_FIELDS, EnableImageTypes: 'Primary,Backdrop,Thumb,Logo', ImageTypeLimit: 1 }).then(function (r) {
        if (page.getAttribute('data-nf-id') !== id || !r || !r.Items || !r.Items.length) { return; }
        s.more = buildMore(r.Items);
        place(page, s);
      });
    }).catch(function () { /* keep stock */ });
  }

  A.module('nf-details', {
    run: function (route) {
      if (route !== '/details') { return; }
      var page = activePage();
      var id = A.hashParams().get('id');
      if (!page || !id || !A.api()) { return; }
      if (page.getAttribute('data-nf-id') !== id) { setup(page, id); return; }
      if (page._nf && page._nf.id === id) { place(page, page._nf); }
    }
  });
})();
