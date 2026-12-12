/* Amberfin ambient colour: samples the dominant colour of the artwork on
   screen (spotlight slide, details backdrop) and tints the page with it, like
   Plex's artwork-derived backgrounds and Apple TV's colour washes. Images are
   served by the Jellyfin server itself (same origin), so the canvas can read
   them. */
(function () {
  'use strict';

  var A = window.Amberfin;
  if (!A) {
    return;
  }

  var root = document.documentElement;
  var cache = new Map();
  var canvas = null;
  var current = null;
  var lastSource = null;

  function enabled() {
    return A.cfg.AmbientColors !== false;
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var l = (max + min) / 2;
    var h = 0;
    var s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) {
        h = (g - b) / d + (g < b ? 6 : 0);
      } else if (max === g) {
        h = (b - r) / d + 2;
      } else {
        h = (r - g) / d + 4;
      }
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    function f(p, q, t) {
      if (t < 0) {
        t += 1;
      }
      if (t > 1) {
        t -= 1;
      }
      if (t < 1 / 6) {
        return p + (q - p) * 6 * t;
      }
      if (t < 1 / 2) {
        return q;
      }
      if (t < 2 / 3) {
        return p + (q - p) * (2 / 3 - t) * 6;
      }
      return p;
    }
    if (s === 0) {
      return [l * 255, l * 255, l * 255].map(Math.round);
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(function (v) {
      return Math.round(v * 255);
    });
  }

  /* Weighted average that favours saturated, mid-light pixels, then
     normalised to a rich but dark tone that keeps white text readable. */
  function sample(url) {
    if (cache.has(url)) {
      return cache.get(url);
    }
    var p = new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = function () {
        try {
          canvas = canvas || document.createElement('canvas');
          var w = 48;
          var h = 27;
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          var data = ctx.getImageData(0, 0, w, h).data;
          var r = 0;
          var g = 0;
          var b = 0;
          var wsum = 0;
          for (var i = 0; i < data.length; i += 4) {
            var hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
            var weight = 0.05 + hsl[1] * hsl[1] * (1 - Math.abs(hsl[2] - 0.45) * 1.6);
            if (weight <= 0) {
              continue;
            }
            r += data[i] * weight;
            g += data[i + 1] * weight;
            b += data[i + 2] * weight;
            wsum += weight;
          }
          if (!wsum) {
            resolve(null);
            return;
          }
          var avg = rgbToHsl(r / wsum, g / wsum, b / wsum);
          var tone = hslToRgb(avg[0], Math.min(0.75, Math.max(0.35, avg[1] * 1.5)), 0.34);
          resolve(tone);
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = url;
    });
    cache.set(url, p);
    return p;
  }

  function apply(rgb) {
    var key = rgb ? rgb.join(' ') : null;
    if (key === current) {
      return;
    }
    current = key;
    if (rgb) {
      root.style.setProperty('--amb-ambient', key);
      root.classList.add('amb-ambient-on');
    } else {
      root.classList.remove('amb-ambient-on');
    }
  }

  function urlFromStyle(node) {
    if (!node) {
      return null;
    }
    var bg = node.style.backgroundImage || getComputedStyle(node).backgroundImage;
    var m = /url\(["']?([^"')]+)["']?\)/.exec(bg || '');
    if (!m) {
      return null;
    }
    // A small rendition is enough for a colour average.
    return m[1].replace(/maxWidth=\d+/, 'maxWidth=320');
  }

  function source() {
    var r = A.route();
    if (/^\/home/.test(r)) {
      return urlFromStyle(document.querySelector('.homePage:not(.hide) .amb-hero-slide.is-active .amb-hero-bg'));
    }
    if (r === '/details') {
      return urlFromStyle(document.querySelector('.itemDetailPage:not(.hide) .itemBackdrop'));
    }
    return null;
  }

  A.module('ambient', {
    run: function () {
      root.classList.toggle('amb-ambient', enabled());
      if (!enabled()) {
        apply(null);
        return;
      }
      var url = source();
      if (url === lastSource) {
        return;
      }
      lastSource = url;
      if (!url) {
        apply(null);
        return;
      }
      sample(url).then(function (rgb) {
        if (lastSource === url) {
          apply(rgb);
        }
      });
    }
  });
})();
