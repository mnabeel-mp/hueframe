/**
 * ChromaFrame — Palette Exporter (CSS, Tailwind, JSON, Sheet, After Effects, PNG)
 */
(function (global) {
  'use strict';

  function slugify(name) {
    return (name || 'color-scheme')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'color-scheme';
  }

  function normalizeOpts(tokens, opts) {
    var hasSec2 = Boolean(tokens.secondary2);
    var defShares = hasSec2 ? [60, 20, 10, 10] : [60, 30, 10];
    var inc = (opts && opts.include) || {};
    var shares = (opts && Array.isArray(opts.shares) && opts.shares.length === defShares.length) ? opts.shares : defShares;
    return {
      shares: shares,
      ratioStr: shares.join('/'),
      include: {
        core: inc.core !== false,
        accent: inc.accent !== false,
        text: inc.text !== false,
        gradients: inc.gradients !== false,
        comments: inc.comments !== false
      }
    };
  }

  function getPaletteEntries(tokens, opts) {
    var CE = global.ColorEngine;
    var hasSec2 = Boolean(tokens.secondary2);
    var o = normalizeOpts(tokens, opts);
    var entries = [
      { key: 'base', label: 'Dominant / Base', pct: o.shares[0] + '%', hex: tokens.base, name: CE.getColorName(tokens.base) },
      { key: 'secondary', label: hasSec2 ? 'Secondary 1' : 'Secondary', pct: o.shares[1] + '%', hex: tokens.secondary1, name: CE.getColorName(tokens.secondary1) }
    ];
    if (hasSec2) {
      entries.push({ key: 'secondary-2', label: 'Secondary 2', pct: o.shares[2] + '%', hex: tokens.secondary2, name: CE.getColorName(tokens.secondary2) });
    }
    entries.push({ key: 'accent', label: 'Accent', pct: o.shares[o.shares.length - 1] + '%', hex: tokens.accent, name: CE.getColorName(tokens.accent) });
    return entries;
  }

  function toCss(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var grads = CE.getGradientOptions(tokens);
    var glow = grads.find(function (g) { return g.id === 'studio-glow'; }) || grads[0];
    var mesh = grads.find(function (g) { return g.id === 'aurora-mesh'; }) || grads[0];
    var accG = grads.find(function (g) { return g.id === 'accent-cta'; }) || grads[0];
    var lines = [];
    if (inc.comments) lines.push('/* ' + (name || 'ChromaFrame Palette') + ' (' + o.ratioStr + ') */');
    lines.push(':root {');
    if (inc.core) {
      if (inc.comments) lines.push('  /* Core Palette */');
      lines.push('  --color-base: ' + tokens.base + ';' + (inc.comments ? ' /* ' + CE.getColorName(tokens.base) + ' (' + o.shares[0] + '%) */' : ''));
      lines.push('  --color-secondary: ' + tokens.secondary1 + ';' + (inc.comments ? ' /* ' + CE.getColorName(tokens.secondary1) + ' (' + o.shares[1] + '%) */' : ''));
      if (tokens.secondary2) {
        lines.push('  --color-secondary-2: ' + tokens.secondary2 + ';' + (inc.comments ? ' /* ' + CE.getColorName(tokens.secondary2) + ' (' + o.shares[2] + '%) */' : ''));
      }
      lines.push('  --color-surface-elevated: ' + tokens.baseElevated + ';');
    }
    if (inc.accent) {
      var accPct = o.shares[o.shares.length - 1];
      lines.push('  --color-accent: ' + tokens.accent + ';' + (inc.comments ? ' /* ' + CE.getColorName(tokens.accent) + ' (' + accPct + '%) */' : ''));
      lines.push('  --color-accent-hover: ' + tokens.accentHover + ';');
    }
    if (inc.text) {
      if (lines.length > 2) lines.push('');
      if (inc.comments) lines.push('  /* Text Tokens (WCAG Checked) */');
      lines.push(
        '  --color-text-primary: ' + tokens.textPrimary + ';',
        '  --color-text-muted: ' + tokens.textMuted + ';',
        '  --color-border-control: ' + tokens.borderControlOnBase + '; /* WCAG 2.2 SC 1.4.11 >= 3:1 */',
        '  --color-focus-ring: ' + tokens.focusRingOnBase + ';     /* WCAG 2.2 SC 2.4.13 >= 3:1 */',
        '  --color-on-secondary: ' + tokens.onSecondary1 + ';',
        '  --color-on-secondary-muted: ' + tokens.onSecondary1Muted + ';'
      );
      if (tokens.secondary2) {
        lines.push('  --color-on-secondary-2: ' + tokens.onSecondary2 + ';');
        lines.push('  --color-on-secondary-2-muted: ' + tokens.onSecondary2Muted + ';');
      }
      if (inc.accent) {
        lines.push(
          '  --color-on-accent: ' + tokens.onAccent + ';',
          '  --color-accent-text-on-base: ' + tokens.accentTextOnBase + ';',
          '  --color-accent-text-on-secondary: ' + tokens.accentTextOnSec1 + ';'
        );
      }
    }
    if (inc.gradients) {
      if (lines.length > 2) lines.push('');
      if (inc.comments) lines.push('  /* Ready-to-Use Gradients */');
      lines.push(
        '  --gradient-brand: ' + (activeGrad ? activeGrad.css : grads[0].css) + ';',
        '  --gradient-glow: ' + glow.css + ';',
        '  --gradient-mesh: ' + mesh.css + ';',
        '  --gradient-accent: ' + accG.css + ';'
      );
    }
    lines.push('}');
    return lines.join('\n');
  }

  function toTailwind(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var grads = CE.getGradientOptions(tokens);
    var mesh = grads.find(function (g) { return g.id === 'aurora-mesh'; }) || grads[0];
    var brandGrad = activeGrad ? activeGrad.css : grads[0].css;
    var lines = [];
    if (inc.comments) lines.push('// ' + (name || 'ChromaFrame Palette') + ' (' + o.ratioStr + ') — tailwind.config.js');
    lines.push('module.exports = {', '  theme: {', '    extend: {');
    if (inc.core || inc.accent || inc.text) {
      lines.push('      colors: {', '        brand: {');
      if (inc.core) {
        lines.push('          base: "' + tokens.base + '",', '          surface: "' + tokens.baseElevated + '",', '          secondary: "' + tokens.secondary1 + '",');
        if (tokens.secondary2) lines.push('          secondaryAlt: "' + tokens.secondary2 + '",');
      }
      if (inc.accent) {
        lines.push('          accent: "' + tokens.accent + '",', '          accentHover: "' + tokens.accentHover + '",');
      }
      if (inc.text) {
        lines.push(
          '          ink: "' + tokens.textPrimary + '",',
          '          muted: "' + tokens.textMuted + '",',
          '          borderControl: "' + tokens.borderControlOnBase + '",',
          '          focusRing: "' + tokens.focusRingOnBase + '",',
          '          onSecondary: "' + tokens.onSecondary1 + '",',
          '          onSecondaryMuted: "' + tokens.onSecondary1Muted + '",'
        );
        if (inc.accent) {
          lines.push('          onAccent: "' + tokens.onAccent + '",', '          accentText: "' + tokens.accentTextOnBase + '",');
        }
      }
      lines.push('        },', '      },');
    }
    if (inc.gradients) {
      lines.push(
        '      backgroundImage: {',
        '        brand: "' + brandGrad + '",',
        '        brandMesh: "' + mesh.css + '",',
        '      },'
      );
    }
    lines.push('    },', '  },', '};');
    return lines.join('\n');
  }

  function toJson(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var grads = CE.getGradientOptions(tokens);
    var mesh = grads.find(function (g) { return g.id === 'aurora-mesh'; }) || grads[0];
    var glow = grads.find(function (g) { return g.id === 'studio-glow'; }) || grads[0];
    var hasSec2 = Boolean(tokens.secondary2);
    var obj = { name: name || 'Untitled Palette', ratio: o.ratioStr };
    if (inc.core || inc.accent) {
      obj.colors = {};
      if (inc.core) {
        obj.colors.base = { hex: tokens.base, name: CE.getColorName(tokens.base), plain: CE.describeColorPlain(tokens.base), share: o.shares[0] / 100 };
        obj.colors.secondary = { hex: tokens.secondary1, name: CE.getColorName(tokens.secondary1), plain: CE.describeColorPlain(tokens.secondary1), share: o.shares[1] / 100 };
        if (hasSec2) obj.colors.secondary2 = { hex: tokens.secondary2, name: CE.getColorName(tokens.secondary2), plain: CE.describeColorPlain(tokens.secondary2), share: o.shares[2] / 100 };
      }
      if (inc.accent) {
        obj.colors.accent = { hex: tokens.accent, name: CE.getColorName(tokens.accent), plain: CE.describeColorPlain(tokens.accent), share: o.shares[o.shares.length - 1] / 100 };
      }
    }
    if (inc.text) {
      obj.tokens = {
        surfaceElevated: tokens.baseElevated,
        textPrimary: tokens.textPrimary,
        textMuted: tokens.textMuted,
        borderControl: tokens.borderControlOnBase,
        focusRing: tokens.focusRingOnBase,
        onSecondary: tokens.onSecondary1,
        onSecondaryMuted: tokens.onSecondary1Muted
      };
      if (hasSec2) {
        obj.tokens.onSecondary2 = tokens.onSecondary2;
        obj.tokens.onSecondary2Muted = tokens.onSecondary2Muted;
      }
      if (inc.accent) {
        obj.tokens.onAccent = tokens.onAccent;
        obj.tokens.accentHover = tokens.accentHover;
        obj.tokens.accentTextOnBase = tokens.accentTextOnBase;
      }
    }
    if (inc.gradients) {
      obj.gradients = {
        active: activeGrad ? activeGrad.css : grads[0].css,
        glow: glow.css,
        mesh: mesh.css
      };
    }
    return JSON.stringify(obj, null, 2);
  }

  function toSheet(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var entries = getPaletteEntries(tokens, opts);
    var lines = ['# ' + (name || 'ChromaFrame Palette') + ' (' + o.ratioStr + ')'];
    if (inc.core || inc.accent) {
      lines.push('', '| Role | Share | Name | Description | HEX | RGB |', '| :--- | :---: | :--- | :--- | :--- | :--- |');
      entries.forEach(function (e) {
        if (!inc.core && e.key !== 'accent') return;
        if (!inc.accent && e.key === 'accent') return;
        lines.push('| ' + e.label + ' | ' + e.pct + ' | ' + e.name + ' | ' + CE.describeColorPlain(e.hex) + ' | `' + e.hex + '` | `' + CE.formatRgb(e.hex) + '` |');
      });
    }
    if (inc.text) {
      var textRows = [
        { usage: 'Heading / Primary on Base', fg: tokens.textPrimary, bg: tokens.base },
        { usage: 'Body / Muted on Base', fg: tokens.textMuted, bg: tokens.base },
        { usage: 'Heading on Secondary', fg: tokens.onSecondary1, bg: tokens.secondary1 },
        { usage: 'Body / Muted on Secondary', fg: tokens.onSecondary1Muted, bg: tokens.secondary1 }
      ];
      if (tokens.secondary2) {
        textRows.push(
          { usage: 'Heading on Secondary 2', fg: tokens.onSecondary2, bg: tokens.secondary2 },
          { usage: 'Body / Muted on Secondary 2', fg: tokens.onSecondary2Muted, bg: tokens.secondary2 }
        );
      }
      if (inc.accent) {
        textRows.push(
          { usage: 'Accent Link on Base', fg: tokens.accentTextOnBase, bg: tokens.base },
          { usage: 'Button Text on Accent', fg: tokens.onAccent, bg: tokens.accent }
        );
      }
      lines.push('', '## Recommended Text Colors & Readability', '', '| Usage | Text HEX | On Background | Contrast | WCAG |', '| :--- | :--- | :--- | :---: | :---: |');
      textRows.forEach(function (r) {
        var ratio = CE.contrastRatio(r.fg, r.bg);
        lines.push('| ' + r.usage + ' | `' + r.fg + '` | `' + r.bg + '` | ' + ratio.toFixed(2) + ':1 | ' + CE.wcagGrade(ratio).label + ' |');
      });
    }
    if (inc.gradients) {
      var grads = CE.getGradientOptions(tokens);
      lines.push('', '## Active Gradient', '', '```css', 'background: ' + (activeGrad ? activeGrad.css : grads[0].css) + ';', '```');
    }
    return lines.join('\n');
  }

  function toAfterEffects(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var gStops = (activeGrad && activeGrad.stops && activeGrad.stops.length >= 2) ? activeGrad.stops : [tokens.base, tokens.secondary1, tokens.accent];
    var lines = [];
    if (inc.comments) {
      lines.push('// ' + (name || 'ChromaFrame Palette') + ' — After Effects Expressions', '// Paste into a Color property or a "COLORS" control null.', '');
    }
    if (inc.core) {
      lines.push(
        'const BASE            = hexToRgb("' + tokens.base.slice(1) + '");',
        'const SECONDARY       = hexToRgb("' + tokens.secondary1.slice(1) + '");'
      );
      if (tokens.secondary2) lines.push('const SECONDARY_2     = hexToRgb("' + tokens.secondary2.slice(1) + '");');
    }
    if (inc.accent) {
      lines.push('const ACCENT          = hexToRgb("' + tokens.accent.slice(1) + '");');
    }
    if (inc.text) {
      lines.push(
        'const TEXT_MAIN       = hexToRgb("' + tokens.textPrimary.slice(1) + '");',
        'const TEXT_MUTED      = hexToRgb("' + tokens.textMuted.slice(1) + '");',
        'const TEXT_ON_SEC     = hexToRgb("' + tokens.onSecondary1.slice(1) + '");',
        'const TEXT_ON_SEC_MUT = hexToRgb("' + tokens.onSecondary1Muted.slice(1) + '");'
      );
      if (inc.accent) {
        lines.push('const ON_ACCENT       = hexToRgb("' + tokens.onAccent.slice(1) + '");', 'const ACCENT_LINK     = hexToRgb("' + tokens.accentTextOnBase.slice(1) + '");');
      }
    }
    if (inc.gradients) {
      lines.push('', '// Gradient Ramp (Start -> End):', 'const GRAD_START      = hexToRgb("' + gStops[0].slice(1) + '");', 'const GRAD_END        = hexToRgb("' + gStops[gStops.length - 1].slice(1) + '");');
    }
    return lines.join('\n');
  }

  function toFigmaTokens(tokens, name, activeGrad, opts) {
    var CE = global.ColorEngine;
    var o = normalizeOpts(tokens, opts);
    var inc = o.include;
    var slug = slugify(name);
    var tok = function (hex, desc) {
      return { $type: 'color', $value: hex, $description: desc };
    };
    var group = {};
    if (inc.core) {
      group.base = tok(tokens.base, 'Dominant / Base (' + o.shares[0] + '%) — ' + CE.describeColorPlain(tokens.base));
      group['surface-elevated'] = tok(tokens.baseElevated, 'Elevated card surface');
      group.secondary = tok(tokens.secondary1, 'Secondary (' + o.shares[1] + '%) — ' + CE.describeColorPlain(tokens.secondary1));
      if (tokens.secondary2) {
        group['secondary-2'] = tok(tokens.secondary2, 'Secondary 2 (' + o.shares[2] + '%) — ' + CE.describeColorPlain(tokens.secondary2));
      }
    }
    if (inc.accent) {
      group.accent = tok(tokens.accent, 'Accent (' + o.shares[o.shares.length - 1] + '%) — ' + CE.describeColorPlain(tokens.accent));
      group['accent-hover'] = tok(tokens.accentHover, 'Accent hover state');
    }
    if (inc.text) {
      group['text-primary'] = tok(tokens.textPrimary, 'Primary heading text on Base (WCAG checked)');
      group['text-muted'] = tok(tokens.textMuted, 'Body / muted text on Base (>= 4.5:1)');
      group['on-secondary'] = tok(tokens.onSecondary1, 'Text on Secondary');
      group['on-secondary-muted'] = tok(tokens.onSecondary1Muted, 'Muted text on Secondary');
      group['border-control'] = tok(tokens.borderControlOnBase, 'WCAG 2.2 SC 1.4.11 control border (>= 3:1)');
      group['focus-ring'] = tok(tokens.focusRingOnBase, 'WCAG 2.2 SC 2.4.13 focus ring (>= 3:1)');
      if (inc.accent) {
        group['on-accent'] = tok(tokens.onAccent, 'Button text on Accent');
        group['accent-text'] = tok(tokens.accentTextOnBase, 'AA-safe inline accent link on Base');
      }
    }
    var root = {};
    root[slug] = group;
    return JSON.stringify(root, null, 2);
  }

  function getExportPayload(format, tokens, name, activeGrad, opts) {
    var slug = slugify(name);
    switch (format) {
      case 'tailwind':
        return { code: toTailwind(tokens, name, activeGrad, opts), filename: slug + '.tailwind.js', mime: 'text/javascript' };
      case 'json':
        return { code: toJson(tokens, name, activeGrad, opts), filename: slug + '.tokens.json', mime: 'application/json' };
      case 'figma':
        return { code: toFigmaTokens(tokens, name, activeGrad, opts), filename: slug + '.figma-tokens.json', mime: 'application/json' };
      case 'sheet':
        return { code: toSheet(tokens, name, activeGrad, opts), filename: slug + '.palette.md', mime: 'text/markdown' };
      case 'ae':
        return { code: toAfterEffects(tokens, name, activeGrad, opts), filename: slug + '.ae-colors.jsx', mime: 'text/plain' };
      case 'css':
      default:
        return { code: toCss(tokens, name, activeGrad, opts), filename: slug + '.palette.css', mime: 'text/css' };
    }
  }

  function downloadText(filename, content, mime) {
    var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function downloadPngCard(tokens, name, shares) {
    var CE = global.ColorEngine;
    var hasSec2 = Boolean(tokens.secondary2);
    var sh = (Array.isArray(shares) && shares.length === (hasSec2 ? 4 : 3))
      ? shares
      : (hasSec2 ? [60, 20, 10, 10] : [60, 30, 10]);
    var W = 1600;
    var H = 900;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    // Clean light studio background
    ctx.fillStyle = '#F4F5F7';
    ctx.fillRect(0, 0, W, H);

    // Outer card
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#6B7280';
    ctx.font = '500 18px Inter, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('CHROMAFRAME  ·  COLOR SCHEME SPEC', 96, 118);

    ctx.fillStyle = '#111827';
    ctx.font = '700 42px Inter, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(name || 'Untitled Color Scheme', 96, 168);

    var ratioText = sh.join(' / ') + ' Ratio';
    ctx.fillStyle = '#4B5563';
    ctx.font = '400 20px Inter, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ratioText, W - 96, 164);
    ctx.textAlign = 'left';

    // Proportional Swatch Bar
    var barX = 96;
    var barY = 206;
    var barW = W - 192;
    var barH = 380;

    var blocks = [
      { role: 'DOMINANT / BASE', share: sh[0] / 100, hex: tokens.base, fg: tokens.textPrimary, muted: tokens.textMuted },
      { role: hasSec2 ? 'SECONDARY 1' : 'SECONDARY', share: sh[1] / 100, hex: tokens.secondary1, fg: tokens.onSecondary1, muted: tokens.onSecondary1Muted }
    ];
    if (hasSec2) {
      blocks.push({ role: 'SECONDARY 2', share: sh[2] / 100, hex: tokens.secondary2, fg: tokens.onSecondary2, muted: tokens.onSecondary2Muted });
    }
    blocks.push({ role: 'ACCENT', share: sh[sh.length - 1] / 100, hex: tokens.accent, fg: tokens.onAccent, muted: CE.hexToRgbaString(tokens.onAccent, 0.78) });

    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, 20);
    ctx.clip();

    var curX = barX;
    blocks.forEach(function (b, idx) {
      var bw = idx === blocks.length - 1 ? (barX + barW - curX) : Math.round(barW * b.share);
      ctx.fillStyle = b.hex;
      ctx.fillRect(curX, barY, bw, barH);

      ctx.fillStyle = b.fg;
      ctx.font = '700 ' + (b.share >= 0.2 ? '34' : '24') + 'px Inter, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(Math.round(b.share * 100) + '%', curX + 20, barY + 50);

      if (bw >= 170) {
        ctx.fillStyle = b.muted;
        ctx.font = '500 14px Inter, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(b.role, curX + 20, barY + barH - 68);
        ctx.fillStyle = b.fg;
        ctx.font = '700 22px Consolas, ui-monospace, monospace';
        ctx.fillText(b.hex, curX + 20, barY + barH - 38);
        ctx.fillStyle = b.muted;
        ctx.font = '400 16px Inter, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(CE.getColorName(b.hex), curX + 20, barY + barH - 16);
      } else {
        ctx.fillStyle = b.fg;
        ctx.font = '700 17px Consolas, ui-monospace, monospace';
        ctx.fillText(b.hex, curX + 14, barY + barH - 22);
      }
      curX += bw;
    });
    ctx.restore();

    // Subtle border around swatch bar (in case base is pure white)
    drawRoundedRect(ctx, barX, barY, barW, barH, 20);
    ctx.strokeStyle = 'rgba(17,24,39,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Spec cards row below
    var specY = 620;
    var gap = 20;
    var cardW = Math.floor((barW - gap * (blocks.length - 1)) / blocks.length);
    var cardH = 128;

    blocks.forEach(function (b, idx) {
      var cx = barX + idx * (cardW + gap);
      drawRoundedRect(ctx, cx, specY, cardW, cardH, 14);
      ctx.fillStyle = '#F9FAFB';
      ctx.fill();
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawRoundedRect(ctx, cx + 18, specY + 20, 36, 36, 8);
      ctx.fillStyle = b.hex;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.stroke();

      ctx.fillStyle = '#111827';
      ctx.font = '700 18px Inter, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(CE.getColorName(b.hex), cx + 66, specY + 36);

      ctx.fillStyle = '#6B7280';
      ctx.font = '500 13px Inter, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(b.role + ' · ' + Math.round(b.share * 100) + '%', cx + 66, specY + 56);

      ctx.fillStyle = '#1F2937';
      ctx.font = '400 14px Consolas, ui-monospace, monospace';
      ctx.fillText('HEX  ' + b.hex, cx + 18, specY + 86);
      ctx.fillStyle = '#4B5563';
      ctx.font = '400 13px Consolas, ui-monospace, monospace';
      ctx.fillText(CE.formatRgb(b.hex) + '  ·  ' + CE.formatHsl(b.hex), cx + 18, specY + 108);
    });

    // Brand gradient bar
    var gradY = 762;
    var gBar = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    gBar.addColorStop(0, tokens.base);
    gBar.addColorStop(tokens.secondary2 ? 0.42 : 0.55, tokens.secondary1);
    if (tokens.secondary2) gBar.addColorStop(0.72, tokens.secondary2);
    gBar.addColorStop(1, tokens.accent);
    drawRoundedRect(ctx, barX, gradY, barW, 14, 7);
    ctx.fillStyle = gBar;
    ctx.fill();

    // Footer contrast & recommended text summary
    var cText = CE.contrastRatio(tokens.base, tokens.textPrimary).toFixed(2);
    var cMuted = CE.contrastRatio(tokens.base, tokens.textMuted).toFixed(2);
    var cSec = CE.contrastRatio(tokens.secondary1, tokens.onSecondary1).toFixed(2);
    var cBtn = CE.contrastRatio(tokens.accent, tokens.onAccent).toFixed(2);
    ctx.fillStyle = '#6B7280';
    ctx.font = '400 15px Inter, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(
      'Text Readability:   Heading ' + tokens.textPrimary + ' (' + cText + ':1 ' + CE.wcagGrade(Number(cText)).label + ')   ·   ' +
      'Body ' + tokens.textMuted + ' (' + cMuted + ':1 ' + CE.wcagGrade(Number(cMuted)).label + ')   ·   ' +
      'On Sec ' + tokens.onSecondary1 + ' (' + cSec + ':1)   ·   ' +
      'On Accent ' + tokens.onAccent + ' (' + cBtn + ':1)',
      96, 814
    );

    ctx.textAlign = 'right';
    ctx.fillText('Link ' + tokens.accentTextOnBase + '  ·  Sec Body ' + tokens.onSecondary1Muted, W - 96, 814);
    ctx.textAlign = 'left';

    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = slugify(name) + '-swatch-card.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  }

  function downloadGradientPng(gradObj, name) {
    var CE = global.ColorEngine;
    if (!gradObj) return;
    var W = 1920;
    var H = 1080;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var stops = gradObj.stops && gradObj.stops.length ? gradObj.stops : ['#0D1B2A', '#1B4965'];

    if (gradObj.type === 'mesh' && gradObj.meshOrbs) {
      ctx.fillStyle = gradObj.meshOrbs.base;
      ctx.fillRect(0, 0, W, H);
      var maxDim = Math.max(W, H);
      gradObj.meshOrbs.orbs.forEach(function (o) {
        var cx = o.x * W;
        var cy = o.y * H;
        var rad = o.r * maxDim;
        var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        rg.addColorStop(0, CE.hexToRgbaString(o.color, o.alpha));
        rg.addColorStop(1, CE.hexToRgbaString(o.color, 0));
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
      });
    } else if (gradObj.type === 'radial') {
      var r = Math.hypot(W, H) * 0.72;
      var rg2 = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, r);
      stops.forEach(function (c, i) {
        rg2.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c);
      });
      ctx.fillStyle = rg2;
      ctx.fillRect(0, 0, W, H);
    } else if (gradObj.type === 'conic' && typeof ctx.createConicGradient === 'function') {
      var radAngle = ((gradObj.angle || 140) - 90) * Math.PI / 180;
      var cg = ctx.createConicGradient(radAngle, W / 2, H / 2);
      stops.forEach(function (c, i) {
        cg.addColorStop(i / stops.length, c);
      });
      cg.addColorStop(1, stops[0]);
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, W, H);
    } else {
      var deg = (gradObj.angle !== undefined ? gradObj.angle : 135);
      var rad2 = (deg - 90) * Math.PI / 180;
      var len = Math.abs(W * Math.cos(rad2)) + Math.abs(H * Math.sin(rad2));
      var x0 = W / 2 - Math.cos(rad2) * len / 2;
      var y0 = H / 2 - Math.sin(rad2) * len / 2;
      var x1 = W / 2 + Math.cos(rad2) * len / 2;
      var y1 = H / 2 + Math.sin(rad2) * len / 2;
      var lg = ctx.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(function (c, i) {
        lg.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c);
      });
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
    }

    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = slugify((name || 'palette') + '-' + (gradObj.name || 'gradient')) + '-1080p.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  }

  /**
   * Builds a pure binary Adobe Swatch Exchange (.ase) v1.0 file for Photoshop / Illustrator / InDesign.
   */
  function buildAseBuffer(tokens, name) {
    var CE = global.ColorEngine;
    var swatches = [
      { label: 'Base - ' + CE.getColorName(tokens.base), hex: tokens.base },
      { label: 'Secondary - ' + CE.getColorName(tokens.secondary1), hex: tokens.secondary1 }
    ];
    if (tokens.secondary2) {
      swatches.push({ label: 'Secondary 2 - ' + CE.getColorName(tokens.secondary2), hex: tokens.secondary2 });
    }
    swatches.push(
      { label: 'Accent - ' + CE.getColorName(tokens.accent), hex: tokens.accent },
      { label: 'Text Primary', hex: tokens.textPrimary },
      { label: 'Text Muted', hex: tokens.textMuted },
      { label: 'On Accent', hex: tokens.onAccent },
      { label: 'Border Control', hex: tokens.borderControlOnBase },
      { label: 'Focus Ring', hex: tokens.focusRingOnBase }
    );

    var groupName = (name || 'ChromaFrame Palette').slice(0, 60);
    var utf16Len = function (s) { return (s.length + 1) * 2; };
    var totalBlocks = swatches.length + 2; // group start + colors + group end

    // Calculate byte size
    var size = 12; // 'ASEF' + 1.0 + blockCount
    size += 6 + 2 + utf16Len(groupName); // group start (type 2 + len 4 + nameLen 2 + utf16)
    swatches.forEach(function (sw) {
      size += 6 + 2 + utf16Len(sw.label) + 4 + 12 + 2; // 'RGB ' (4) + 3 floats (12) + colorType (2)
    });
    size += 6; // group end

    var buf = new ArrayBuffer(size);
    var dv = new DataView(buf);
    var off = 0;

    function writeAscii(str) {
      for (var i = 0; i < str.length; i++) dv.setUint8(off++, str.charCodeAt(i));
    }
    function writeUtf16Be(str) {
      dv.setUint16(off, str.length + 1, false); off += 2;
      for (var i = 0; i < str.length; i++) {
        dv.setUint16(off, str.charCodeAt(i), false); off += 2;
      }
      dv.setUint16(off, 0, false); off += 2;
    }

    // Header
    writeAscii('ASEF');
    dv.setUint16(off, 1, false); off += 2;
    dv.setUint16(off, 0, false); off += 2;
    dv.setUint32(off, totalBlocks, false); off += 4;

    // Group start (0xC001)
    dv.setUint16(off, 0xC001, false); off += 2;
    dv.setUint32(off, 2 + utf16Len(groupName), false); off += 4;
    writeUtf16Be(groupName);

    // Color entries (0x0001)
    swatches.forEach(function (sw) {
      var rgb = CE.hexToRgb(sw.hex);
      var blockLen = 2 + utf16Len(sw.label) + 4 + 12 + 2;
      dv.setUint16(off, 0x0001, false); off += 2;
      dv.setUint32(off, blockLen, false); off += 4;
      writeUtf16Be(sw.label);
      writeAscii('RGB ');
      dv.setFloat32(off, rgb.r / 255, false); off += 4;
      dv.setFloat32(off, rgb.g / 255, false); off += 4;
      dv.setFloat32(off, rgb.b / 255, false); off += 4;
      dv.setUint16(off, 0, false); off += 2; // 0 = Global swatch
    });

    // Group end (0xC002)
    dv.setUint16(off, 0xC002, false); off += 2;
    dv.setUint32(off, 0, false); off += 4;

    return buf;
  }

  function downloadAseFile(tokens, name) {
    var buf = buildAseBuffer(tokens, name);
    var blob = new Blob([buf], { type: 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = slugify(name) + '.ase';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  global.ExportTools = {
    getExportPayload: getExportPayload,
    downloadText: downloadText,
    downloadPngCard: downloadPngCard,
    downloadGradientPng: downloadGradientPng,
    buildAseBuffer: buildAseBuffer,
    downloadAseFile: downloadAseFile
  };
})(window);
