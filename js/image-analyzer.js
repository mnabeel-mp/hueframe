/**
 * ChromaFrame — Client-Side Image & Landing Page Color Scheme Analyzer
 * Analyzes uploaded screenshots/images locally via canvas RGBA pixels (no upload/server).
 */
(function (global) {
  'use strict';

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function detectHarmony(saturatedColors) {
    var CE = global.ColorEngine;
    if (!saturatedColors.length) {
      return { label: 'Pure Neutral / Achromatic', score: 88, note: 'All-neutral palette — timeless and calm, though adding 1 subtle accent can guide attention.' };
    }
    if (saturatedColors.length === 1) {
      return { label: 'Neutral + Single Accent', score: 94, note: 'Focused single-hue emphasis on neutrals — clean, professional, and easy to scan.' };
    }
    var hues = saturatedColors.map(function (c) { return c.hsl.h; });
    var maxDist = 0;
    for (var i = 0; i < hues.length; i++) {
      for (var j = i + 1; j < hues.length; j++) {
        var d = CE.hueDistance(hues[i], hues[j]);
        if (d > maxDist) maxDist = d;
      }
    }
    if (maxDist <= 22) {
      return { label: 'Monochromatic', score: 92, note: 'Tight tonal variations of one hue — very cohesive and sleek.' };
    }
    if (maxDist <= 50) {
      return { label: 'Analogous (Cohesive)', score: 90, note: 'Neighboring hues on the color wheel — calm, harmonious, and low-fatigue.' };
    }
    if (saturatedColors.length === 2) {
      var d2 = CE.hueDistance(hues[0], hues[1]);
      if (d2 >= 150) {
        return { label: 'Complementary Contrast', score: 90, note: 'Opposite hues create energetic, high-impact visual tension.' };
      }
      if (d2 >= 115) {
        return { label: 'Split / Triadic Pair', score: 88, note: 'Balanced contrast that feels vibrant without clashing harshly.' };
      }
      return { label: 'Moderate Contrast', score: 74, note: 'Two hues at an intermediate angle (' + Math.round(d2) + '°). Keep one muted so they don\'t compete.' };
    }
    if (saturatedColors.length === 3) {
      var d01 = CE.hueDistance(hues[0], hues[1]);
      var d12 = CE.hueDistance(hues[1], hues[2]);
      var d02 = CE.hueDistance(hues[0], hues[2]);
      var minD = Math.min(d01, d12, d02);
      if (minD >= 90 && maxDist <= 150) {
        return { label: 'Triadic', score: 86, note: 'Three evenly spaced hues — lively and expressive; keep saturation balanced.' };
      }
      if (maxDist >= 135 && minD <= 55) {
        return { label: 'Split-Complementary', score: 88, note: 'A refined 3-hue balance: two close anchors plus one opposing pop.' };
      }
      return { label: 'Mixed 3-Hue', score: 66, note: 'Three distinct hues without a classic wheel pattern. Mute two into supporting roles to improve cohesion.' };
    }
    // 4+ distinct saturated hues
    return {
      label: 'Busy Multi-Hue (' + saturatedColors.length + ' hues)',
      score: Math.max(28, 72 - (saturatedColors.length - 3) * 14),
      note: 'Too many strong competing hues (' + saturatedColors.length + '). Most effective designs cap active hues at 2–3 plus neutrals.'
    };
  }

  function analyzeImagePixels(rgba, fileName) {
    var CE = global.ColorEngine;
    var totalPixels = 0;
    var buckets = {};
    var sumSat = 0;
    var sumLum = 0;
    var highSatCount = 0;
    var pureWhiteCount = 0;
    var pureBlackCount = 0;
    var warmCount = 0;
    var coolCount = 0;
    var neutralCount = 0;

    for (var i = 0; i < rgba.length; i += 4) {
      var a = rgba[i + 3];
      if (a < 180) continue;
      var r = rgba[i];
      var g = rgba[i + 1];
      var b = rgba[i + 2];
      totalPixels++;

      var hsl = CE.rgbToHsl(r, g, b);
      var lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      sumSat += hsl.s;
      sumLum += lum;

      if (hsl.s >= 72 && hsl.l >= 22 && hsl.l <= 78) highSatCount++;
      if (r >= 250 && g >= 250 && b >= 250) pureWhiteCount++;
      if (r <= 12 && g <= 12 && b <= 12) pureBlackCount++;

      if (hsl.s <= 11 || hsl.l <= 8 || hsl.l >= 96) neutralCount++;
      else if (hsl.h < 72 || hsl.h >= 315) warmCount++;
      else if (hsl.h >= 140 && hsl.h < 285) coolCount++;
      else neutralCount++;

      // 5-bit bucket quantization
      var key = ((r & 0xF0) << 16) | ((g & 0xF0) << 8) | (b & 0xF0);
      if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0 };
      buckets[key].r += r;
      buckets[key].g += g;
      buckets[key].b += b;
      buckets[key].n++;
    }

    if (totalPixels === 0) return null;

    var sortedBuckets = Object.keys(buckets).map(function (k) {
      var bk = buckets[k];
      return {
        hex: CE.rgbToHex(bk.r / bk.n, bk.g / bk.n, bk.b / bk.n),
        r: bk.r,
        g: bk.g,
        b: bk.b,
        n: bk.n
      };
    }).sort(function (x, y) { return y.n - x.n; });

    // Merge perceptually similar clusters (weighted by pixel count)
    var clusters = [];
    for (var j = 0; j < sortedBuckets.length; j++) {
      var cand = sortedBuckets[j];
      var merged = false;
      for (var k = 0; k < clusters.length; k++) {
        if (CE.colorDistance(cand.hex, clusters[k].hex) < 48) {
          clusters[k].r += cand.r;
          clusters[k].g += cand.g;
          clusters[k].b += cand.b;
          clusters[k].n += cand.n;
          clusters[k].hex = CE.rgbToHex(clusters[k].r / clusters[k].n, clusters[k].g / clusters[k].n, clusters[k].b / clusters[k].n);
          merged = true;
          break;
        }
      }
      if (!merged) clusters.push(cand);
    }

    clusters.sort(function (x, y) { return y.n - x.n; });
    var topClusters = clusters.slice(0, 6).filter(function (c) { return (c.n / totalPixels) >= 0.01; });
    if (!topClusters.length) topClusters = clusters.slice(0, 3);

    var topSum = topClusters.reduce(function (acc, c) { return acc + c.n; }, 0);
    var swatches = topClusters.map(function (c) {
      var hsl = CE.hexToHsl(c.hex);
      return {
        hex: c.hex,
        name: CE.getColorName(c.hex),
        plain: CE.describeColorPlain(c.hex),
        pct: round1((c.n / topSum) * 100),
        rawPct: round1((c.n / totalPixels) * 100),
        hsl: hsl,
        lum: CE.relativeLuminance(c.hex),
        role: 'Minor'
      };
    });

    // Guess Base / Secondary / Accent roles
    var baseSw = swatches[0];
    baseSw.role = 'Base';
    var secSw = swatches[1] || baseSw;
    if (swatches[1]) secSw.role = 'Secondary';

    // Pick accent = most vibrant minor color distinct from base, else 3rd swatch
    var accSw = swatches[2] || secSw;
    var bestAccScore = -Infinity;
    for (var sIdx = 1; sIdx < swatches.length; sIdx++) {
      var sw = swatches[sIdx];
      var distB = CE.colorDistance(sw.hex, baseSw.hex);
      var distS = sw === secSw ? 0 : CE.colorDistance(sw.hex, secSw.hex);
      var sc = sw.hsl.s * 1.4 + (distB > 90 ? 35 : 0) + (distS > 70 ? 25 : 0) - (sw.pct > 35 ? 40 : 0);
      if (sc > bestAccScore) {
        bestAccScore = sc;
        accSw = sw;
      }
    }
    if (accSw !== baseSw) accSw.role = 'Accent';
    if (secSw === accSw && swatches.length >= 3) {
      secSw = swatches[1] === accSw ? swatches[2] : swatches[1];
      secSw.role = 'Secondary';
    }

    var avgSat = round1(sumSat / totalPixels);
    var avgLum = round1((sumLum / totalPixels) * 100);
    var highSatPct = round1((highSatCount / totalPixels) * 100);
    var pureWhitePct = round1((pureWhiteCount / totalPixels) * 100);
    var pureBlackPct = round1((pureBlackCount / totalPixels) * 100);
    var warmPct = Math.round((warmCount / totalPixels) * 100);
    var coolPct = Math.round((coolCount / totalPixels) * 100);
    var neutralPct = Math.max(0, 100 - warmPct - coolPct);

    // Collect distinct saturated hues covering >= 2.5%
    var satHues = [];
    for (var hIdx = 0; hIdx < swatches.length; hIdx++) {
      var hs = swatches[hIdx];
      if (hs.hsl.s < 20 || hs.rawPct < 2.5 || hs.hsl.l < 10 || hs.hsl.l > 94) continue;
      var dupHue = satHues.some(function (x) { return CE.hueDistance(x.hsl.h, hs.hsl.h) < 26; });
      if (!dupHue) satHues.push(hs);
    }

    /* ---------- 1. Balance (60-30-10) ---------- */
    var p1 = baseSw.pct;
    var p2 = secSw !== baseSw ? secSw.pct : 0;
    var p3 = (accSw !== baseSw && accSw !== secSw) ? accSw.pct : 0;
    var balanceScore = 100;
    if (p1 < 35) balanceScore -= (35 - p1) * 1.4;
    if (p1 > 88) balanceScore -= 18;
    if (p3 > 25) balanceScore -= (p3 - 25) * 1.2;
    if (swatches.length === 1) balanceScore = 50;
    balanceScore = Math.round(CE.clamp(balanceScore, 20, 100));
    var balanceNote = p1 < 38
      ? 'No clear dominant background (' + p1 + '%). Give one base color 50–65% of the area so the eye can rest.'
      : (p3 > 25
        ? 'Your accent color (' + p3 + '%) is used quite heavily. Pulling it closer to 10–15% gives stronger focal punch.'
        : 'Strong ' + Math.round(p1) + ' / ' + Math.round(p2) + ' / ' + Math.round(p3) + ' visual hierarchy with a clear anchor.');

    /* ---------- 2. Harmony ---------- */
    var harmony = detectHarmony(satHues);

    /* ---------- 3. Eye Comfort & Harshness ---------- */
    var comfortScore = 96;
    var harshTags = [];
    var comfortNotes = [];
    if (highSatPct >= 70) {
      comfortScore -= 72;
      harshTags.push({ label: 'Very Harsh / Neon', level: 'fail' });
      comfortNotes.push(highSatPct + '% of pixels are highly saturated — this feels very harsh and causes quick eye fatigue.');
    } else if (highSatPct >= 45) {
      comfortScore -= 48;
      harshTags.push({ label: 'Very Harsh / Neon', level: 'fail' });
      comfortNotes.push(highSatPct + '% of pixels are highly saturated — this feels harsh and causes quick eye fatigue.');
    } else if (highSatPct >= 26) {
      comfortScore -= 24;
      harshTags.push({ label: 'Slightly Harsh', level: 'warn' });
      comfortNotes.push(highSatPct + '% of the image is heavily saturated. Mute the background or secondary color for calmer viewing.');
    } else {
      harshTags.push({ label: 'Easy on the Eyes', level: 'pass' });
    }

    var hasStarkGlare = pureWhitePct >= 42 && pureBlackPct >= 8;
    if (hasStarkGlare) {
      comfortScore -= 10;
      harshTags.push({ label: 'Stark White Glare', level: 'warn' });
      comfortNotes.push('Heavy pure white (' + pureWhitePct + '%) + pure black (' + pureBlackPct + '%) can cause halation glare for dyslexic readers. Soften white to #FAF7F0 or #F5F0E8.');
    }

    var lums = swatches.map(function (s) { return s.lum; });
    var lumSpread = Math.max.apply(null, lums) - Math.min.apply(null, lums);
    if (lumSpread < 0.16 && avgSat < 28) {
      comfortScore -= 22;
      harshTags.push({ label: 'Flat / Washed Out', level: 'warn' });
      comfortNotes.push('All main colors sit at a similar brightness — the layout may feel flat or muddy. Add a deeper dark or brighter light anchor.');
    }
    comfortScore = Math.round(CE.clamp(comfortScore, 15, 100));
    if (!comfortNotes.length) comfortNotes.push('Balanced saturation (' + avgSat + '% avg) with comfortable brightness spread.');

    /* ---------- 4. Contrast & Readability ---------- */
    var maxContrastVsBase = 1;
    var bestTextSw = secSw;
    swatches.forEach(function (sw) {
      var r = CE.contrastRatio(baseSw.hex, sw.hex);
      if (r > maxContrastVsBase) {
        maxContrastVsBase = r;
        bestTextSw = sw;
      }
    });
    var accVsBase = CE.contrastRatio(baseSw.hex, accSw.hex);
    var contrastScore = 100;
    if (maxContrastVsBase < 2.2) contrastScore = 22;
    else if (maxContrastVsBase < 3.0) contrastScore = 38;
    else if (maxContrastVsBase < 4.5) contrastScore = 54;
    else if (maxContrastVsBase < 7.0) contrastScore -= 14;
    if (accSw !== baseSw && accVsBase < 2.2) contrastScore -= 20;
    contrastScore = Math.round(CE.clamp(contrastScore, 15, 100));
    var contrastNote = maxContrastVsBase >= 7.0
      ? 'Strong readability — best contrast pair (' + baseSw.hex + ' & ' + bestTextSw.hex + ') hits ' + maxContrastVsBase.toFixed(1) + ':1 (AAA).'
      : (maxContrastVsBase >= 4.5
        ? 'Meets WCAG AA (' + maxContrastVsBase.toFixed(1) + ':1). Deepening text contrast above 7:1 improves slides & video.'
        : 'Low contrast (' + maxContrastVsBase.toFixed(1) + ':1 max). Text will be hard to read — add a much darker or lighter text color.');

    /* ---------- 5. Colorblind Safety (CVD) ---------- */
    var cvdSecs = secSw !== baseSw ? [secSw.hex] : [];
    var cvdAcc = accSw !== baseSw ? accSw.hex : '#F4B400';
    var cvdReport = CE.checkColorblindSafety(baseSw.hex, cvdSecs, cvdAcc);
    var cvdScore = cvdReport.overall === 'pass' ? 96 : (cvdReport.rgSafe ? 76 : 40);
    var cvdNote = cvdReport.overall === 'pass'
      ? 'Colors stay clearly distinct for Red-Green (Deuteranopia/Protanopia) and Blue-Yellow (Tritanopia) viewers.'
      : (cvdReport.rgSafe
        ? 'Safe for common Red-Green colorblindness, with minor closeness under Blue-Yellow (Tritanopia).'
        : 'Not safe for Red-Green colorblind viewers — key colors blend together. Use Auto-Fix or add stronger brightness separation.');

    /* ---------- Overall Score & Verdict ---------- */
    var overall = Math.round(
      balanceScore * 0.20 +
      harmony.score * 0.22 +
      comfortScore * 0.22 +
      contrastScore * 0.20 +
      cvdScore * 0.16
    );
    // Cap overall score when a critical dimension severely fails (so neon rainbow or unreadable gray never rates "Good")
    var minMetric = Math.min(balanceScore, harmony.score, comfortScore, contrastScore, cvdScore);
    if (comfortScore <= 30 && harmony.score <= 50) overall = Math.min(overall, 44);
    else if (contrastScore <= 30) overall = Math.min(overall, 46);
    else if (minMetric <= 35) overall = Math.min(overall, 58);

    var verdict, verdictLevel, verdictSummary;
    if (overall >= 84) {
      verdict = 'Excellent'; verdictLevel = 'pass-aaa';
      verdictSummary = 'This color scheme works great — harmonious, well-balanced, comfortable on the eyes, and strong on readability.';
    } else if (overall >= 69) {
      verdict = 'Good'; verdictLevel = 'pass-aa';
      verdictSummary = 'A solid, usable color combination with a couple of small tweaks that would make it even sharper.';
    } else if (overall >= 52) {
      verdict = 'Average'; verdictLevel = 'pass-large';
      verdictSummary = 'Workable, but there are noticeable issues with harshness, balance, contrast, or colorblind distinction.';
    } else {
      verdict = 'Needs Work'; verdictLevel = 'fail';
      verdictSummary = 'This scheme is likely harsh, cluttered, low-contrast, or hard for colorblind viewers to distinguish. Check the fixes below.';
    }

    // Build tags
    var tags = [
      { label: avgLum < 40 ? 'Dark Theme' : (avgLum > 68 ? 'Light Theme' : 'Mid-Tone'), level: 'neutral' },
      { label: warmPct > coolPct + 12 ? 'Warm-Leaning' : (coolPct > warmPct + 12 ? 'Cool-Leaning' : 'Balanced Temp'), level: 'neutral' },
      { label: cvdReport.rgSafe ? '✓ Colorblind-Safe' : '✕ CVD Clash', level: cvdReport.rgSafe ? 'pass' : 'fail' }
    ].concat(harshTags);
    if (satHues.length >= 4) tags.push({ label: satHues.length + ' Competing Hues', level: 'warn' });

    // Pros & Cons
    var pros = [];
    var cons = [];
    if (balanceScore >= 80) pros.push('Good visual balance with a clear dominant background (' + Math.round(p1) + '%).');
    else cons.push(balanceNote);
    if (harmony.score >= 82) pros.push('Harmonious ' + harmony.label.toLowerCase() + ' relationship.');
    else cons.push(harmony.note);
    if (comfortScore >= 82) pros.push('Comfortable saturation — not harsh or fatiguing on screens.');
    else comfortNotes.forEach(function (n) { cons.push(n); });
    if (contrastScore >= 80) pros.push('Strong readable contrast (' + maxContrastVsBase.toFixed(1) + ':1).');
    else cons.push(contrastNote);
    if (cvdReport.rgSafe) pros.push('Distinct for the most common (red-green) colorblindness types.');
    else cons.push(cvdNote);

    var metrics = [
      { id: 'harmony', label: 'Color Harmony', sub: harmony.label, score: harmony.score, note: harmony.note },
      { id: 'comfort', label: 'Eye Comfort / Softness', sub: highSatPct + '% vivid', score: comfortScore, note: comfortNotes[0] },
      { id: 'contrast', label: 'Contrast & Readability', sub: maxContrastVsBase.toFixed(1) + ':1 max', score: contrastScore, note: contrastNote },
      { id: 'balance', label: '60-30-10 Balance', sub: Math.round(p1) + '/' + Math.round(p2) + '/' + Math.round(p3), score: balanceScore, note: balanceNote },
      { id: 'cvd', label: 'Colorblind Safety', sub: cvdReport.rgSafe ? 'Red-Green OK' : 'Clash Found', score: cvdScore, note: cvdNote }
    ];

    return {
      fileName: fileName || 'Uploaded Image',
      overall: overall,
      verdict: verdict,
      verdictLevel: verdictLevel,
      verdictSummary: verdictSummary,
      swatches: swatches,
      suggested: {
        base: baseSw.hex,
        secondary: secSw.hex,
        secondary2: (swatches.length >= 4 && swatches[2] !== accSw) ? swatches[2].hex : null,
        accent: accSw.hex
      },
      stats: { avgSat: avgSat, avgLum: avgLum, highSatPct: highSatPct, pureWhitePct: pureWhitePct, pureBlackPct: pureBlackPct, warmPct: warmPct, coolPct: coolPct, neutralPct: neutralPct, hasStarkGlare: hasStarkGlare },
      tags: tags,
      metrics: metrics,
      pros: pros,
      cons: cons,
      cvdReport: cvdReport
    };
  }

  function formatReportMarkdown(rep) {
    if (!rep) return '';
    var lines = [
      '# Color Scheme Audit — ' + rep.fileName,
      '',
      '**Overall Score:** ' + rep.overall + '/100 — **' + rep.verdict + '**',
      rep.verdictSummary,
      '',
      '## Detected Palette & Share',
      '| Role | Name | Description | HEX | Share |',
      '| :--- | :--- | :--- | :--- | :---: |'
    ];
    rep.swatches.forEach(function (s) {
      lines.push('| ' + s.role + ' | ' + s.name + ' | ' + s.plain + ' | `' + s.hex + '` | ' + s.pct + '% |');
    });
    lines.push('', '## Score Breakdown');
    rep.metrics.forEach(function (m) {
      lines.push('- **' + m.label + ' (' + m.score + '/100 — ' + m.sub + '):** ' + m.note);
    });
    if (rep.pros.length) {
      lines.push('', '## What Works Well');
      rep.pros.forEach(function (p) { lines.push('- ' + p); });
    }
    if (rep.cons.length) {
      lines.push('', '## How to Improve');
      rep.cons.forEach(function (c) { lines.push('- ' + c); });
    }
    return lines.join('\n');
  }

  global.ImageAnalyzer = {
    analyzeImagePixels: analyzeImagePixels,
    formatReportMarkdown: formatReportMarkdown
  };
})(window);
