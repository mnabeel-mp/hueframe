/**
 * ChromaFrame — Color Theory, Harmony & Recommendation Engine
 * Pure vanilla JS (works over file:// without module bundler).
 */
(function (global) {
  'use strict';

  /* ---------- Basic Math & Conversions ---------- */

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function normalizeHue(h) {
    return ((h % 360) + 360) % 360;
  }

  function hueDistance(h1, h2) {
    var d = Math.abs(normalizeHue(h1) - normalizeHue(h2));
    return d > 180 ? 360 - d : d;
  }

  function normalizeHex(input) {
    if (!input || typeof input !== 'string') return null;
    var s = input.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
    return '#' + s.toUpperCase();
  }

  function hexToRgb(hex) {
    var clean = normalizeHex(hex) || '#000000';
    var n = parseInt(clean.slice(1), 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function rgbToHex(r, g, b) {
    var toHex = function (v) {
      var h = clamp(Math.round(v), 0, 255).toString(16).toUpperCase();
      return h.length === 1 ? '0' + h : h;
    };
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;

    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h *= 60;
    }
    return {
      h: Math.round(normalizeHue(h)),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function hslToRgb(h, s, l) {
    h = normalizeHue(h) / 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;

    if (s === 0) {
      var v = Math.round(l * 255);
      return { r: v, g: v, b: v };
    }

    var hue2rgb = function (p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return {
      r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, h) * 255),
      b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
    };
  }

  function hexToHsl(hex) {
    var rgb = hexToRgb(hex);
    return rgbToHsl(rgb.r, rgb.g, rgb.b);
  }

  function hslToHex(h, s, l) {
    var rgb = hslToRgb(h, s, l);
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  }

  function mixHex(hex1, hex2, weight) {
    var c1 = hexToRgb(hex1);
    var c2 = hexToRgb(hex2);
    var w = clamp(weight, 0, 1);
    return rgbToHex(
      c1.r + (c2.r - c1.r) * w,
      c1.g + (c2.g - c1.g) * w,
      c1.b + (c2.b - c1.b) * w
    );
  }

  function hexToRgbaString(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ', ' + c.g + ', ' + c.b + ', ' + alpha + ')';
  }

  /* ---------- WCAG Luminance & Contrast ---------- */

  function relativeLuminance(hex) {
    var c = hexToRgb(hex);
    var toLin = function (v) {
      v /= 255;
      // Official WCAG 2.2 / IEC 61966-2-1 sRGB linearization threshold (0.04045)
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
  }

  function contrastRatio(hex1, hex2) {
    var l1 = relativeLuminance(hex1);
    var l2 = relativeLuminance(hex2);
    var bright = Math.max(l1, l2);
    var dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function wcagGrade(ratio) {
    if (ratio >= 7) return { label: 'AAA', level: 'pass-aaa', desc: 'Excellent for all text' };
    if (ratio >= 4.5) return { label: 'AA', level: 'pass-aa', desc: 'Good for body text' };
    if (ratio >= 3) return { label: 'AA Large', level: 'pass-large', desc: 'Good for large text & UI' };
    return { label: 'Low', level: 'fail', desc: 'Best for decorative use only' };
  }

  function bestTextColor(bgHex, darkCandidate, lightCandidate) {
    var dark = darkCandidate || '#0F172A';
    var light = lightCandidate || '#FFFFFF';
    var cDark = contrastRatio(bgHex, dark);
    var cLight = contrastRatio(bgHex, light);
    return cDark >= cLight ? dark : light;
  }

  /**
   * Adjusts HSL lightness so a color with given (h, s) hits a target relative luminance.
   * Uses binary search so yellow and blue feel perceptually matched.
   */
  function colorAtLuminance(h, s, targetLum) {
    targetLum = clamp(targetLum, 0.004, 0.96);
    var lo = 0;
    var hi = 100;
    var bestHex = hslToHex(h, s, 50);
    var bestDiff = Infinity;

    for (var i = 0; i < 16; i++) {
      var mid = (lo + hi) / 2;
      var hex = hslToHex(h, s, mid);
      var lum = relativeLuminance(hex);
      var diff = Math.abs(lum - targetLum);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestHex = hex;
      }
      if (lum < targetLum) lo = mid;
      else hi = mid;
    }
    return bestHex;
  }

  /**
   * Computes a color at the same (h, s) that reaches at least minContrast vs bgHex.
   */
  function ensureContrast(hex, bgHex, minContrast, preferDirection) {
    if (contrastRatio(hex, bgHex) >= minContrast) return normalizeHex(hex);
    var hsl = hexToHsl(hex);
    var bgLum = relativeLuminance(bgHex);
    var goLighter;
    if (preferDirection === 'lighter') goLighter = true;
    else if (preferDirection === 'darker') goLighter = false;
    else goLighter = bgLum < 0.28;

    var tryDir = function (lighter) {
      var step = lighter ? 1 : -1;
      for (var l = hsl.l; l >= 2 && l <= 98; l += step) {
        var cand = hslToHex(hsl.h, hsl.s, l);
        if (contrastRatio(cand, bgHex) >= minContrast) return cand;
      }
      return null;
    };

    var found = tryDir(goLighter) || tryDir(!goLighter);
    if (found) return found;

    // Fallback: reduce saturation slightly if needed to hit high contrast
    var fallback = tryDir(bgLum < 0.5);
    return fallback || hslToHex(hsl.h, Math.min(hsl.s, 40), bgLum < 0.5 ? 92 : 12);
  }

  /**
   * Weighted Euclidean distance in sRGB (redmean approximation) for deduplication.
   */
  function colorDistance(hex1, hex2) {
    var c1 = hexToRgb(hex1);
    var c2 = hexToRgb(hex2);
    var rMean = (c1.r + c2.r) / 2;
    var dr = c1.r - c2.r;
    var dg = c1.g - c2.g;
    var db = c1.b - c2.b;
    return Math.sqrt(
      (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
    );
  }

  /* ---------- Colorblindness (CVD) Simulation, Descriptors & Auto-Fix ---------- */

  var CVD_MATRICES = {
    protanopia: [
      0.567, 0.433, 0.000,
      0.558, 0.442, 0.000,
      0.000, 0.242, 0.758
    ],
    deuteranopia: [
      0.625, 0.375, 0.000,
      0.700, 0.300, 0.000,
      0.000, 0.300, 0.700
    ],
    tritanopia: [
      0.950, 0.050, 0.000,
      0.000, 0.433, 0.567,
      0.000, 0.475, 0.525
    ],
    achromatopsia: [
      0.299, 0.587, 0.114,
      0.299, 0.587, 0.114,
      0.299, 0.587, 0.114
    ]
  };

  function simulateCvd(hex, type) {
    var clean = normalizeHex(hex) || '#000000';
    var m = CVD_MATRICES[type];
    if (!m) return clean;
    var c = hexToRgb(clean);
    return rgbToHex(
      m[0] * c.r + m[1] * c.g + m[2] * c.b,
      m[3] * c.r + m[4] * c.g + m[5] * c.b,
      m[6] * c.r + m[7] * c.g + m[8] * c.b
    );
  }

  /**
   * Plain-English description for colorblind users: e.g. "Dark Cool Green", "Bright Warm Yellow".
   */
  function describeColorPlain(hex) {
    var clean = normalizeHex(hex);
    if (!clean) return 'Custom color';
    var hsl = hexToHsl(clean);
    var h = hsl.h;
    var s = hsl.s;
    var l = hsl.l;

    var lightness;
    if (l <= 10) lightness = 'Very Dark';
    else if (l <= 28) lightness = 'Dark';
    else if (l <= 45) lightness = 'Medium-Dark';
    else if (l <= 62) lightness = 'Medium';
    else if (l <= 80) lightness = 'Light';
    else if (l <= 93) lightness = 'Very Light';
    else lightness = 'Near-White';

    if (s <= 9) {
      if (l <= 8) return 'Near-Black (Neutral)';
      if (l >= 96) return 'White (Neutral)';
      return lightness + ' Neutral Gray';
    }

    var warmth = (h < 70 || h >= 320) ? 'Warm' : ((h >= 145 && h < 285) ? 'Cool' : 'Balanced');

    var family;
    if (h >= 15 && h <= 45 && s <= 62 && l <= 44) family = 'Brown';
    else if (h < 14 || h >= 346) family = 'Red';
    else if (h < 38) family = 'Orange';
    else if (h < 66) family = 'Yellow';
    else if (h < 152) family = 'Green';
    else if (h < 194) family = 'Teal';
    else if (h < 252) family = 'Blue';
    else if (h < 298) family = 'Purple';
    else family = 'Pink';

    if ((s <= 28 || l >= 88) && (family === 'Orange' || family === 'Yellow' || family === 'Brown') && l >= 72) {
      return lightness + ' Warm Cream';
    }
    if (l >= 92 && (family === 'Blue' || family === 'Teal' || family === 'Green')) {
      return 'Near-White Cool Tint';
    }

    return lightness + ' ' + warmth + ' ' + family;
  }

  function checkColorblindSafety(baseHex, secondaryHexes, accentHex) {
    var b = normalizeHex(baseHex) || '#0D1B2A';
    var secs = (secondaryHexes || []).map(normalizeHex).filter(Boolean);
    var a = normalizeHex(accentHex) || '#F4B400';

    var roles = [{ key: 'base', label: 'Base', hex: b }];
    if (secs[0]) roles.push({ key: 'sec1', label: secs.length > 1 ? 'Sec 1' : 'Secondary', hex: secs[0] });
    if (secs[1]) roles.push({ key: 'sec2', label: 'Sec 2', hex: secs[1] });
    roles.push({ key: 'accent', label: 'Accent', hex: a });

    var modes = [
      { id: 'deuteranopia', label: 'Red-Green Weak', sci: 'Deuteranopia', share: '~6% of men', primary: true },
      { id: 'protanopia', label: 'Red Blind', sci: 'Protanopia', share: '~2% of men', primary: true },
      { id: 'tritanopia', label: 'Blue-Yellow Weak', sci: 'Tritanopia', share: 'Rare', primary: false },
      { id: 'achromatopsia', label: 'Black & White', sci: 'Grayscale', share: 'Very rare', primary: false }
    ];

    var results = modes.map(function (m) {
      var simRoles = roles.map(function (r) {
        return { key: r.key, label: r.label, orig: r.hex, sim: simulateCvd(r.hex, m.id) };
      });
      var conflicts = [];
      var minDist = Infinity;
      for (var i = 0; i < simRoles.length; i++) {
        for (var j = i + 1; j < simRoles.length; j++) {
          var d = colorDistance(simRoles[i].sim, simRoles[j].sim);
          if (d < minDist) minDist = d;
          if (d < 62) {
            conflicts.push({
              a: simRoles[i],
              b: simRoles[j],
              dist: d,
              severity: d < 42 ? 'fail' : 'warn'
            });
          }
        }
      }
      var hasFail = conflicts.some(function (c) { return c.severity === 'fail'; });
      var hasWarn = conflicts.length > 0;
      return {
        id: m.id,
        label: m.label,
        sci: m.sci,
        share: m.share,
        primary: m.primary,
        roles: simRoles,
        conflicts: conflicts,
        minDist: minDist,
        status: hasFail ? 'fail' : (hasWarn ? 'warn' : 'pass')
      };
    });

    // Overall score prioritizes the two most common types (Deuteranopia + Protanopia) plus Tritanopia
    var primaryResults = results.filter(function (r) { return r.id !== 'achromatopsia'; });
    var anyFail = primaryResults.some(function (r) { return r.status === 'fail'; });
    var anyWarn = primaryResults.some(function (r) { return r.status === 'warn'; });
    var rgSafe = results[0].status !== 'fail' && results[1].status !== 'fail';

    return {
      overall: anyFail ? 'fail' : (anyWarn ? 'warn' : 'pass'),
      rgSafe: rgSafe,
      modes: results
    };
  }

  function getColorTemperature(hex) {
    var clean = normalizeHex(hex);
    if (!clean) return 'neutral';
    var hsl = hexToHsl(clean);
    if (hsl.s <= 11 || hsl.l <= 8 || hsl.l >= 96) return 'neutral';
    if (hsl.h < 72 || hsl.h >= 315) return 'warm';
    if (hsl.h >= 140 && hsl.h < 285) return 'cool';
    return 'neutral';
  }

  /**
   * Checks whether a single candidate color stays clearly distinct from existing colors.
   * profileType: 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia' | 'achromatopsia'
   */
  function isPairCvdSafe(candHex, existingHexes, profileType) {
    var existing = (existingHexes || []).map(normalizeHex).filter(Boolean);
    var modes;
    var threshold = 55;
    if (profileType === 'tritanopia') modes = ['tritanopia'];
    else if (profileType === 'achromatopsia') { modes = ['achromatopsia']; threshold = 58; }
    else if (profileType === 'protanopia') modes = ['protanopia'];
    else if (profileType === 'deuteranopia') modes = ['deuteranopia'];
    else modes = ['deuteranopia', 'protanopia'];

    for (var m = 0; m < modes.length; m++) {
      var sc = simulateCvd(candHex, modes[m]);
      for (var i = 0; i < existing.length; i++) {
        if (colorDistance(sc, simulateCvd(existing[i], modes[m])) < threshold) return false;
      }
    }
    return true;
  }

  /**
   * Finds the highest-distinction accent for the selected CVD profile (or all common types).
   */
  function fixColorblindPalette(baseHex, secondaryHexes, accentHex, profileType) {
    var b = normalizeHex(baseHex) || '#0D1B2A';
    var secs = (secondaryHexes || []).map(normalizeHex).filter(Boolean);
    var a = normalizeHex(accentHex) || '#F4B400';

    var candidates = [
      a, '#E69F00', '#56B4E9', '#0072B2', '#F0E442', '#D55E00', '#009E73', '#CC79A7',
      '#F4B400', '#332288', '#4477AA', '#EE6677', '#228833', '#AA3377', '#DC267F', '#00C2CB', '#FFFFFF', '#0B1020'
    ];
    var bestAccent = a;
    var bestScore = -Infinity;

    function scorePalette(secList, accCand) {
      var check = checkColorblindSafety(b, secList, accCand);
      var dMin = check.modes[0].minDist;
      var pMin = check.modes[1].minDist;
      var tMin = check.modes[2].minDist;
      var gMin = check.modes[3].minDist;
      var cContrast = contrastRatio(b, accCand);
      var bonus = cContrast >= 3.0 ? 40 : 0;
      if (profileType === 'tritanopia') return tMin * 1.8 + Math.min(dMin, pMin) * 0.4 + bonus;
      if (profileType === 'achromatopsia') return gMin * 2.0 + cContrast * 12 + bonus;
      if (profileType === 'protanopia') return pMin * 1.6 + dMin * 0.5 + bonus;
      if (profileType === 'deuteranopia') return dMin * 1.6 + pMin * 0.5 + bonus;
      return Math.min(dMin, pMin) * 1.4 + tMin * 0.6 + bonus;
    }

    for (var i = 0; i < candidates.length; i++) {
      var cand = normalizeHex(candidates[i]);
      var sc = scorePalette(secs, cand);
      if (sc > bestScore) {
        bestScore = sc;
        bestAccent = cand;
      }
    }

    return {
      base: b,
      secondaries: secs,
      accent: bestAccent
    };
  }

  /**
   * HSV (0-360, 0-100, 0-100) <-> HEX for Figma-style 2D spectrum square.
   */
  function hsvToHex(h, s, v) {
    h = normalizeHue(h) / 60;
    s = clamp(s, 0, 100) / 100;
    v = clamp(v, 0, 100) / 100;
    var c = v * s;
    var x = c * (1 - Math.abs((h % 2) - 1));
    var m = v - c;
    var r = 0, g = 0, b = 0;
    if (h < 1) { r = c; g = x; }
    else if (h < 2) { r = x; g = c; }
    else if (h < 3) { g = c; b = x; }
    else if (h < 4) { g = x; b = c; }
    else if (h < 5) { r = x; b = c; }
    else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function hexToHsv(hex) {
    var rgb = hexToRgb(hex);
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    var s = max === 0 ? 0 : (d / max) * 100;
    return { h: Math.round(h), s: Math.round(s), v: Math.round(max * 100) };
  }

  /**
   * Extracts 5 distinct dominant HEX colors from RGBA pixel data (from an uploaded image canvas).
   */
  function extractPaletteFromPixels(rgba, count) {
    var target = count || 5;
    var buckets = {};
    for (var i = 0; i < rgba.length; i += 16) {
      var a = rgba[i + 3];
      if (a < 180) continue;
      var r = rgba[i] & 0xE0;
      var g = rgba[i + 1] & 0xE0;
      var b = rgba[i + 2] & 0xE0;
      var key = (r << 16) | (g << 8) | b;
      if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0 };
      buckets[key].r += rgba[i];
      buckets[key].g += rgba[i + 1];
      buckets[key].b += rgba[i + 2];
      buckets[key].n++;
    }
    var sorted = Object.keys(buckets).map(function (k) {
      var bk = buckets[k];
      return { hex: rgbToHex(bk.r / bk.n, bk.g / bk.n, bk.b / bk.n), n: bk.n };
    }).sort(function (a, b) { return b.n - a.n; });

    var picked = [];
    for (var j = 0; j < sorted.length && picked.length < target; j++) {
      var cand = sorted[j].hex;
      var ok = true;
      for (var k = 0; k < picked.length; k++) {
        if (colorDistance(cand, picked[k]) < 72) { ok = false; break; }
      }
      if (ok) picked.push(cand);
    }
    // Relax threshold if image is very monochromatic
    for (var j2 = 0; j2 < sorted.length && picked.length < target; j2++) {
      var c2 = sorted[j2].hex;
      if (picked.indexOf(c2) === -1) picked.push(c2);
    }
    return picked;
  }

  /* ---------- Friendly Color Naming ---------- */

  var HUE_NAMES = [
    { max: 12, name: 'Crimson' },
    { max: 24, name: 'Coral' },
    { max: 36, name: 'Tangerine' },
    { max: 46, name: 'Amber' },
    { max: 58, name: 'Gold' },
    { max: 74, name: 'Lime' },
    { max: 100, name: 'Chartreuse' },
    { max: 138, name: 'Emerald' },
    { max: 162, name: 'Mint' },
    { max: 182, name: 'Teal' },
    { max: 200, name: 'Cyan' },
    { max: 218, name: 'Sky' },
    { max: 238, name: 'Cobalt' },
    { max: 260, name: 'Indigo' },
    { max: 282, name: 'Violet' },
    { max: 306, name: 'Plum' },
    { max: 332, name: 'Magenta' },
    { max: 349, name: 'Rose' },
    { max: 361, name: 'Crimson' }
  ];

  function getColorName(hex) {
    var clean = normalizeHex(hex);
    if (!clean) return 'Custom';
    var hsl = hexToHsl(clean);
    var h = hsl.h;
    var s = hsl.s;
    var l = hsl.l;

    // Near-neutrals
    if (l <= 7) return s > 15 && h >= 200 && h <= 260 ? 'Midnight Ink' : 'Obsidian';
    if (l >= 96 && s <= 25) return h >= 25 && h <= 65 ? 'Warm White' : 'Crisp White';
    if (s <= 8) {
      if (l < 16) return 'Charcoal';
      if (l < 28) return 'Graphite';
      if (l < 44) return 'Slate Gray';
      if (l < 62) return 'Pewter';
      if (l < 78) return 'Silver';
      if (l < 90) return 'Cloud';
      return 'Alabaster';
    }
    if (s <= 18) {
      if (h >= 20 && h <= 55) {
        if (l < 24) return 'Espresso';
        if (l < 46) return 'Taupe';
        if (l < 72) return 'Warm Stone';
        if (l < 88) return 'Sand';
        return 'Ivory';
      }
      if (h >= 190 && h <= 250) {
        if (l < 22) return 'Dark Slate';
        if (l < 45) return 'Steel';
        if (l < 72) return 'Cool Slate';
        if (l < 88) return 'Mist';
        return 'Ice';
      }
      if (h >= 120 && h <= 185) {
        if (l < 30) return 'Pine Slate';
        if (l < 65) return 'Sage Gray';
        return 'Eucalyptus';
      }
    }

    var baseName = 'Blue';
    for (var i = 0; i < HUE_NAMES.length; i++) {
      if (h < HUE_NAMES[i].max) {
        baseName = HUE_NAMES[i].name;
        break;
      }
    }

    // Special warm/earth overrides
    if (h >= 16 && h <= 42 && s >= 20 && s <= 62 && l >= 20 && l <= 52) {
      return l < 32 ? 'Umber' : 'Terracotta';
    }
    if (h >= 65 && h <= 105 && s <= 48 && l <= 48) {
      return 'Olive';
    }
    if (h >= 205 && h <= 240 && l <= 24 && s >= 30) {
      return 'Navy';
    }
    if (h >= 130 && h <= 165 && l <= 28 && s >= 25) {
      return 'Forest';
    }

    var prefix = '';
    if (l <= 18) prefix = 'Deep ';
    else if (l <= 30) prefix = 'Dark ';
    else if (l >= 84) prefix = 'Pale ';
    else if (l >= 70) prefix = 'Soft ';
    else if (s >= 78 && l >= 44 && l <= 66) prefix = 'Electric ';
    else if (s <= 36) prefix = 'Muted ';
    else if (l >= 56 && s >= 55) prefix = 'Bright ';

    return prefix + baseName;
  }

  function getPolarity(hex) {
    var lum = relativeLuminance(hex);
    if (lum < 0.16) return 'dark';
    if (lum > 0.6) return 'light';
    return 'mid';
  }

  /* ---------- Curated Starter Bases (Verified from Pinterest Research) ---------- */

  var CURATED_BASES = [
    // Dark / Hue-Tinted Inks (replace harsh #000000)
    { hex: '#0D1B2A', name: 'Midnight Navy', group: 'dark', goals: ['video', 'training', 'ui'], note: 'Rich cinema & executive slide anchor — pairs with gold or coral' },
    { hex: '#0B0F14', name: 'Ink Void', group: 'dark', goals: ['ui', 'video'], note: 'Ultra-deep modern branding ink for bold royal & lime accents' },
    { hex: '#030C2E', name: 'Abyss Blue', group: 'dark', goals: ['video'], note: 'Deep video-editor canvas that makes bright titles & thumbnails pop' },
    { hex: '#02190E', name: 'Forest Ink', group: 'dark', goals: ['video', 'ui'], note: 'Clean tech dark green for mint highlights & modern motion' },
    { hex: '#0B0424', name: 'Void Violet', group: 'dark', goals: ['video', 'ui'], note: 'Motion-graphics indigo-black for soft lilac & electric accents' },
    { hex: '#1C1C1C', name: 'Soft Charcoal', group: 'dark', goals: ['editorial', 'ui', 'video'], note: 'Balanced gallery charcoal for 50/25/25 gold or teal pairings' },
    { hex: '#6C151E', name: 'Bordo Wine', group: 'dark', goals: ['editorial', 'training'], note: 'Luxury editorial burgundy — pairs with warm cream & deep teal' },
    { hex: '#1C1F3A', name: 'Graphite Ink', group: 'dark', goals: ['training', 'ui'], note: 'Calm WCAG AAA dark ink (15:1 with Notebook cream)' },

    // Light / Tinted Neutrals (replace harsh glare #FFFFFF)
    { hex: '#FAF7F0', name: 'Notebook Cream', group: 'light', goals: ['training', 'editorial'], note: 'Low-fatigue warm paper ideal for e-learning & training slides' },
    { hex: '#E9D9CA', name: 'Warm Sand', group: 'light', goals: ['editorial'], note: 'Tactile editorial neutral — pairs with steel blue & vivid orange' },
    { hex: '#E8DCC4', name: 'Beige Linen', group: 'light', goals: ['editorial', 'training'], note: 'Minimalist presentation canvas for black & olive hierarchy' },
    { hex: '#F5DABF', name: 'Champagne', group: 'light', goals: ['editorial'], note: 'Soft luxury cream balancing deep bordo and pine teal' },
    { hex: '#F0F5F9', name: 'Tutor Ice', group: 'light', goals: ['training', 'ui'], note: 'Crisp cool off-white for trustworthy online courses & dashboards' },
    { hex: '#E6F4F1', name: 'Mint Frost', group: 'light', goals: ['ui', 'training'], note: 'Refreshing subtle cool tint for modern SaaS & analytics UI' },
    { hex: '#FFFFFF', name: 'Pure Paper', group: 'light', goals: ['ui', 'training'], note: 'Maximum clarity for high-contrast product UI & marketing decks' },

    // Mid / Heritage & Rich
    { hex: '#0F3D3A', name: 'Deep Pine Teal', group: 'mid', goals: ['editorial', 'video'], note: 'Grounded editorial teal — bridges bordo, cream, or coral' },
    { hex: '#4D6080', name: 'Steel Blue', group: 'mid', goals: ['editorial', 'ui'], note: 'Muted agency slate-blue — pairs sharply with warm orange' },
    { hex: '#1B5845', name: 'Chalk Green', group: 'mid', goals: ['training'], note: 'Accessible educational green (7.8:1 AAA on Notebook cream)' },
    { hex: '#3D4D22', name: 'Olive Moss', group: 'mid', goals: ['editorial', 'video'], note: 'Cinematic organic olive — pairs with mustard & warm sand' },
    { hex: '#10244B', name: 'Academy Navy', group: 'mid', goals: ['training', 'ui'], note: 'Confident corporate training blue for crisp coral or amber' },
    { hex: '#F5F0E8', name: 'Earthy Paper', group: 'light', goals: ['training'], note: 'Dyslexia-friendly warm cream paper that eliminates white glare' },
    { hex: '#F1F6EC', name: 'Sage Paper', group: 'light', goals: ['training'], note: 'Calm low-fatigue sage-tinted background for long study notes' },
    { hex: '#F4F7F8', name: 'Clinic Tint', group: 'light', goals: ['training', 'ui'], note: 'WCAG 2.2 clinical neutral (15.8:1 with graphite) for health edu' },
    { hex: '#111827', name: 'Clean Code', group: 'dark', goals: ['training', 'video', 'ui'], note: 'IDE-inspired dark slate for coding tutorials & tech walkthroughs' }
  ];

  /* ---------- Verified Complete Presets (24 Pinterest-Researched Palettes) ---------- */

  var PRESET_THEMES = [
    // Editorial & Brand
    { name: 'Bordo & Deep Teal', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Luxury · Rich · Classic', base: '#6C151E', secondaries: ['#0F3D3A'], accent: '#F5DABF', note: 'Top editorial trio: deep wine, muted pine teal, and champagne cream.' },
    { name: 'Cream, Steel & Orange', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Modern · Agency · Warm', base: '#E9D9CA', secondaries: ['#4D6080'], accent: '#F4721E', note: 'Warm sand ground bridged by muted steel blue and vivid orange.' },
    { name: 'Bordeaux & Warm Sand', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Refined · Soft · Fashion', base: '#531B24', secondaries: ['#6A2931', '#E7D8C3'], accent: '#F3ECE2', note: 'Tonal burgundy depth balanced by stacked warm sand neutrals.' },
    { name: 'Golden Voyage', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Coastal · Confident · Crisp', base: '#1F3B60', secondaries: ['#F5EADA'], accent: '#FFC24F', note: 'Classic coastal navy and soft sand lit by golden amber.' },
    { name: 'Navy & Soft Gold', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Timeless · Corporate · Calm', base: '#1F2A44', secondaries: ['#E8DCC8'], accent: '#C6A75E', note: 'Muted warm beige and brushed brass gold on deep tailored navy.' },
    { name: 'Black & Gold Elegance', category: 'Editorial & Brand', catId: 'editorial', vibe: 'Bold · High-Contrast · Tech', base: '#14213D', secondaries: ['#E5E5E5'], accent: '#FCA311', note: 'Deep Oxford navy, clean silver-gray cards, and punchy amber gold.' },

    // UI & Product
    { name: 'Ink, Royal & Lime', category: 'UI & Product', catId: 'ui', vibe: 'Sharp · Marketing · Electric', base: '#0B0F14', secondaries: ['#0B1A5C', '#2F5BFF'], accent: '#D4F53C', note: 'Ink base with layered navy/royal depth — blue works, lime gets the click.' },
    { name: 'AWSM Contrast Orange', category: 'UI & Product', catId: 'ui', vibe: 'Clean · Product · Crisp', base: '#FFFFFF', secondaries: ['#252525', '#F7F0F0'], accent: '#FA5F1A', note: 'High-contrast light SaaS UI with charcoal anchors and signal orange.' },
    { name: 'Ocean UI Ramp', category: 'UI & Product', catId: 'ui', vibe: 'Cool · Clean · Refreshing', base: '#0D1B2A', secondaries: ['#1B4965', '#E6F4F1'], accent: '#29ADB2', note: 'Balanced 5-stop luminance ramp from deep ocean ink to crisp teal.' },
    { name: 'Teal & Slate Minimal', category: 'UI & Product', catId: 'ui', vibe: 'Minimal · Calm · Pro', base: '#263238', secondaries: ['#455A64', '#ECEFF1'], accent: '#80CBC4', note: 'Architectural blue-gray UI softened by a serene seafoam accent.' },
    { name: 'Mustard & Charcoal', category: 'UI & Product', catId: 'ui', vibe: 'Bold · Modern · Playful', base: '#1C1C1C', secondaries: ['#FFF8E6'], accent: '#F5B700', note: 'Proportional 50/25/25 charcoal, warm cream, and golden yellow.' },
    { name: 'Emerald & Mint Scale', category: 'UI & Product', catId: 'ui', vibe: 'Fresh · Fintech · Crisp', base: '#061F18', secondaries: ['#145C43', '#E7F7D4'], accent: '#51DDB5', note: 'Monochromatic dark emerald depth accented by luminous mint.' },

    // Video & Motion
    { name: 'Creator Orange & Gold', category: 'Video & Motion', catId: 'video', vibe: 'Energetic · YouTube · Pop', base: '#030C2E', secondaries: ['#FFFFFF', '#FE5D26'], accent: '#F8CB2E', note: 'Ultra-deep navy backdrop built for thumbnails & bold lower-thirds.' },
    { name: 'Tech Mint & Forest Ink', category: 'Video & Motion', catId: 'video', vibe: 'Clean · Explainer · Fresh', base: '#02190E', secondaries: ['#3D8D7A', '#E0FFF8'], accent: '#A8F5E2', note: 'Hue-tinted dark forest canvas with crisp teal panels & mint glow.' },
    { name: 'Motion Indigo & Void', category: 'Video & Motion', catId: 'video', vibe: 'Sleek · SaaS Video · Modern', base: '#0B0424', secondaries: ['#493D9E', '#F6F9FF'], accent: '#A1A9FE', note: 'Deep violet-black stage with indigo cards and soft periwinkle text.' },
    { name: 'Cinema Navy & Gold', category: 'Video & Motion', catId: 'video', vibe: 'Cinematic · Editorial · Bold', base: '#0D1B2A', secondaries: ['#1B2E46'], accent: '#F4B400', note: 'Film-editor duotone classic: midnight navy with golden yellow titles.' },
    { name: 'Cinema Teal & Coral', category: 'Video & Motion', catId: 'video', vibe: 'Dynamic · Documentary · Warm', base: '#006D77', secondaries: ['#0A3B42', '#F4F8F8'], accent: '#FF6B6B', note: 'Classic teal-and-coral temperature contrast for energetic edits.' },
    { name: 'Cinema Midnight & Pink', category: 'Video & Motion', catId: 'video', vibe: 'High-Impact · Creator · Neon', base: '#0B132B', secondaries: ['#1C2541'], accent: '#FF2E88', note: 'Punchy hook-frame duotone for kinetic typography and reels.' },

    // Training & Slides
    { name: 'Accessible Education', category: 'Training & Slides', catId: 'training', vibe: 'Curious · Clear · Calm', base: '#FAF7F0', secondaries: ['#1C1F3A', '#1B5845'], accent: '#FFE45C', note: 'WCAG 2.2 AAA: Notebook cream, Graphite (15:1), Chalk Green & Highlighter.' },
    { name: 'Corporate Amber & Navy', category: 'Training & Slides', catId: 'training', vibe: 'Structured · Clear · Warm', base: '#F4F6FC', secondaries: ['#0E1733', '#FFE4CA'], accent: '#F98603', note: 'Clean bright slide deck anchored by deep navy and warm amber callouts.' },
    { name: 'Tutor Navy & Coral', category: 'Training & Slides', catId: 'training', vibe: 'Trustworthy · Focus · Crisp', base: '#F0F5F9', secondaries: ['#10244B', '#33425B'], accent: '#F33535', note: 'Cool low-glare ice background with clear navy hierarchy & coral focus.' },
    { name: 'EdTech Cobalt & Mint', category: 'Training & Slides', catId: 'training', vibe: 'Modern · Tech · Alert', base: '#001F3F', secondaries: ['#050167', '#F0FAFF'], accent: '#40FFA7', note: 'High-energy dark training frame with crisp ice cards and mint pop.' },
    { name: 'Minimal Beige & Olive', category: 'Training & Slides', catId: 'training', vibe: 'Calm · Organic · Editorial', base: '#E8DCC4', secondaries: ['#111111'], accent: '#6B8E23', note: 'Presentation favorite: warm linen canvas, crisp ink, and olive accent.' },
    { name: 'Executive Navy & Gold', category: 'Training & Slides', catId: 'training', vibe: 'Strategy · Formal · Sharp', base: '#0D1B2A', secondaries: ['#FFFFFF'], accent: '#D4AF37', note: 'Boardroom slide classic: deep navy, crisp white frames, and thin gold.' },
    // Scientifically Validated Colorblind-Safe Palettes
    { name: 'Okabe-Ito Classic', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Universal · Scientific · Clear', base: '#0B1320', secondaries: ['#0072B2', '#56B4E9'], accent: '#E69F00', note: 'Gold-standard Okabe-Ito palette — distinct across all common color-vision types.' },
    { name: 'Okabe-Ito Light', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Clean · Data · Training', base: '#F8FAFC', secondaries: ['#0072B2', '#CC79A7'], accent: '#D55E00', note: 'Light-mode Okabe-Ito pairing blue, reddish-purple, and vermilion orange.' },
    { name: 'IBM Carbon CVD', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Modern · Tech · Accessible', base: '#121619', secondaries: ['#648FFF', '#DC267F'], accent: '#FFB000', note: 'IBM Design colorblind-safe system with electric blue, magenta, and gold.' },
    { name: 'Paul Tol High-Contrast', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Sharp · Editorial · Safe', base: '#FAF8F5', secondaries: ['#004488', '#BB5566'], accent: '#DDAA33', note: 'Paul Tol 3-hue palette designed specifically for charts, slides, and grayscale.' },
    { name: 'Paul Tol Muted', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Calm · Learning · Balanced', base: '#F5F6F2', secondaries: ['#332288', '#44AA99'], accent: '#DDCC77', note: 'Soft low-fatigue accessible palette using indigo, teal, and warm sand.' },
    { name: 'Blue & Amber Safe', category: 'Colorblind-Safe', catId: 'cvd', vibe: 'Video · Universal · Bold', base: '#0D1B2A', secondaries: ['#E8F1F8'], accent: '#F0A500', note: 'Blue-vs-amber is the single safest contrast axis for red-green colorblind viewers.' },
    // Educational Content & Dyslexia-Friendly
    { name: 'Earthy Paper (Dyslexia)', category: 'Education', catId: 'education', vibe: 'Low-Glare · Calm · Reading', base: '#F5F0E8', secondaries: ['#3F3A34', '#DCCFBD'], accent: '#7C6A58', note: 'Soft cream & espresso ink eliminate harsh white-on-black halation glare.' },
    { name: 'Laia Kids Learning', category: 'Education', catId: 'education', vibe: 'Playful · Early Years · Warm', base: '#FAF5EE', secondaries: ['#2BB39B', '#82B3E1'], accent: '#FBB92A', note: 'Softened joyful primaries on warm off-white for early-years content.' },
    { name: 'Victoria University', category: 'Education', catId: 'education', vibe: 'Academic · Scholarly · Bold', base: '#F8FAFC', secondaries: ['#002754', '#005493'], accent: '#F5AA1C', note: 'Classic collegiate navy, royal blue, and gold for lectures & syllabi.' },
    { name: 'Clean Code Tutorial', category: 'Education', catId: 'education', vibe: 'STEM · Coding · Low-Glare', base: '#111827', secondaries: ['#1E293B', '#F3F4F6'], accent: '#FB923C', note: 'IDE-inspired dark slate with crisp amber focus for dev walkthroughs.' },
    { name: 'Quantum State STEM', category: 'Education', catId: 'education', vibe: 'Science · Futuristic · High-Contrast', base: '#030712', secondaries: ['#4C1D95', '#2DD4BF'], accent: '#BEF264', note: 'Deep void black with violet, teal, and lime for physics & AI explainers.' },
    { name: 'Clinical Pharma Edu', category: 'Education', catId: 'education', vibe: 'Medical · WCAG 2.2 · Clear', base: '#F4F7F8', secondaries: ['#0F1D2B', '#1A5FA8'], accent: '#147A5E', note: 'Clinical clarity without the cold — verified 15.8:1 clinic/graphite contrast.' }
  ];

  /* ---------- Curated Research-Backed Pairing Map ---------- */

  var CURATED_PAIRINGS = [
    // Bordo / Burgundy family
    { base: '#6C151E', secs: [
      { hex: '#0F3D3A', tag: 'Editorial Pick', note: 'Classic Pinterest pairing — deep pine teal balances wine red' },
      { hex: '#F5DABF', tag: 'Editorial Pick', note: 'Warm champagne cream lifts deep burgundy effortlessly' },
      { hex: '#E7D8C3', tag: 'Warm Neutral', note: 'Soft sand neutral for calm cards & slide frames' }
    ], accs: [
      { hex: '#F5DABF', tag: 'Editorial Pick', note: 'Luminous champagne cream for refined headings & buttons' },
      { hex: '#D4AF37', tag: 'Keynote Pick', note: 'Brushed gold hairline & callout — classic brand luxury' },
      { hex: '#FFF6E9', tag: 'Slide Pick', note: 'Crisp warm cream for maximum title contrast' }
    ] },
    // Midnight Navy / Oxford Navy family
    { base: '#0D1B2A', secs: [
      { hex: '#1B4965', tag: 'UI Pick', note: 'Ocean-ramp elevated blue for layered dark cards' },
      { hex: '#E8DCC8', tag: 'Editorial Pick', note: 'Warm beige neutral softens deep navy into a classic pair' },
      { hex: '#FFFFFF', tag: 'Slide Pick', note: 'Crisp white frames for high-clarity executive decks' },
      { hex: '#E6F4F1', tag: 'UI Pick', note: 'Soft mint-frost tint for refreshing light cards' }
    ], accs: [
      { hex: '#F4B400', tag: 'Cinema Pick', note: 'Film-editor favorite — bold golden yellow title pop' },
      { hex: '#D4AF37', tag: 'Keynote Pick', note: 'Restrained executive gold for dividers & badges' },
      { hex: '#29ADB2', tag: 'UI Pick', note: 'Clean modern ocean teal for CTAs & progress bars' },
      { hex: '#FF2E88', tag: 'Creator Pick', note: 'High-impact hot pink for YouTube hooks & reels' },
      { hex: '#FCA311', tag: 'Brand Pick', note: 'Warm amber-gold for standout action buttons' }
    ] },
    // Ink Void / Ultra-Dark
    { base: '#0B0F14', secs: [
      { hex: '#0B1A5C', tag: 'Brand Pick', note: 'Layered deep navy depth without harsh gray' },
      { hex: '#2F5BFF', tag: 'UI Pick', note: 'Bold royal primary for energetic product blocks' },
      { hex: '#1C1C1C', tag: 'Minimal Pick', note: 'Quiet subtle charcoal elevation' },
      { hex: '#FFFFFF', tag: 'High Contrast', note: 'Pure white surfaces for ultra-clean contrast' }
    ], accs: [
      { hex: '#D4F53C', tag: 'Brand Pick', note: 'Electric lime — gets the click (pair with #0B0F14 text!)' },
      { hex: '#F5B700', tag: 'Editorial Pick', note: 'Golden yellow from the 50/25/25 charcoal palette' },
      { hex: '#00C2CB', tag: 'Cinema Pick', note: 'Bright teal duotone — crisp on dark video frames' },
      { hex: '#FA5F1A', tag: 'UI Pick', note: 'Signal orange for sharp CTAs & recording dots' }
    ] },
    // Abyss Blue (Video Editor)
    { base: '#030C2E', secs: [
      { hex: '#FFFFFF', tag: 'Video Pick', note: 'Crisp white lower-third & caption card contrast' },
      { hex: '#10244B', tag: 'Depth Pick', note: 'Smooth navy elevation for subtle video frames' },
      { hex: '#FE5D26', tag: 'Creator Pick', note: 'Energetic creator orange for split thumbnail blocks' }
    ], accs: [
      { hex: '#F8CB2E', tag: 'Video Pick', note: 'Bright thumbnail yellow (pair with #030C2E text!)' },
      { hex: '#FE5D26', tag: 'Creator Pick', note: 'Vibrant orange-red for callouts & kinetic emphasis' },
      { hex: '#40FFA7', tag: 'EdTech Pick', note: 'Fresh mint pop for tech & tutorial highlights' }
    ] },
    // Forest Ink
    { base: '#02190E', secs: [
      { hex: '#3D8D7A', tag: 'Video Pick', note: 'Clean muted teal panels for modern explainers' },
      { hex: '#145C43', tag: 'UI Pick', note: 'Deep emerald elevation from the 5-stop mint ramp' },
      { hex: '#E0FFF8', tag: 'High Contrast', note: 'Airy mint-white surface for crisp readability' }
    ], accs: [
      { hex: '#51DDB5', tag: 'UI Pick', note: 'Luminous emerald-mint CTA & progress indicator' },
      { hex: '#A7C957', tag: 'Cinema Pick', note: 'Organic sage-lime title highlight' },
      { hex: '#E0FFF8', tag: 'Video Pick', note: 'Ultra-clean icy mint for sharp light typography' }
    ] },
    // Void Violet (Motion)
    { base: '#0B0424', secs: [
      { hex: '#493D9E', tag: 'Motion Pick', note: 'Rich indigo secondary block for kinetic cards' },
      { hex: '#F6F9FF', tag: 'High Contrast', note: 'Soft cool white for ultra-legible slide overlays' }
    ], accs: [
      { hex: '#A1A9FE', tag: 'Motion Pick', note: 'Soft glowing periwinkle for modern motion design' },
      { hex: '#E6D6FF', tag: 'Cinema Pick', note: 'Pastel lilac duotone for sleek editorial titles' },
      { hex: '#D4F53C', tag: 'Bold Pick', note: 'High-energy lime contrast for sharp CTAs' }
    ] },
    // Notebook Cream / Warm Ivory (Training & Editorial)
    { base: '#FAF7F0', secs: [
      { hex: '#1C1F3A', tag: 'WCAG AAA', note: '15.0:1 Graphite ink — curious, clear, calm learning anchor' },
      { hex: '#1B5845', tag: 'WCAG AAA', note: '7.8:1 Chalk Green — ideal for structured educational blocks' },
      { hex: '#E8DCC4', tag: 'Soft Surface', note: 'Subtle linen card tone with zero visual glare' },
      { hex: '#4D6080', tag: 'Editorial Pick', note: 'Muted steel blue for calm headers & charts' }
    ], accs: [
      { hex: '#FFE45C', tag: 'Education Pick', note: 'Highlighter yellow — use with #1C1F3A dark ink (12.6:1 AAA)' },
      { hex: '#B1223F', tag: 'WCAG AA', note: '6.2:1 Ruby — sharp accessible emphasis on warm paper' },
      { hex: '#F4721E', tag: 'Agency Pick', note: 'Vivid warm orange for buttons & split-headline focus' },
      { hex: '#C9CCFF', tag: 'Soft Tag', note: 'Periwinkle badge — pair strictly with #1C1F3A dark ink' }
    ] },
    // Warm Sand / Beige Linen
    { base: '#E9D9CA', secs: [
      { hex: '#4D6080', tag: 'Editorial Pick', note: 'Top Pinterest pair — muted steel blue cools warm sand' },
      { hex: '#111111', tag: 'Minimal Pick', note: 'Sharp editorial black for bold typography & slides' },
      { hex: '#2F6F6D', tag: 'Editorial Pick', note: 'Deep muted teal for rich organic hierarchy' }
    ], accs: [
      { hex: '#F4721E', tag: 'Editorial Pick', note: 'Vivid orange punch against cream & steel blue' },
      { hex: '#6B8E23', tag: 'Slide Pick', note: 'Natural olive green for minimal presentation accents' },
      { hex: '#6C151E', tag: 'Luxury Pick', note: 'Deep bordo wine for classic editorial emphasis' }
    ] },
    // Tutor Ice / Cool Off-White
    { base: '#F0F5F9', secs: [
      { hex: '#10244B', tag: 'Tutor Pick', note: 'Trustworthy academy navy for course headers & nav' },
      { hex: '#0E1733', tag: 'Training Pick', note: 'Deep corporate slate-navy for high-clarity anchors' },
      { hex: '#33425B', tag: 'Balanced Mid', note: 'Soft steel slate for secondary cards & panels' },
      { hex: '#FFE4CA', tag: 'Warm Lift', note: 'Gentle peach-cream tint for friendly callout boxes' }
    ], accs: [
      { hex: '#F98603', tag: 'Training Pick', note: 'Warm amber-orange for key takeaways & action buttons' },
      { hex: '#F33535', tag: 'Tutor Pick', note: 'Crisp focal coral-red for alerts & progress highlights' },
      { hex: '#0D9488', tag: 'Analytics Pick', note: 'Clean modern teal for charts & interactive states' }
    ] },
    // Deep Pine Teal / Cinema Teal
    { base: '#0F3D3A', secs: [
      { hex: '#F5DABF', tag: 'Editorial Pick', note: 'Warm champagne cream brightens deep pine teal' },
      { hex: '#6C151E', tag: 'Editorial Pick', note: 'Rich bordo wine for luxury heritage pairing' },
      { hex: '#E6F4F1', tag: 'Crisp Light', note: 'Airy mint-frost cards for clean slide decks' }
    ], accs: [
      { hex: '#FF6B6B', tag: 'Cinema Pick', note: 'Classic film-editor coral against deep teal' },
      { hex: '#F5DABF', tag: 'Editorial Pick', note: 'Soft champagne cream for warm refined CTAs' },
      { hex: '#F4B400', tag: 'Bold Pick', note: 'Golden yellow for unmistakable focal contrast' }
    ] }
  ];

  function findCuratedPairing(baseHex) {
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < CURATED_PAIRINGS.length; i++) {
      var d = colorDistance(baseHex, CURATED_PAIRINGS[i].base);
      if (d < 85 && d < bestDist) {
        bestDist = d;
        best = CURATED_PAIRINGS[i];
      }
    }
    return best;
  }

  /* ---------- Step 2: Secondary Color Recommendations ---------- */

  function getSecondaryOptions(baseHex, goal) {
    var cleanBase = normalizeHex(baseHex) || '#0D1B2A';
    var hsl = hexToHsl(cleanBase);
    var lum = relativeLuminance(cleanBase);
    var polarity = getPolarity(cleanBase);
    var isNeutral = hsl.s < 12;
    var activeGoal = goal || 'all';

    // For neutral bases, pick tasteful anchor hues so options are vibrant & varied
    var anchorH = isNeutral ? (polarity === 'dark' ? 214 : 212) : hsl.h;
    var anchorS = isNeutral ? 36 : clamp(hsl.s, 16, 60);

    var raw = [];

    function pushOpt(hex, harmony, harmonyLabel, tone, useCase, priority, curated) {
      var clean = normalizeHex(hex);
      if (!clean) return;
      var ratio = contrastRatio(cleanBase, clean);
      raw.push({
        hex: clean,
        harmony: harmony,
        harmonyLabel: harmonyLabel,
        tone: tone,
        useCase: useCase,
        priority: priority || 50,
        curated: Boolean(curated),
        contrastVsBase: ratio,
        wcagVsBase: wcagGrade(ratio)
      });
    }

    // Inject verified research-backed pairings first when base matches a curated family
    var matchedPair = findCuratedPairing(cleanBase);
    if (matchedPair && matchedPair.secs) {
      for (var m = 0; m < matchedPair.secs.length; m++) {
        var cs = matchedPair.secs[m];
        var boost = 118 - m * 3;
        if (activeGoal === 'video' && /Video|Cinema|Creator|Motion|Depth/i.test(cs.tag)) boost += 10;
        if (activeGoal === 'training' && /WCAG|Slide|Tutor|Training/i.test(cs.tag)) boost += 10;
        if (activeGoal === 'editorial' && /Editorial|Minimal|Warm|Luxury/i.test(cs.tag)) boost += 10;
        if (activeGoal === 'ui' && /UI|Brand|Depth/i.test(cs.tag)) boost += 10;
        pushOpt(cs.hex, 'curated', cs.tag, 'Curated', cs.note, boost, true);
      }
    }

    // Research-backed tinted cream / sand & ink neutrals (universal designer bridge)
    if (polarity === 'dark') {
      pushOpt('#FAF7F0', 'neutral', 'Neutral Pair', 'Warm Cream', 'Low-glare Notebook cream for training slides & editorial cards', 97);
      pushOpt('#E8DCC8', 'neutral', 'Neutral Pair', 'Warm Beige', 'Softens cool dark bases into a classic luxury palette', 94);
    } else if (polarity === 'light') {
      pushOpt('#1C1F3A', 'neutral', 'Neutral Pair', 'Graphite Ink', '15:1 hue-tinted ink — calmer than pure black for slides & UI', 98);
      pushOpt('#1C1C1C', 'neutral', 'Neutral Pair', 'Soft Charcoal', 'Editorial gallery charcoal anchor for crisp hierarchy', 95);
    }

    if (polarity === 'dark') {
      // Elevated tonal & monochromatic surfaces
      var elevL1 = clamp(lum * 3.0 + 0.045, 0.055, 0.16);
      var elevL2 = clamp(lum * 5.2 + 0.09, 0.12, 0.28);

      pushOpt(
        colorAtLuminance(anchorH, clamp(hsl.s * 0.9, 10, 58), elevL1),
        'monochromatic', 'Monochromatic', 'Elevated',
        'Subtle cards, sidebars & layered dark UI panels', 96
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(hsl.s * 0.72, 12, 48), elevL2),
        'monochromatic', 'Monochromatic', 'Mid-Tone',
        'Distinct callout boxes & slide content blocks', 88
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(hsl.s * 0.35, 6, 24), 0.78),
        'monochromatic', 'Monochromatic', 'High Contrast',
        'Crisp light slide frames on a dark studio canvas', 91
      );

      // Analogous (calm, cohesive)
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 28), clamp(anchorS * 0.9, 24, 62), 0.18),
        'analogous', 'Analogous', 'Cohesive',
        'Smooth, harmonious depth for training & video', 94
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 28), clamp(anchorS * 0.85, 22, 58), 0.22),
        'analogous', 'Analogous', 'Cohesive',
        'Balanced cool/warm shift without harsh contrast', 90
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 34), clamp(anchorS * 0.65, 20, 48), 0.66),
        'analogous', 'Analogous', 'Soft Light',
        'Airy tinted panels & gentle section contrast', 82
      );

      // Neutral Pair (architectural)
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH), 10, 0.14),
        'neutral', 'Neutral Pair', 'Architectural',
        'Clean understated slate that lets accents shine', 92
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH), 8, 0.84),
        'neutral', 'Neutral Pair', 'Crisp Light',
        'Ultra-readable white/mist cards for slide decks', 95
      );
      pushOpt(
        colorAtLuminance(38, 18, 0.76),
        'neutral', 'Neutral Pair', 'Warm Stone',
        'Adds approachable editorial warmth to dark bases', 84
      );

      // Complementary & Split-Complementary
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.75, 28, 56), 0.24),
        'complementary', 'Complementary', 'Rich Contrast',
        'Bold opposing hue for strong visual hierarchy', 86
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.55, 22, 46), 0.68),
        'complementary', 'Complementary', 'Balanced Tint',
        'Soft opposing highlight panel without clashing', 80
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 150), clamp(anchorS * 0.8, 28, 58), 0.25),
        'split', 'Split-Comp', 'Dynamic',
        'Refined contrast — less tense than direct opposite', 89
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 150), clamp(anchorS * 0.78, 26, 54), 0.28),
        'split', 'Split-Comp', 'Dynamic',
        'Distinct secondary for multi-track diagrams', 85
      );

      // Triadic
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 120), clamp(anchorS * 0.75, 28, 56), 0.23),
        'triadic', 'Triadic', 'Vibrant',
        'Energetic pairing for motion graphics & categories', 83
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 120), clamp(anchorS * 0.72, 26, 52), 0.26),
        'triadic', 'Triadic', 'Vibrant',
        'Expressive contrast for creative & youth brands', 79
      );

    } else if (polarity === 'light') {
      // Soft tinted surface + deep anchor
      var softL = clamp(lum - 0.14, 0.58, 0.80);

      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 0.55, 10, 32), softL),
        'monochromatic', 'Monochromatic', 'Soft Surface',
        'Gentle tinted cards, sidebars & table headers', 94
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 0.95, 28, 64), 0.12),
        'monochromatic', 'Monochromatic', 'Deep Anchor',
        'Strong headers, slide frames & confident contrast', 97
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 0.85, 24, 58), 0.28),
        'monochromatic', 'Monochromatic', 'Balanced Mid',
        'Crisp sub-panels & visual grouping blocks', 88
      );

      // Analogous
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 30), clamp(anchorS * 0.85, 28, 60), 0.15),
        'analogous', 'Analogous', 'Cohesive Deep',
        'Harmonious dark anchor for training & web UI', 93
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 28), clamp(anchorS * 0.45, 14, 34), 0.68),
        'analogous', 'Analogous', 'Airy Tint',
        'Calm secondary tint for soft layered sections', 89
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 26), clamp(anchorS * 0.72, 24, 52), 0.32),
        'analogous', 'Analogous', 'Mid-Tone',
        'Friendly approachable block color for diagrams', 84
      );

      // Neutral Pair
      pushOpt(
        colorAtLuminance(220, 14, 0.08),
        'neutral', 'Neutral Pair', 'Charcoal Anchor',
        'Timeless dark neutral for sharp UI & slide headers', 96
      );
      pushOpt(
        colorAtLuminance(anchorH, 10, 0.70),
        'neutral', 'Neutral Pair', 'Soft Neutral',
        'Clean quiet surface for subtle card separation', 92
      );
      pushOpt(
        colorAtLuminance(36, 16, 0.72),
        'neutral', 'Neutral Pair', 'Warm Sand',
        'Organic grounded backdrop for human-first topics', 85
      );

      // Complementary & Split-Comp
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.75, 26, 56), 0.16),
        'complementary', 'Complementary', 'Bold Anchor',
        'High-personality dark panel opposing your tint', 87
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.42, 16, 36), 0.70),
        'complementary', 'Complementary', 'Soft Contrast',
        'Playful gentle tint for badges & side notes', 81
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 150), clamp(anchorS * 0.78, 28, 56), 0.18),
        'split', 'Split-Comp', 'Refined Deep',
        'Polished, distinctive header or sidebar tone', 90
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 150), clamp(anchorS * 0.72, 26, 52), 0.24),
        'split', 'Split-Comp', 'Balanced Rich',
        'Great for visual contrast in motion title cards', 83
      );

      // Triadic
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 120), clamp(anchorS * 0.72, 28, 54), 0.18),
        'triadic', 'Triadic', 'Fresh Deep',
        'Crisp secondary pillar for multi-topic training', 86
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 120), clamp(anchorS * 0.68, 26, 50), 0.24),
        'triadic', 'Triadic', 'Creative Mid',
        'Adds modern energy without overwhelming white space', 80
      );

    } else {
      // Mid-tone Base: always offer both lighter and deeper companions!
      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 0.28, 8, 22), 0.86),
        'monochromatic', 'Monochromatic', 'Crisp Tint',
        'Bright readable card overlay on a rich base', 97
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 1.0, 22, 68), 0.06),
        'monochromatic', 'Monochromatic', 'Deep Shade',
        'Grounds lower-thirds, footers & bold frames', 95
      );
      pushOpt(
        colorAtLuminance(anchorH, clamp(anchorS * 0.55, 16, 40), 0.58),
        'monochromatic', 'Monochromatic', 'Soft Lift',
        'Gentle tonal layering for background geometry', 86
      );

      // Analogous
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 30), clamp(anchorS * 0.9, 26, 62), 0.08),
        'analogous', 'Analogous', 'Deep Cohesive',
        'Rich gradient & panel companion for video frames', 93
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 28), clamp(anchorS * 0.35, 12, 28), 0.80),
        'analogous', 'Analogous', 'Soft Light',
        'Clean airy card contrasting a vibrant backdrop', 91
      );

      // Neutral Pair
      pushOpt(
        '#FFFFFF',
        'neutral', 'Neutral Pair', 'Pure Light',
        'Maximum legibility for slide decks & UI cards', 96
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH), 12, 0.07),
        'neutral', 'Neutral Pair', 'Dark Ink',
        'Sharp architectural frame & headline bar', 92
      );
      pushOpt(
        colorAtLuminance(38, 18, 0.86),
        'neutral', 'Neutral Pair', 'Warm Ivory',
        'Softens rich bases with an editorial paper feel', 88
      );

      // Complementary & Split-Comp
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.72, 26, 54), 0.09),
        'complementary', 'Complementary', 'Deep Opposite',
        'Dramatic contrast for bold motion graphics', 85
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 180), clamp(anchorS * 0.38, 16, 34), 0.82),
        'complementary', 'Complementary', 'Light Opposite',
        'Fresh unexpected card tone against a mid base', 83
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 150), clamp(anchorS * 0.75, 28, 56), 0.11),
        'split', 'Split-Comp', 'Rich Split',
        'Sophisticated contrasting structural color', 89
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 150), clamp(anchorS * 0.38, 16, 34), 0.78),
        'split', 'Split-Comp', 'Soft Split',
        'Pleasant light counterbalance for split layouts', 84
      );

      // Triadic
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH + 120), clamp(anchorS * 0.72, 28, 56), 0.10),
        'triadic', 'Triadic', 'Deep Triadic',
        'Structured energetic anchor for multi-part visuals', 82
      );
      pushOpt(
        colorAtLuminance(normalizeHue(anchorH - 120), clamp(anchorS * 0.36, 16, 34), 0.80),
        'triadic', 'Triadic', 'Light Triadic',
        'Bright lively surface for callouts & slides', 80
      );
    }

    // Extra neutral-base curated color anchors so pure gray/white/black bases feel inspiring
    if (isNeutral) {
      var targetAnchorLum = polarity === 'dark' ? 0.22 : 0.14;
      pushOpt(colorAtLuminance(172, 54, targetAnchorLum), 'analogous', 'Analogous', 'Teal', 'Modern calm accent surface for tech & learning', 93);
      pushOpt(colorAtLuminance(232, 48, targetAnchorLum), 'split', 'Split-Comp', 'Indigo', 'Confident editorial & product branding tone', 91);
      pushOpt(colorAtLuminance(148, 36, targetAnchorLum), 'triadic', 'Triadic', 'Sage', 'Grounded organic surface for training & calm UI', 89);
    }

    // Deduplicate & reject options identical to base (merge harmony tags so filter tabs stay populated)
    var result = [];
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (colorDistance(item.hex, cleanBase) < 28) continue;
      var matched = null;
      for (var j = 0; j < result.length; j++) {
        if (colorDistance(item.hex, result[j].hex) < 34) {
          matched = result[j];
          break;
        }
      }
      if (matched) {
        if (matched.harmonies.indexOf(item.harmony) === -1) {
          matched.harmonies.push(item.harmony);
        }
        continue;
      }
      item.harmonies = [item.harmony];
      item.name = getColorName(item.hex);
      item.id = 'sec-' + i + '-' + item.hex.slice(1);
      result.push(item);
    }

    result.sort(function (a, b) {
      return b.priority - a.priority;
    });

    return result;
  }

  /* ---------- Step 3: Accent Color Recommendations ---------- */

  function getAccentOptions(baseHex, secondaryHexes, goal) {
    var cleanBase = normalizeHex(baseHex) || '#0D1B2A';
    var secs = (secondaryHexes || [])
      .map(normalizeHex)
      .filter(Boolean);
    var existing = [cleanBase].concat(secs);
    var activeGoal = goal || 'all';

    var baseHsl = hexToHsl(cleanBase);
    var baseLum = relativeLuminance(cleanBase);
    var polarity = getPolarity(cleanBase);
    var isNeutral = baseHsl.s < 12;
    var anchorH = isNeutral ? (secs.length ? hexToHsl(secs[0]).h : 214) : baseHsl.h;

    // Target luminance for accents so they POP crisply on the base
    var popLum = polarity === 'dark' ? 0.54 : (polarity === 'light' ? 0.24 : (baseLum < 0.35 ? 0.68 : 0.14));
    var brightLum = polarity === 'dark' ? 0.72 : (polarity === 'light' ? 0.34 : (baseLum < 0.35 ? 0.80 : 0.10));
    var subtleLum = polarity === 'dark' ? 0.48 : (polarity === 'light' ? 0.30 : (baseLum < 0.35 ? 0.62 : 0.18));

    var raw = [];

    function pushAccent(hex, strategy, strategyLabel, useCase, priority, dirHint, curated) {
      var maxPossible = Math.max(contrastRatio(cleanBase, '#FFFFFF'), contrastRatio(cleanBase, '#000000'));
      var targetMin = maxPossible < 6.0 ? 2.6 : 3.0;
      var pref = dirHint || (polarity === 'dark' ? 'lighter' : (polarity === 'light' ? 'darker' : undefined));
      var clean = curated ? normalizeHex(hex) : ensureContrast(hex, cleanBase, targetMin, pref);
      if (!clean) return;

      // Check separation against base and all secondaries
      var minDist = Infinity;
      for (var i = 0; i < existing.length; i++) {
        var d = colorDistance(clean, existing[i]);
        if (d < minDist) minDist = d;
      }

      var cBase = contrastRatio(clean, cleanBase);
      var cSec = secs.length ? contrastRatio(clean, secs[0]) : cBase;
      var onAccent = bestTextColor(clean, '#0B1020', '#FFFFFF');
      if (contrastRatio(clean, onAccent) < 4.5) {
        onAccent = bestTextColor(clean, '#000000', '#FFFFFF');
      }
      var cOnAccent = contrastRatio(clean, onAccent);

      var score = (priority || 80);
      if (!curated) {
        if (minDist < 70) score -= 28;
        else if (minDist < 110) score -= 10;
      }
      if (cBase >= 4.5) score += 8;
      if (cSec >= 2.6) score += 6;
      if (cOnAccent >= 4.5) score += 5;

      // Goal-aware boosts based on Pinterest research
      if (activeGoal === 'video' && (strategy === 'cta' || strategy === 'curated' || cBase >= 7.0)) score += 6;
      if (activeGoal === 'editorial' && (strategy === 'subtle' || strategy === 'warm' || strategy === 'curated')) score += 6;
      if (activeGoal === 'training' && (cBase >= 4.5 || strategy === 'curated')) score += 6;

      raw.push({
        hex: clean,
        strategy: strategy,
        strategyLabel: strategyLabel,
        useCase: useCase,
        curated: Boolean(curated),
        contrastVsBase: cBase,
        wcagVsBase: wcagGrade(cBase),
        contrastVsSecondary: cSec,
        onAccent: onAccent,
        contrastOnAccent: cOnAccent,
        minDist: minDist,
        score: score
      });
    }

    // Inject verified designer accent pairings for matching bases
    var matchedPair = findCuratedPairing(cleanBase);
    if (matchedPair && matchedPair.accs) {
      for (var m = 0; m < matchedPair.accs.length; m++) {
        var ca = matchedPair.accs[m];
        var boost = 122 - m * 3;
        if (activeGoal === 'video' && /Video|Cinema|Creator|Motion/i.test(ca.tag)) boost += 12;
        if (activeGoal === 'training' && /WCAG|Education|Slide|Training|Tutor|EdTech|Keynote/i.test(ca.tag)) boost += 12;
        if (activeGoal === 'editorial' && /Editorial|Luxury|Agency/i.test(ca.tag)) boost += 12;
        if (activeGoal === 'ui' && /UI|Brand/i.test(ca.tag)) boost += 12;
        pushAccent(ca.hex, 'curated', ca.tag, ca.note, boost, undefined, true);
      }
    }

    // 1. High-Impact CTA (curated iconic high-visibility hues adapted to base)
    var ctaCandidates = [
      { h: 196, s: 90, lum: brightLum, label: 'Crisp modern CTAs, progress bars & active states', p: 95 },
      { h: 42, s: 96, lum: polarity === 'light' ? 0.30 : 0.66, label: 'High-visibility buttons, key highlights & callouts', p: 96 },
      { h: 162, s: 78, lum: popLum, label: 'Fresh positive momentum for badges & confirmations', p: 92 },
      { h: 12, s: 86, lum: popLum, label: 'Warm energetic action buttons & lower-third accents', p: 93 },
      { h: 344, s: 86, lum: popLum, label: 'Bold focal points, recording dots & emphasis tags', p: 89 }
    ];
    for (var i = 0; i < ctaCandidates.length; i++) {
      var c = ctaCandidates[i];
      pushAccent(colorAtLuminance(c.h, c.s, c.lum), 'cta', 'High-Impact CTA', c.label, c.p);
    }

    // 2. Complementary (opposite base hue)
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 180), 86, popLum),
      'complementary', 'Complementary',
      'Direct wheel opposite — instant focal magnetism', 97
    );
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 180), 74, brightLum),
      'complementary', 'Complementary',
      'Lighter luminous opposite for crisp title rules', 90
    );

    // 3. Triadic / Split-Complementary
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 150), 84, popLum),
      'triadic', 'Split-Comp',
      'Balanced, designer-grade pop with less visual tension', 95
    );
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH - 150), 84, popLum),
      'triadic', 'Split-Comp',
      'Dynamic counterpoint for slides, charts & icons', 92
    );
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 120), 82, popLum),
      'triadic', 'Triadic',
      'Playful energetic highlight across all 3 roles', 90
    );
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH - 120), 82, popLum),
      'triadic', 'Triadic',
      'Distinctive accent for motion graphics & tags', 88
    );

    // 4. Warm Highlights
    pushAccent(
      colorAtLuminance(48, 96, polarity === 'dark' ? 0.72 : 0.34),
      'warm', 'Warm Highlight',
      'Attention-grabbing gold for CTAs & training takeaways', 94
    );
    pushAccent(
      colorAtLuminance(24, 90, popLum),
      'warm', 'Warm Highlight',
      'Vibrant tangerine for urgency, icons & step numbers', 91
    );
    pushAccent(
      colorAtLuminance(355, 82, popLum),
      'warm', 'Warm Highlight',
      'Editorial coral-rose for alerts & focal accents', 89
    );

    // 5. Cool Highlights
    pushAccent(
      colorAtLuminance(174, 78, popLum),
      'cool', 'Cool Highlight',
      'Confident teal for clarity, links & UI indicators', 93
    );
    pushAccent(
      colorAtLuminance(204, 92, brightLum),
      'cool', 'Cool Highlight',
      'Electric sky cyan for modern tech & video overlays', 94
    );
    pushAccent(
      colorAtLuminance(262, 82, polarity === 'dark' ? 0.48 : 0.20),
      'cool', 'Cool Highlight',
      'Creative violet for product features & highlights', 88
    );

    // 6. Subtle / Editorial
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 160), 48, subtleLum),
      'subtle', 'Subtle / Editorial',
      'Restrained refined accent for serious or calm themes', 89
    );
    pushAccent(
      colorAtLuminance(38, 52, subtleLum),
      'subtle', 'Subtle / Editorial',
      'Muted brass-gold for understated executive polish', 90
    );
    pushAccent(
      colorAtLuminance(168, 42, subtleLum),
      'subtle', 'Subtle / Editorial',
      'Calm seafoam-teal for thoughtful e-learning decks', 86
    );
    pushAccent(
      colorAtLuminance(normalizeHue(anchorH + 30), 62, brightLum),
      'subtle', 'Subtle / Editorial',
      'Quiet tonal-adjacent highlight for cohesive themes', 84
    );

    // Extra deep & bright contrasting accents for mid-luminance bases (e.g. #808080)
    if (polarity === 'mid') {
      pushAccent(colorAtLuminance(220, 82, 0.04), 'cool', 'Cool Highlight', 'Deep crisp cobalt for sharp contrast on mid tones', 91, 'darker');
      pushAccent(colorAtLuminance(162, 76, 0.05), 'cool', 'Cool Highlight', 'Rich dark emerald anchor for buttons & badges', 89, 'darker');
      pushAccent(colorAtLuminance(350, 78, 0.05), 'warm', 'Warm Highlight', 'Deep crimson highlight that pops cleanly on mid tones', 90, 'darker');
      pushAccent(colorAtLuminance(52, 96, 0.86), 'cta', 'High-Impact CTA', 'Bright luminous yellow for unmistakable focus', 93, 'lighter');
      pushAccent(colorAtLuminance(186, 88, 0.78), 'cta', 'High-Impact CTA', 'Crisp ice cyan for clear visual separation', 91, 'lighter');
      pushAccent(colorAtLuminance(272, 72, 0.05), 'triadic', 'Triadic', 'Deep royal violet for bold editorial contrast', 87, 'darker');
    }

    // Sort by score before deduplicating so best strategy keeps its slot
    raw.sort(function (a, b) {
      return b.score - a.score;
    });

    var dedupDist = polarity === 'mid' ? 30 : 42;
    var result = [];
    for (var j = 0; j < raw.length; j++) {
      var cand = raw[j];
      if (cand.minDist < dedupDist) continue;
      var matched = null;
      for (var k = 0; k < result.length; k++) {
        if (colorDistance(cand.hex, result[k].hex) < dedupDist) {
          matched = result[k];
          break;
        }
      }
      if (matched) {
        if (matched.strategies.indexOf(cand.strategy) === -1) {
          matched.strategies.push(cand.strategy);
        }
        continue;
      }
      cand.strategies = [cand.strategy];
      cand.name = getColorName(cand.hex);
      cand.id = 'acc-' + j + '-' + cand.hex.slice(1);
      result.push(cand);
    }

    return result;
  }

  /* ---------- Derived Theme Tokens & Tints/Shades ---------- */

  function generateTailwindScale(hex) {
    var clean = normalizeHex(hex) || '#0D1B2A';
    var hsl = hexToHsl(clean);
    var srcLum = relativeLuminance(clean);
    var stops = [
      { key: '50', lum: 0.94, sf: 0.45 },
      { key: '100', lum: 0.86, sf: 0.58 },
      { key: '200', lum: 0.72, sf: 0.72 },
      { key: '300', lum: 0.55, sf: 0.84 },
      { key: '400', lum: 0.39, sf: 0.94 },
      { key: '500', lum: 0.26, sf: 1.0 },
      { key: '600', lum: 0.16, sf: 1.0 },
      { key: '700', lum: 0.095, sf: 0.96 },
      { key: '800', lum: 0.052, sf: 0.90 },
      { key: '900', lum: 0.025, sf: 0.85 },
      { key: '950', lum: 0.010, sf: 0.80 }
    ];
    var bestIdx = 0;
    var bestDiff = Infinity;
    var scale = stops.map(function (st, idx) {
      var diff = Math.abs(st.lum - srcLum);
      if (diff < bestDiff) { bestDiff = diff; bestIdx = idx; }
      return {
        key: st.key,
        hex: colorAtLuminance(hsl.h, clamp(hsl.s * st.sf, 3, 92), st.lum),
        isAnchor: false
      };
    });
    scale[bestIdx].hex = clean;
    scale[bestIdx].isAnchor = true;
    return scale;
  }

  function generateRamp(hex, steps) {
    var count = steps || 5;
    var clean = normalizeHex(hex) || '#0B1736';
    var hsl = hexToHsl(clean);
    var targets = count === 7
      ? [0.92, 0.72, 0.48, 0.28, 0.14, 0.06, 0.025]
      : [0.86, 0.56, 0.28, 0.11, 0.035];
    return targets.map(function (t, idx) {
      var sFactor = idx === 0 ? 0.55 : (idx === targets.length - 1 ? 0.85 : 0.95);
      return colorAtLuminance(hsl.h, clamp(hsl.s * sFactor, 4, 88), t);
    });
  }

  /**
   * Finds the highest-contrast accessible text color for a surface, preferring a tinted candidate
   * that reaches minContrast (default 4.5), falling back to #000000 / #FFFFFF.
   */
  function pickAccessibleText(bgHex, tintHue, tintSat, targetLum, minContrast) {
    var req = minContrast || 4.5;
    var isDarkBg = contrastRatio(bgHex, '#FFFFFF') >= contrastRatio(bgHex, '#000000');
    var pref = isDarkBg ? 'lighter' : 'darker';
    var cand = colorAtLuminance(tintHue, tintSat, targetLum);
    cand = ensureContrast(cand, bgHex, req, pref);
    if (contrastRatio(bgHex, cand) < req) {
      var pure = bestTextColor(bgHex, '#000000', '#FFFFFF');
      if (contrastRatio(bgHex, pure) > contrastRatio(bgHex, cand)) {
        return pure;
      }
    }
    return cand;
  }

  /**
   * Evaluates text readability on a background across WCAG levels and video/slide use.
   */
  function checkTextReadability(fgHex, bgHex) {
    var ratio = contrastRatio(fgHex, bgHex);
    var normalAA = ratio >= 4.5;
    var normalAAA = ratio >= 7.0;
    var largeAA = ratio >= 3.0;
    var largeAAA = ratio >= 4.5;
    var grade = wcagGrade(ratio);
    var verdict;
    if (normalAAA) {
      verdict = 'Excellent — crisp for small body copy, captions, and 1080p training video.';
    } else if (normalAA) {
      verdict = 'Good — passes WCAG AA for body text; use regular or medium weight (400+).';
    } else if (largeAA) {
      verdict = 'Large text only — safe for bold headings (19px+) and icons, not body text.';
    } else {
      verdict = 'Too low — avoid using this combination for readable text.';
    }
    return {
      ratio: ratio,
      ratioText: ratio.toFixed(2) + ':1',
      grade: grade,
      normalAA: normalAA,
      normalAAA: normalAAA,
      largeAA: largeAA,
      largeAAA: largeAAA,
      verdict: verdict
    };
  }

  /**
   * Generates curated, contrast-verified text color options for any background surface.
   */
  function getTextRecommendations(bgHex, accentHex, options) {
    var bg = normalizeHex(bgHex) || '#0B1736';
    var acc = normalizeHex(accentHex) || '#38BDF8';
    var bgHsl = hexToHsl(bg);
    var isDark = contrastRatio(bg, '#FFFFFF') >= contrastRatio(bg, '#000000');
    var pref = isDark ? 'lighter' : 'darker';
    var maxContrast = Math.max(contrastRatio(bg, '#FFFFFF'), contrastRatio(bg, '#000000'));
    var isTrickyMid = maxContrast < 6.0;

    function makeOpt(hex, label, note) {
      var clean = normalizeHex(hex);
      var check = checkTextReadability(clean, bg);
      return {
        hex: clean,
        name: getColorName(clean),
        label: label,
        note: note,
        ratio: check.ratio,
        ratioText: check.ratioText,
        grade: check.grade,
        normalAA: check.normalAA,
        normalAAA: check.normalAAA,
        largeAA: check.largeAA
      };
    }

    function dedupOpts(list) {
      var out = [];
      for (var i = 0; i < list.length; i++) {
        var dup = false;
        for (var j = 0; j < out.length; j++) {
          if (out[j].hex === list[i].hex) { dup = true; break; }
        }
        if (!dup) out.push(list[i]);
      }
      return out;
    }

    var headingOpts;
    var mutedOpts;

    if (isDark) {
      headingOpts = dedupOpts([
        makeOpt('#FFFFFF', 'Pure White', 'Maximum punch for headlines & video titles'),
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 14), 0.90, 7.0), 'Tinted White', 'Softens harsh glare while staying cohesive'),
        makeOpt(pickAccessibleText(bg, 40, 18, 0.90, 7.0), 'Warm Ivory', 'Friendly editorial tone for long reading'),
        makeOpt(pickAccessibleText(bg, 210, 16, 0.80, 4.5), 'Soft Ice', 'Subtle cool off-white for calm dark UI')
      ]);

      // Target slightly softer luminances that still pass AA (4.5:1)
      mutedOpts = dedupOpts([
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 16), 0.56, 4.5), 'Balanced Muted', 'Clear hierarchy for body copy & descriptions'),
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 12), 0.72, 7.0), 'High-Clarity Soft', 'AAA-grade soft text for training slides & video'),
        makeOpt(pickAccessibleText(bg, 215, 14, 0.52, 4.5), 'Cool Slate', 'Clean neutral gray-blue for metadata & labels'),
        makeOpt(pickAccessibleText(bg, 38, 14, 0.56, 4.5), 'Warm Stone', 'Gentle warm neutral for editorial captions')
      ]);
    } else {
      headingOpts = dedupOpts([
        makeOpt('#0B1020', 'Deep Ink', 'Rich near-black with less starkness than pure #000'),
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 28), 0.015, 7.0), 'Tinted Charcoal', 'Harmonizes subtly with your background hue'),
        makeOpt('#000000', 'Pure Black', 'Absolute highest contrast for mid-tone surfaces'),
        makeOpt(pickAccessibleText(bg, 220, 22, 0.032, 7.0), 'Slate 900', 'Crisp modern UI & corporate standard')
      ]);

      mutedOpts = dedupOpts([
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 18), 0.14, 4.5), 'Balanced Muted', 'Softer secondary text that still passes AA'),
        makeOpt(pickAccessibleText(bg, bgHsl.h, Math.min(bgHsl.s, 16), 0.065, 7.0), 'High-Clarity Dark', 'AAA-grade body copy for slides & small labels'),
        makeOpt(pickAccessibleText(bg, 215, 16, 0.15, 4.5), 'Neutral Slate', 'Classic clean slate for UI captions & metadata'),
        makeOpt(pickAccessibleText(bg, 34, 16, 0.14, 4.5), 'Warm Graphite', 'Soft warm gray for editorial & training decks')
      ]);
    }

    var safeAccent = ensureContrast(acc, bg, 4.5, pref);
    var accentOpts = dedupOpts([
      makeOpt(safeAccent, safeAccent === acc ? 'Your Accent (AA Safe)' : 'AA-Safe Accent', 'Adjusted lightness so small links stay readable'),
      makeOpt(acc, 'Raw Accent', contrastRatio(acc, bg) >= 4.5 ? 'Already passes WCAG AA' : 'Use for large text, buttons, or graphics only')
    ]);

    var warnings = [];
    if (isTrickyMid) {
      warnings.push('This is a mid-tone surface (max contrast ' + maxContrast.toFixed(1) + ':1). Use pure ' + (isDark ? 'white (#FFFFFF)' : 'black (#000000)') + ' for body text and keep paragraphs short.');
    } else if (isDark) {
      warnings.push('Avoid low-opacity white (under 75%) or mid-grays on dark backgrounds — they wash out on projectors and mobile screens.');
    } else if (bgHsl.s >= 50) {
      warnings.push('Bright saturated surfaces (yellow, lime, mint, coral) must use dark ink text (#0B1020 or #000000) — never white.');
    } else {
      warnings.push('Avoid light grays (lighter than #6B7280 on white) for captions, timestamps, or slide bullets.');
    }

    var rawAccRatio = contrastRatio(acc, bg);
    if (rawAccRatio < 4.5 && safeAccent !== acc) {
      warnings.push('Your raw accent ' + acc + ' is ' + rawAccRatio.toFixed(1) + ':1 here. Use ' + safeAccent + ' (' + contrastRatio(safeAccent, bg).toFixed(1) + ':1) for small inline text or tags.');
    }

    // Caption overlay recommendation for video/training
    var captionRec = isDark
      ? { bg: '#05070D', fg: '#F8FAFC', note: 'Dark translucent pill (86% opacity) with off-white text' }
      : { bg: '#0F172A', fg: '#F8FAFC', note: 'High-contrast dark pill so subtitles stay anchored over bright frames' };

    return {
      surface: bg,
      isDark: isDark,
      maxContrast: maxContrast,
      isTrickyMid: isTrickyMid,
      heading: headingOpts,
      muted: mutedOpts,
      accent: accentOpts,
      warnings: warnings,
      caption: captionRec
    };
  }

  function deriveThemeTokens(baseHex, secondaryHexes, accentHex, overrides) {
    var ov = overrides || {};
    var base = normalizeHex(baseHex) || '#0B1736';
    var secs = (secondaryHexes || []).map(normalizeHex).filter(Boolean);
    var sec1 = secs[0] || '#1E3A6E';
    var sec2 = secs[1] || null;
    var accent = normalizeHex(accentHex) || '#38BDF8';

    var isDarkBase = contrastRatio(base, '#FFFFFF') >= contrastRatio(base, '#000000');
    var baseHsl = hexToHsl(base);

    var textPrimary = normalizeHex(ov.textPrimary) ||
      pickAccessibleText(base, baseHsl.h, Math.min(baseHsl.s, 14), isDarkBase ? 0.94 : 0.015, 7.0);

    var textMuted = normalizeHex(ov.textMuted) ||
      pickAccessibleText(base, baseHsl.h, Math.min(baseHsl.s, 16), isDarkBase ? 0.56 : 0.14, 4.5);

    var baseElevated = isDarkBase
      ? mixHex(base, '#FFFFFF', 0.07)
      : mixHex(base, '#000000', 0.035);

    var baseBorder = isDarkBase
      ? hexToRgbaString('#FFFFFF', 0.14)
      : hexToRgbaString('#0F172A', 0.12);

    // WCAG 2.2 SC 1.4.11 non-text contrast (>= 3:1) for interactive input/button borders
    var borderControlOnBase = ensureContrast(
      colorAtLuminance(baseHsl.h, Math.min(baseHsl.s, 18), isDarkBase ? 0.34 : 0.22),
      base,
      3.0,
      isDarkBase ? 'lighter' : 'darker'
    );
    if (contrastRatio(borderControlOnBase, base) < 3.0) {
      borderControlOnBase = bestTextColor(base, '#000000', '#FFFFFF');
    }

    var isDarkSec1 = contrastRatio(sec1, '#FFFFFF') >= contrastRatio(sec1, '#000000');
    var sec1Hsl = hexToHsl(sec1);
    var onSecondary1 = normalizeHex(ov.onSecondary1) ||
      pickAccessibleText(sec1, sec1Hsl.h, Math.min(sec1Hsl.s, 12), isDarkSec1 ? 0.95 : 0.014, 7.0);
    var onSecondary1Muted = normalizeHex(ov.onSecondary1Muted) ||
      pickAccessibleText(sec1, sec1Hsl.h, Math.min(sec1Hsl.s, 14), isDarkSec1 ? 0.58 : 0.13, 4.5);
    var sec1Border = isDarkSec1
      ? hexToRgbaString('#FFFFFF', 0.14)
      : hexToRgbaString('#0F172A', 0.12);

    var onSecondary2 = onSecondary1;
    var onSecondary2Muted = onSecondary1Muted;
    if (sec2) {
      var isDarkSec2 = contrastRatio(sec2, '#FFFFFF') >= contrastRatio(sec2, '#000000');
      var sec2Hsl = hexToHsl(sec2);
      onSecondary2 = normalizeHex(ov.onSecondary2) ||
        pickAccessibleText(sec2, sec2Hsl.h, Math.min(sec2Hsl.s, 12), isDarkSec2 ? 0.95 : 0.014, 7.0);
      onSecondary2Muted = normalizeHex(ov.onSecondary2Muted) ||
        pickAccessibleText(sec2, sec2Hsl.h, Math.min(sec2Hsl.s, 14), isDarkSec2 ? 0.58 : 0.13, 4.5);
    }

    var onAccentAuto = bestTextColor(accent, '#0B1020', '#FFFFFF');
    if (contrastRatio(accent, onAccentAuto) < 4.5) {
      onAccentAuto = bestTextColor(accent, '#000000', '#FFFFFF');
    }
    var onAccent = normalizeHex(ov.onAccent) || onAccentAuto;

    var accentHover = relativeLuminance(accent) > 0.4
      ? mixHex(accent, '#000000', 0.12)
      : mixHex(accent, '#FFFFFF', 0.14);
    var accentSoft = hexToRgbaString(accent, isDarkBase ? 0.18 : 0.14);

    // Accent adjusted if needed when used as inline text on base/secondary
    var accentTextOnBase = normalizeHex(ov.accentTextOnBase) ||
      ensureContrast(accent, base, 4.5, isDarkBase ? 'lighter' : 'darker');
    var accentTextOnSec1 = normalizeHex(ov.accentTextOnSec1) ||
      ensureContrast(accent, sec1, 4.5, isDarkSec1 ? 'lighter' : 'darker');
    var accentTextOnSec2 = sec2
      ? (normalizeHex(ov.accentTextOnSec2) || ensureContrast(accent, sec2, 4.5, (contrastRatio(sec2, '#FFFFFF') >= contrastRatio(sec2, '#000000')) ? 'lighter' : 'darker'))
      : accentTextOnSec1;

    // WCAG 2.2 SC 2.4.13 focus appearance ring (>= 3:1 on base)
    var focusRingOnBase = ensureContrast(accent, base, 3.0, isDarkBase ? 'lighter' : 'darker');
    if (contrastRatio(focusRingOnBase, base) < 3.0) {
      focusRingOnBase = bestTextColor(base, '#000000', '#FFFFFF');
    }

    return {
      base: base,
      baseElevated: baseElevated,
      baseBorder: baseBorder,
      borderControlOnBase: borderControlOnBase,
      focusRingOnBase: focusRingOnBase,
      isDarkBase: isDarkBase,
      textPrimary: textPrimary,
      textMuted: textMuted,
      secondary1: sec1,
      onSecondary1: onSecondary1,
      onSecondary1Muted: onSecondary1Muted,
      sec1Border: sec1Border,
      secondary2: sec2,
      onSecondary2: onSecondary2,
      onSecondary2Muted: onSecondary2Muted,
      accent: accent,
      accentHover: accentHover,
      accentSoft: accentSoft,
      onAccent: onAccent,
      accentTextOnBase: accentTextOnBase,
      accentTextOnSec1: accentTextOnSec1,
      accentTextOnSec2: accentTextOnSec2
    };
  }

  /* ---------- Gradient Generation & Readability ---------- */

  function gradientReadability(stopHexes) {
    var stops = (stopHexes || []).map(normalizeHex).filter(Boolean);
    if (!stops.length) stops = ['#0D1B2A'];
    var minWhite = Infinity;
    var minDark = Infinity;
    for (var i = 0; i < stops.length; i++) {
      var cw = contrastRatio('#FFFFFF', stops[i]);
      var cd = contrastRatio('#0B1020', stops[i]);
      if (cw < minWhite) minWhite = cw;
      if (cd < minDark) minDark = cd;
    }
    var useWhite = minWhite >= minDark;
    var bestFg = useWhite ? '#FFFFFF' : '#0B1020';
    var minRatio = useWhite ? minWhite : minDark;
    return {
      bestFg: bestFg,
      minRatio: minRatio,
      grade: wcagGrade(minRatio),
      isDark: useWhite
    };
  }

  function shiftNeighbor(hex, deg, lumDelta) {
    var hsl = hexToHsl(hex);
    var l = clamp(relativeLuminance(hex) + (lumDelta || 0), 0.015, 0.92);
    return colorAtLuminance(normalizeHue(hsl.h + deg), clamp(hsl.s, 14, 92), l);
  }

  function getGradientOptions(tokens) {
    var b = tokens.base;
    var s1 = tokens.secondary1;
    var s2 = tokens.secondary2 || null;
    var a = tokens.accent;
    var isDark = tokens.isDarkBase;

    var softS1 = mixHex(b, s1, isDark ? 0.52 : 0.36);
    var softA = mixHex(b, a, isDark ? 0.28 : 0.18);
    var midBA = mixHex(b, a, 0.5);
    var deepB = mixHex(b, isDark ? '#000000' : '#FFFFFF', 0.28);
    var accWarm = shiftNeighbor(a, 24, isDark ? 0.06 : -0.05);
    var accCool = shiftNeighbor(a, -28, isDark ? -0.04 : 0.04);

    function makeGrad(id, name, type, angle, stops, css, useCase, meshOrbs) {
      var rd = gradientReadability(stops);
      return {
        id: id,
        name: name,
        type: type,
        angle: angle,
        stops: stops,
        css: css,
        useCase: useCase,
        meshOrbs: meshOrbs || null,
        readability: rd
      };
    }

    var fullStops = s2 ? [b, s1, s2, a] : [b, s1, a];
    var fullCss = s2
      ? 'linear-gradient(135deg, ' + b + ' 0%, ' + s1 + ' 38%, ' + s2 + ' 72%, ' + a + ' 100%)'
      : 'linear-gradient(135deg, ' + b + ' 0%, ' + s1 + ' 55%, ' + a + ' 100%)';

    var list = [
      makeGrad(
        'sig-brand', 'Signature Sweep', 'linear', 135, fullStops, fullCss,
        'Hero banners, video outros & brand cards'
      ),
      makeGrad(
        'studio-glow', 'Studio Glow', 'radial', 0, [softS1, b],
        'radial-gradient(circle at 82% 20%, ' + softS1 + ' 0%, ' + b + ' 66%)',
        'Video title cards & readable webinar stages'
      ),
      makeGrad(
        'aurora-mesh', 'Aurora Mesh', 'mesh', 0, [b, softS1, softA],
        'radial-gradient(at 14% 18%, ' + hexToRgbaString(s1, isDark ? 0.62 : 0.42) + ' 0px, transparent 56%), ' +
        'radial-gradient(at 86% 22%, ' + hexToRgbaString(a, isDark ? 0.34 : 0.24) + ' 0px, transparent 52%), ' +
        'radial-gradient(at 72% 88%, ' + hexToRgbaString(s2 || accCool, isDark ? 0.42 : 0.26) + ' 0px, transparent 58%), ' + b,
        'Modern SaaS heroes & motion backgrounds',
        {
          base: b,
          orbs: [
            { x: 0.14, y: 0.18, r: 0.56, color: s1, alpha: isDark ? 0.62 : 0.42 },
            { x: 0.86, y: 0.22, r: 0.52, color: a, alpha: isDark ? 0.34 : 0.24 },
            { x: 0.72, y: 0.88, r: 0.58, color: s2 || accCool, alpha: isDark ? 0.42 : 0.26 }
          ]
        }
      ),
      makeGrad(
        'deep-depth', 'Vertical Depth', 'linear', 180, [b, s1],
        'linear-gradient(180deg, ' + b + ' 0%, ' + s1 + ' 100%)',
        'Calm UI sections, sidebars & dark slides'
      ),
      makeGrad(
        'soft-slide', 'Soft Slide Surface', 'linear', 155, [b, softS1, deepB],
        'linear-gradient(155deg, ' + b + ' 0%, ' + softS1 + ' 55%, ' + deepB + ' 100%)',
        'Low-fatigue e-learning & training slide canvas'
      ),
      makeGrad(
        'dual-corner', 'Thumbnail Halo', 'mesh', 0, [b, softS1, softA],
        'radial-gradient(at 10% 85%, ' + hexToRgbaString(s1, isDark ? 0.65 : 0.38) + ' 0px, transparent 55%), ' +
        'radial-gradient(at 88% 16%, ' + hexToRgbaString(a, isDark ? 0.48 : 0.28) + ' 0px, transparent 50%), ' + b,
        'YouTube thumbnails & punchy hook frames',
        {
          base: b,
          orbs: [
            { x: 0.10, y: 0.85, r: 0.55, color: s1, alpha: isDark ? 0.65 : 0.38 },
            { x: 0.88, y: 0.16, r: 0.50, color: a, alpha: isDark ? 0.48 : 0.28 }
          ]
        }
      ),
      makeGrad(
        'accent-cta', 'Accent Luminous', 'linear', 135, [a, accWarm],
        'linear-gradient(135deg, ' + a + ' 0%, ' + accWarm + ' 100%)',
        'Primary CTA buttons, badges & pill highlights'
      ),
      makeGrad(
        'accent-shift', 'Accent & Secondary', 'linear', 120, [s1, a],
        'linear-gradient(120deg, ' + s1 + ' 0%, ' + a + ' 100%)',
        'Progress bars, active tabs & feature cards'
      ),
      makeGrad(
        'horizon-bar', 'Horizon Bar', 'linear', 90, [b, s1, a],
        'linear-gradient(90deg, ' + b + ' 0%, ' + s1 + ' 54%, ' + a + ' 100%)',
        'Lower-third accents, dividers & brand strips'
      ),
      makeGrad(
        'center-stage', 'Center Spotlight', 'radial', 0, [softS1, b],
        'radial-gradient(circle at 50% 45%, ' + softS1 + ' 0%, ' + b + ' 72%)',
        'Product reveals & centered title slides'
      ),
      makeGrad(
        'accent-blend', 'Warm/Cool Bridge', 'linear', 135, [b, midBA, a],
        'linear-gradient(135deg, ' + b + ' 0%, ' + midBA + ' 52%, ' + a + ' 100%)',
        'Smooth direct transition from base to accent'
      ),
      makeGrad(
        'conic-prism', 'Conic Prism', 'conic', 140, [b, s1, a],
        'conic-gradient(from 140deg at 50% 50%, ' + b + ' 0deg, ' + s1 + ' 130deg, ' + a + ' 240deg, ' + b + ' 360deg)',
        'Abstract motion graphics & glowing borders'
      )
    ];

    return list;
  }

  function buildCustomGradient(tokens, cfg) {
    var b = tokens.base;
    var s1 = tokens.secondary1;
    var s2 = tokens.secondary2 || null;
    var a = tokens.accent;
    var isDark = tokens.isDarkBase;
    var type = (cfg && cfg.type) || 'linear';
    var angle = clamp(Number(cfg && cfg.angle !== undefined ? cfg.angle : 135), 0, 360);
    var mix = (cfg && cfg.mix) || 'full';
    var reverse = Boolean(cfg && cfg.reverse);
    var soften = Boolean(cfg && cfg.soften);

    var rawStops;
    if (mix === 'base-sec') rawStops = [b, s1];
    else if (mix === 'base-acc') rawStops = [b, a];
    else if (mix === 'sec-acc') rawStops = [s1, a];
    else rawStops = s2 ? [b, s1, s2, a] : [b, s1, a];

    var stops = rawStops.map(function (c, i) {
      if (!soften || i === 0) return c;
      return mixHex(rawStops[0], c, isDark ? 0.55 : 0.42);
    });
    if (reverse) stops = stops.slice().reverse();

    var css;
    var meshOrbs = null;
    if (type === 'radial') {
      var rParts = stops.map(function (c, i) {
        return c + ' ' + Math.round((i / (stops.length - 1)) * 85) + '%';
      });
      css = 'radial-gradient(circle at 28% 26%, ' + rParts.join(', ') + ')';
    } else if (type === 'conic') {
      var cParts = stops.map(function (c, i) {
        return c + ' ' + Math.round((i / stops.length) * 360) + 'deg';
      });
      cParts.push(stops[0] + ' 360deg');
      css = 'conic-gradient(from ' + angle + 'deg at 50% 50%, ' + cParts.join(', ') + ')';
    } else if (type === 'mesh') {
      var bg = stops[0];
      var orbColors = stops.slice(1);
      if (orbColors.length === 1) orbColors.push(shiftNeighbor(orbColors[0], 30, 0));
      var coords = [
        { x: 0.16, y: 0.20, r: 0.58 },
        { x: 0.84, y: 0.24, r: 0.52 },
        { x: 0.72, y: 0.86, r: 0.56 }
      ];
      var alpha = soften ? 0.36 : 0.62;
      var orbs = orbColors.slice(0, 3).map(function (c, i) {
        return { x: coords[i].x, y: coords[i].y, r: coords[i].r, color: c, alpha: alpha };
      });
      css = orbs.map(function (o) {
        return 'radial-gradient(at ' + Math.round(o.x * 100) + '% ' + Math.round(o.y * 100) + '%, ' + hexToRgbaString(o.color, o.alpha) + ' 0px, transparent ' + Math.round(o.r * 100) + '%)';
      }).join(', ') + ', ' + bg;
      meshOrbs = { base: bg, orbs: orbs };
    } else {
      var lParts = stops.map(function (c, i) {
        return c + ' ' + Math.round((i / (stops.length - 1)) * 100) + '%';
      });
      css = 'linear-gradient(' + angle + 'deg, ' + lParts.join(', ') + ')';
    }

    return {
      id: 'custom',
      name: (cfg && cfg.name) || 'Custom Gradient',
      type: type,
      angle: angle,
      stops: stops,
      css: css,
      meshOrbs: meshOrbs,
      readability: gradientReadability(stops)
    };
  }

  /**
   * Evaluates a palette against official W3C WCAG 2.2 color & contrast criteria:
   * 1.4.1 (A), 1.4.3 (AA), 1.4.6 (AAA), 1.4.11 (AA), 2.4.13 (AAA).
   */
  function getWcag22Audit(tokens) {
    var rHeadBase = contrastRatio(tokens.textPrimary, tokens.base);
    var rBodyBase = contrastRatio(tokens.textMuted, tokens.base);
    var rHeadSec = contrastRatio(tokens.onSecondary1, tokens.secondary1);
    var rBodySec = contrastRatio(tokens.onSecondary1Muted, tokens.secondary1);
    var rBtnAcc = contrastRatio(tokens.onAccent, tokens.accent);
    var rAccBase = contrastRatio(tokens.accent, tokens.base);
    var rLinkBase = contrastRatio(tokens.accentTextOnBase, tokens.base);
    var rLinkVsBody = contrastRatio(tokens.accentTextOnBase, tokens.textPrimary);
    var rBorderBase = contrastRatio(tokens.borderControlOnBase, tokens.base);
    var rFocusBase = contrastRatio(tokens.focusRingOnBase, tokens.base);

    var minText = Math.min(rHeadBase, rBodyBase, rHeadSec, rBodySec, rBtnAcc);
    var pass141 = rLinkVsBody >= 3.0;
    var pass143 = minText >= 4.5 && rLinkBase >= 4.5;
    var pass146 = rHeadBase >= 7.0 && rBodyBase >= 7.0 && rHeadSec >= 7.0;
    var pass1411 = rAccBase >= 3.0 && rBorderBase >= 3.0;
    var pass2413 = rFocusBase >= 3.0;

    return {
      level: (pass143 && pass1411) ? (pass146 && pass2413 ? 'AAA' : 'AA') : 'Partial',
      criteria: [
        {
          sc: '1.4.1', level: 'A', name: 'Use of Color (G183)',
          pass: pass141, warnOnly: true,
          ratio: rLinkVsBody,
          detail: pass141
            ? 'Link vs. text is ' + rLinkVsBody.toFixed(1) + ':1 (>= 3:1). Underlines are still recommended.'
            : 'Link vs. text is ' + rLinkVsBody.toFixed(1) + ':1 (< 3:1). Keep inline links underlined so color isn\'t the only cue.'
        },
        {
          sc: '1.4.3', level: 'AA', name: 'Contrast (Minimum)',
          pass: pass143,
          ratio: minText,
          detail: pass143
            ? 'All body & heading pairs pass >= 4.5:1 (lowest: ' + minText.toFixed(1) + ':1).'
            : 'Lowest text pair is ' + minText.toFixed(1) + ':1 (needs >= 4.5:1 for normal text).'
        },
        {
          sc: '1.4.6', level: 'AAA', name: 'Contrast (Enhanced)',
          pass: pass146,
          ratio: Math.min(rHeadBase, rBodyBase),
          detail: pass146
            ? 'Primary & body text exceed 7:1 on Base — ideal for video, slides & low vision.'
            : 'Body text on Base is ' + rBodyBase.toFixed(1) + ':1 (AAA requires >= 7:1).'
        },
        {
          sc: '1.4.11', level: 'AA', name: 'Non-Text Contrast',
          pass: pass1411,
          ratio: Math.min(rAccBase, rBorderBase),
          detail: pass1411
            ? 'Accent graphics (' + rAccBase.toFixed(1) + ':1) & control borders (' + rBorderBase.toFixed(1) + ':1) meet >= 3:1.'
            : 'Accent vs. Base is ' + rAccBase.toFixed(1) + ':1 (UI icons/borders need >= 3:1).'
        },
        {
          sc: '2.4.13', level: 'AAA', name: 'Focus Appearance',
          pass: pass2413,
          ratio: rFocusBase,
          detail: 'Derived focus ring ' + tokens.focusRingOnBase + ' achieves ' + rFocusBase.toFixed(1) + ':1 on Base (>= 3:1, 2px perimeter).'
        }
      ]
    };
  }

  function formatRgb(hex) {
    var c = hexToRgb(hex);
    return 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')';
  }

  function formatHsl(hex) {
    var c = hexToHsl(hex);
    return 'hsl(' + c.h + ', ' + c.s + '%, ' + c.l + '%)';
  }

  function formatAeArray(hex) {
    var c = hexToRgb(hex);
    var f = function (v) { return (v / 255).toFixed(4); };
    return '[' + f(c.r) + ', ' + f(c.g) + ', ' + f(c.b) + ', 1]';
  }

  global.ColorEngine = {
    clamp: clamp,
    normalizeHue: normalizeHue,
    hueDistance: hueDistance,
    normalizeHex: normalizeHex,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    rgbToHsl: rgbToHsl,
    hslToRgb: hslToRgb,
    hexToHsl: hexToHsl,
    hslToHex: hslToHex,
    mixHex: mixHex,
    hexToRgbaString: hexToRgbaString,
    relativeLuminance: relativeLuminance,
    contrastRatio: contrastRatio,
    wcagGrade: wcagGrade,
    bestTextColor: bestTextColor,
    colorAtLuminance: colorAtLuminance,
    ensureContrast: ensureContrast,
    colorDistance: colorDistance,
    simulateCvd: simulateCvd,
    describeColorPlain: describeColorPlain,
    getColorTemperature: getColorTemperature,
    checkColorblindSafety: checkColorblindSafety,
    isPairCvdSafe: isPairCvdSafe,
    fixColorblindPalette: fixColorblindPalette,
    hsvToHex: hsvToHex,
    hexToHsv: hexToHsv,
    extractPaletteFromPixels: extractPaletteFromPixels,
    getColorName: getColorName,
    getPolarity: getPolarity,
    getSecondaryOptions: getSecondaryOptions,
    getAccentOptions: getAccentOptions,
    pickAccessibleText: pickAccessibleText,
    checkTextReadability: checkTextReadability,
    getTextRecommendations: getTextRecommendations,
    getWcag22Audit: getWcag22Audit,
    generateRamp: generateRamp,
    generateTailwindScale: generateTailwindScale,
    gradientReadability: gradientReadability,
    getGradientOptions: getGradientOptions,
    buildCustomGradient: buildCustomGradient,
    deriveThemeTokens: deriveThemeTokens,
    formatRgb: formatRgb,
    formatHsl: formatHsl,
    formatAeArray: formatAeArray,
    CURATED_BASES: CURATED_BASES,
    PRESET_THEMES: PRESET_THEMES
  };
})(window);
