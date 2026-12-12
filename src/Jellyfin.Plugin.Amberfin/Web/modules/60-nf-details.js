/* Amberfin module: nf-details
   Item details page laid out like Netflix's preview modal, on a full page:
   16:9 backdrop fading into the page, logo, white Play and round buttons
   (the native ones, restyled, so they keep working), then a two-column
   block (meta + overview | Cast, Genres, Director) and a "More Like This"
   grid of cards. Native nodes are hidden, never removed. */
(function () {
  'use strict';
  var A = window.Amberfin;
  if (!A) {
    return;
  }

  A.addStrings({
    en: { nfdCast: 'Cast:', nfdGenres: 'Genres:', nfdDirector: 'Director:', nfdWriter: 'Writers:', nfdStudio: 'Studio:', nfdMore: 'More Like This', nfdMoreCast: 'more' },
    fr: { nfdCast: 'Distribution :', nfdGenres: 'Genres :', nfdDirector: 'R\u00e9alisation :', nfdWriter: 'Sc\u00e9nario :', nfdStudio: 'Studio :', nfdMore: 'Titres similaires', nfdMoreCast: 'plus' },
    de: { nfdCast: 'Besetzung:', nfdGenres: 'Genres:', nfdDirector: 'Regie:', nfdWriter: 'Drehbuch:', nfdStudio: 'Studio:', nfdMore: '\u00c4hnliche Titel', nfdMoreCast: 'mehr' },
    es: { nfdCast: 'Reparto:', nfdGenres: 'G\u00e9neros:', nfdDirector: 'Direcci\u00f3n:', nfdWriter: 'Guion:', nfdStudio: 'Estudio:', nfdMore: 'T\u00edtulos similares', nfdMoreCast: 'm\u00e1s' }
  });

  var TYPES = { Movie: 1, Series: 1, Video: 1, MusicVideo: 1, BoxSet: 1 };
  var CARD_FIELDS = 'Overview,ProductionYear,RunTimeTicks,OfficialRating,ChildCount,UserData,PrimaryImageAspectRatio';

  function activePage() {
    return document.querySelector('.itemDetailPage:not(.hide)');
  }

  function quality(item) {
    var src = item.MediaSources && item.MediaSources[0];
    var v = src && src.MediaStreams && src.MediaStreams.filter(function (s) {
      return s.Type === 'Video';
    })[0];
    if (!v || !v.Width) {
      return null;
    }
    return v.Width >= 3200 ? '4K' : v.Width >= 1200 ? 'HD' : null;
  }

  function runtime(item) {
    if (item.Type === 'Series') {
      var n = item.ChildCount;
      return n ? n + ' ' + (n > 1 ? A.t('seasons') : A.t('season')) : null;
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
    var q = withQuality && quality(item);
    if (q) {
      m.appendChild(A.el('span', 'amb-nf-hd', q));
    }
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
      if (i) {
        p.appendChild(document.createTextNode(', '));
      }
      p.appendChild(n);
    });
    return p;
  }

  function personHref(p, item) {
    return '#/details?id=' + p.Id + '&serverId=' + (item.ServerId || A.api().serverId());
  }

  function buildInfo(item) {
    var box = A.el('div', 'amb-nf-info');
    var left = A.el('div', 'amb-nf-left');
    left.appendChild(meta(item, true));
    if (item.Taglines && item.Taglines[0]) {
      left.appendChild(A.el('p', 'amb-nf-tagline', item.Taglines[0]));
    }
    if (item.Overview) {
      left.appendChild(A.el('p', 'amb-nf-overview', item.Overview));
    }
    box.appendChild(left);

    var right = A.el('div', 'amb-nf-right');
    var people = item.People || [];
    var cast = people.filter(function (p) {
      return p.Type === 'Actor';
    });
    if (cast.length) {
      var nodes = cast.slice(0, 4).map(function (p) {
        return link(p.Name, personHref(p, item));
      });
      if (cast.length > 4) {
        var more = A.el('a', 'amb-nf-link amb-nf-morecast', A.t('nfdMoreCast'));
        more.href = '#';
        more.addEventListener('click', function (e) {
          e.preventDefault();
          var sec = activePage() && activePage().querySelector('.personCard');
          if (sec) {
            sec.closest('.verticalSection').scrollIntoView({ behavior: A.reducedMotion ? 'auto' : 'smooth', block: 'center' });
          }
        });
        nodes.push(more);
      }
      right.appendChild(labelRow(A.t('nfdCast'), nodes));
    }
    if (item.Genres && item.Genres.length) {
      right.appendChild(labelRow(A.t('nfdGenres'), (item.GenreItems || item.Genres.map(function (g) {
        return { Name: g };
      })).slice(0, 4).map(function (g) {
        return g.Id ? link(g.Name, '#/list?genreId=' + g.Id + '&serverId=' + (item.ServerId || A.api().serverId())) : A.el('span', null, g.Name);
      })));
    }
    var dir = people.filter(function (p) {
      return p.Type === 'Director';
    });
    if (dir.length) {
      right.appendChild(labelRow(A.t('nfdDirector'), dir.slice(0, 3).map(function (p) {
        return link(p.Name, personHref(p, item));
      })));
    } else if (item.Studios && item.Studios.length) {
      right.appendChild(labelRow(A.t('nfdStudio'), item.Studios.slice(0, 2).map(function (s) {
        return A.el('span', null, s.Name);
      })));
    }
    box.appendChild(right);
    return box;
  }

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
      }).catch(function () {
        /* unchanged */
      });
    });
    return b;
  }

  function buildMore(items) {
    var sec = A.el('div', 'amb-nf-more');
    sec.appendChild(A.el('h2', 'amb-nf-h2', A.t('nfdMore')));
    var grid = A.el('div', 'amb-nf-grid');
    items.forEach(function (it) {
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
      var logo = A.logoOf(it, 300);
      if (logo) {
        var l = A.el('img', 'amb-nf-card-logo');
        l.alt = '';
        l.src = logo;
        l.loading = 'lazy';
        l.addEventListener('error', function () {
          l.replaceWith(A.el('span', 'amb-nf-card-name', it.Name));
        });
        img.appendChild(l);
      } else {
        img.appendChild(A.el('span', 'amb-nf-card-name', it.Name));
      }
      var rt = runtime(it);
      if (rt) {
        img.appendChild(A.el('span', 'amb-nf-card-rt', rt));
      }
      card.appendChild(img);

      var body = A.el('div', 'amb-nf-card-body');
      var top = A.el('div', 'amb-nf-card-top');
      var m = A.el('div', 'amb-nf-meta');
      if (it.OfficialRating) {
        m.appendChild(A.el('span', 'amb-nf-box', it.OfficialRating));
      }
      if (it.ProductionYear) {
        m.appendChild(A.el('span', 'amb-nf-year', String(it.ProductionYear)));
      }
      top.appendChild(m);
      top.appendChild(favButton(it));
      body.appendChild(top);
      if (it.Overview) {
        body.appendChild(A.el('p', 'amb-nf-card-ov', it.Overview));
      }
      card.appendChild(body);
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    return sec;
  }

  function place(page, s) {
    page.classList.add('amb-nf');
    var content = page.querySelector('.detailPagePrimaryContent');
    if (s.info && content && !content.querySelector('.amb-nf-info')) {
      content.insertBefore(s.info, content.firstChild);
    }
    var similar = page.querySelector('.similarContent');
    var simSec = similar && similar.closest('.verticalSection');
    if (s.more) {
      if (simSec) {
        simSec.classList.add('amb-nf-hidden');
      }
      var host = page.querySelector('.detailPageSecondaryContainer');
      if (host && !host.querySelector('.amb-nf-more')) {
        host.appendChild(s.more);
      }
    }
    var cast = page.querySelector('.personCard');
    var castSec = cast && cast.closest('.verticalSection');
    if (castSec) {
      castSec.classList.add('amb-nf-cast');
    }
  }

  function setup(page, id) {
    page.setAttribute('data-nf-id', id);
    page.classList.remove('amb-nf');
    page.querySelectorAll('.amb-nf-info, .amb-nf-more').forEach(function (n) {
      n.remove();
    });
    page.querySelectorAll('.amb-nf-hidden').forEach(function (n) {
      n.classList.remove('amb-nf-hidden');
    });
    page._nf = null;
    A.getItem(id).then(function (item) {
      if (page.getAttribute('data-nf-id') !== id || !TYPES[item.Type]) {
        return;
      }
      var s = { id: id, info: buildInfo(item), more: null };
      page._nf = s;
      page.classList.toggle('amb-nf-series', item.Type === 'Series');
      place(page, s);
      var c = A.api();
      return c.getSimilarItems(id, { userId: c.getCurrentUserId(), limit: 12, fields: CARD_FIELDS, EnableImageTypes: 'Primary,Backdrop,Thumb,Logo', ImageTypeLimit: 1 }).then(function (r) {
        if (page.getAttribute('data-nf-id') !== id || !r || !r.Items || !r.Items.length) {
          return;
        }
        s.more = buildMore(r.Items);
        place(page, s);
      });
    }).catch(function () {
      /* keep stock */
    });
  }

  A.module('nf-details', {
    run: function (route) {
      if (route !== '/details') {
        return;
      }
      var page = activePage();
      var id = A.hashParams().get('id');
      if (!page || !id || !A.api()) {
        return;
      }
      if (page.getAttribute('data-nf-id') !== id) {
        setup(page, id);
        return;
      }
      if (page._nf && page._nf.id === id) {
        place(page, page._nf);
      }
    }
  });
})();
