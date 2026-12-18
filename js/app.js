/**
 * HueFrame — Main Application Controller
 */
(function (global) {
  'use strict';

  var CE = global.ColorEngine;
  var IA = global.ImageAnalyzer;
  var BT = global.BrandTemplates;
  var PR = global.PreviewRenderer;
  var EX = global.ExportTools;

  var STORAGE_KEY = 'hueframe_saved_palettes_v1';
  var THEME_KEY = 'hueframe_studio_theme_v1';
  var QS_KEY = 'hueframe_hide_quickstart_v1';
  var CVD_KEY = 'hueframe_cvd_prefs_v1';
  var MODE_KEY = 'hueframe_ui_mode_v1';
  var FONTS_KEY = 'hueframe_live_fonts_v1';

  var PREVIEW_GROUPS = {
    web: [
      { mode: 'ui', label: 'UI' },
      { mode: 'brand', label: 'Brand Kit' }
    ],
    video: [
      { mode: 'video', label: 'Title' },
      { mode: 'thumbnail', label: 'Thumbnail' },
      { mode: 'lower-third', label: 'Lower-3rd' }
    ],
    education: [
      { mode: 'training', slideStyle: 'lesson', label: 'Lesson' },
      { mode: 'training', slideStyle: 'quiz', label: 'Quiz' },
      { mode: 'training', slideStyle: 'flashcard', label: 'Flashcard' }
    ],
    studio: [
      { mode: 'gradients', label: 'Gradients' },
      { mode: 'board', boardStyle: 'pills', label: 'Pills' },
      { mode: 'board', boardStyle: 'spec', label: 'WCAG Spec' },
      { mode: 'board', boardStyle: 'ratio', label: 'Ratio' }
    ],
    audit: [
      { mode: 'readability', label: 'Readability' },
      { mode: 'analyze', label: 'Analyze Image' }
    ]
  };

  function getGroupForMode(mode) {
    var keys = Object.keys(PREVIEW_GROUPS);
    for (var i = 0; i < keys.length; i++) {
      var items = PREVIEW_GROUPS[keys[i]];
      for (var j = 0; j < items.length; j++) {
        if (items[j].mode === mode) return keys[i];
      }
    }
    return 'web';
  }

  var SWATCH_MATRIX = [
    '#FFFFFF','#FAF7F0','#E9D9CA','#D8CFC7','#94A3B8','#475569','#0B0F14',
    '#FEE2E2','#FFEDD5','#FEF3C7','#DCFCE7','#CCFBF1','#DBEAFE','#EDE9FE',
    '#EF4444','#F97316','#F4B400','#22C55E','#06B6D4','#3B82F6','#8B5CF6',
    '#B1223F','#EA662C','#B87514','#1B5845','#0C5459','#1D4ED8','#5F31C4',
    '#6C151E','#7C4D3A','#3D4D22','#0F3D2E','#023341','#0D1B2A','#2E1065',
    '#231C18','#1C1C1C','#02190E','#00221C','#030C2E','#1C1F3A','#0B0424'
  ];

  var CVD_PROFILES = [
    { id: 'none', name: 'Standard Vision', short: 'Colorblind', desc: 'Full color with no filtering or overlays.' },
    { id: 'deuteranopia', name: 'Red-Green Weak (Deuteranopia)', short: 'Deutan', desc: 'Most common (~6% of men). Uses blue/amber cues and flags red/green clashes.' },
    { id: 'protanopia', name: 'Red Blind (Protanopia)', short: 'Protan', desc: 'Reds look darker and blend with greens. Boosts brightness & blue/yellow contrast.' },
    { id: 'tritanopia', name: 'Blue-Yellow Weak (Tritanopia)', short: 'Tritan', desc: 'Blues/greens and yellows/pinks blend. Uses teal/crimson cues and flags blue/yellow clashes.' },
    { id: 'achromatopsia', name: 'Monochrome / Grayscale', short: 'Mono', desc: 'Checks brightness-only separation and relies on shapes, patterns & plain labels.' }
  ];

  var SEC_FILTER_HINTS = {
    all: 'Top pairings sorted by visual harmony and readability with your Base.',
    curated: 'Designer-tested combinations from our Pinterest & brand research.',
    neutral: 'Soft warm creams and tinted dark inks — the easiest way to keep layouts calm.',
    analogous: 'Neighboring colors on the wheel — cohesive and low-fatigue for training & slides.',
    monochromatic: 'Lighter or darker shades of your Base — sleek, minimal, and unified.',
    complementary: 'Opposite sides of the wheel — bold, energetic contrast for marketing & hooks.',
    split: 'Balanced contrast that pops without clashing like a direct opposite.',
    triadic: 'Three evenly spaced hues — lively and expressive for distinct sections.'
  };

  var ACC_FILTER_HINTS = {
    all: 'Best stand-out colors tuned to pop against both your Base and Secondary.',
    curated: 'Verified accent pairings that work smoothly with your chosen Base.',
    cta: 'High-visibility colors designed for buttons, key takeaways, and callouts.',
    complementary: 'Directly opposite your Base — instant focal point for the viewer\'s eye.',
    triadic: 'Energetic, balanced highlights that feel playful without overwhelming.',
    warm: 'Golds, oranges, and corals — naturally draw attention and add warmth.',
    cool: 'Teals, cyans, and violets — feel modern, calm, and trustworthy.',
    subtle: 'Muted, understated highlights for serious, minimalist, or executive themes.'
  };

  function friendlyWcag(grade) {
    if (!grade) return '';
    if (grade.label === 'AAA') return 'Excellent';
    if (grade.label === 'AA') return 'Good';
    if (grade.label === 'AA Large') return 'Large text only';
    return 'Hard to read';
  }

  var state = {
    step: 1,
    goal: 'all',
    base: '#0D1B2A',
    secondaryCount: 1,
    activeSecondarySlot: 0,
    secondaries: ['#1B4965', '#E6F4F1'],
    accent: '#F4B400',
    locks: { sec0: false, sec1: false, accent: false },
    baseFilter: 'all',
    secFilter: 'all',
    accFilter: 'all',
    tempFilter: 'all',
    ratioPreset: '60-30-10',
    pickerMode: 'hsl',
    codeFormat: 'hex',
    extractedColors: [],
    analysisReport: null,
    analysisImageUrl: null,
    spotPicker: { activeSlot: 'fg', fg: null, bg: null, fgPt: null, bgPt: null },
    exportInclude: { core: true, accent: true, text: true, gradients: true, comments: true },
    libraryTab: 'brands',
    presetFilter: 'all',
    brandFilter: 'all',
    brandQuery: '',
    activeBrand: null,
    boardStyle: 'pills',
    slideStyle: 'lesson',
    gradient: {
      presetId: 'aurora-mesh',
      type: 'mesh',
      angle: 135,
      mix: 'full',
      reverse: false,
      soften: false,
      filter: 'all',
      overlay: 'text',
      applyToPreviews: false
    },
    textSurface: 'base',
    textOverrides: {},
    previewMode: 'ui',
    visionMode: 'normal',
    exportFormat: 'css',
    paletteName: 'Cinema Navy & Gold',
    studioTheme: 'light',
    uiMode: 'pro',
    liveFonts: true,
    cvd: { type: 'none', shapes: false, patterns: false, labels: false, okabeStatus: false, safeOnly: false },
    hideQuickStart: false,
    pendingDeleteId: null,
    saved: []
  };

  /* ---------- Undo / Redo History ---------- */
  var historyStack = [];
  var historyIndex = -1;
  var isRestoringHistory = false;

  function snapshotPalette() {
    return JSON.stringify({
      base: state.base,
      secondaryCount: state.secondaryCount,
      secondaries: state.secondaries.slice(),
      accent: state.accent,
      textOverrides: Object.assign({}, state.textOverrides),
      paletteName: state.paletteName,
      activeBrandId: state.activeBrand ? state.activeBrand.id : null
    });
  }

  function pushHistory() {
    if (isRestoringHistory) return;
    var snap = snapshotPalette();
    if (historyIndex >= 0 && historyStack[historyIndex] === snap) return;
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push(snap);
    if (historyStack.length > 35) historyStack.shift();
    historyIndex = historyStack.length - 1;
    updateUndoRedoButtons();
  }

  function restoreHistory(idx) {
    if (idx < 0 || idx >= historyStack.length) return;
    isRestoringHistory = true;
    historyIndex = idx;
    var d = JSON.parse(historyStack[idx]);
    state.base = d.base;
    state.secondaryCount = d.secondaryCount;
    state.secondaries = d.secondaries;
    state.accent = d.accent;
    state.textOverrides = d.textOverrides || {};
    state.paletteName = d.paletteName || 'Untitled Palette';
    state.activeBrand = d.activeBrandId && BT ? (BT.TEMPLATES.find(function (b) { return b.id === d.activeBrandId; }) || null) : null;
    renderAll();
    isRestoringHistory = false;
    updateUndoRedoButtons();
  }

  function updateUndoRedoButtons() {
    if (dom.btnUndo) dom.btnUndo.disabled = historyIndex <= 0;
    if (dom.btnRedo) dom.btnRedo.disabled = historyIndex >= historyStack.length - 1;
  }

  /* ---------- DOM References ---------- */
  var dom = {
    stepper: document.getElementById('stepper'),
    selectorPanel: document.getElementById('selector-panel'),
    previewTabs: document.getElementById('preview-tabs'),
    previewSubtabs: document.getElementById('preview-subtabs'),
    previewStage: document.getElementById('preview-stage'),
    browserChrome: document.getElementById('browser-chrome'),
    canvasTitle: document.getElementById('canvas-palette-title'),
    canvasRatio: document.getElementById('canvas-ratio-badge'),
    btnClearAppliedGrad: document.getElementById('btn-clear-applied-grad'),
    shadeStripLabel: document.getElementById('shade-strip-label'),
    shadeStrip: document.getElementById('shade-strip'),
    swatchStrip: document.getElementById('swatch-strip'),
    contrastStrip: document.getElementById('contrast-strip'),
    visionSelect: document.getElementById('vision-select'),
    btnUndo: document.getElementById('btn-undo'),
    btnRedo: document.getElementById('btn-redo'),
    btnSwap: document.getElementById('btn-swap'),
    btnShuffle: document.getElementById('btn-shuffle'),
    btnOpenLibrary: document.getElementById('btn-open-library'),
    libraryCount: document.getElementById('library-count'),
    btnOpenSaved: document.getElementById('btn-open-saved'),
    savedCount: document.getElementById('saved-count'),
    btnToggleCvdAssist: document.getElementById('btn-toggle-cvd-assist'),
    btnOpenHelp: document.getElementById('btn-open-help'),
    btnToggleStudio: document.getElementById('btn-toggle-studio'),
    iconMoon: document.getElementById('icon-studio-moon'),
    iconSun: document.getElementById('icon-studio-sun'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalTitle: document.getElementById('modal-title'),
    modalSub: document.getElementById('modal-sub'),
    modalBody: document.getElementById('modal-body'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    toastRegion: document.getElementById('toast-region'),
    srAnnouncer: document.getElementById('sr-announcer')
  };

  var lastFocusedEl = null;

  function announce(msg) {
    if (!dom.srAnnouncer) return;
    dom.srAnnouncer.textContent = '';
    setTimeout(function () { dom.srAnnouncer.textContent = msg; }, 30);
  }

  /* ---------- Helpers ---------- */

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function activeSecondaries() {
    return state.secondaryCount === 2
      ? [state.secondaries[0], state.secondaries[1]]
      : [state.secondaries[0]];
  }

  function currentTokens() {
    return CE.deriveThemeTokens(state.base, activeSecondaries(), state.accent, state.textOverrides);
  }

  function resolveActiveGradient(tokens) {
    var t = tokens || currentTokens();
    var g = state.gradient;
    if (g.presetId && g.presetId !== 'custom') {
      var list = CE.getGradientOptions(t);
      var found = list.find(function (item) { return item.id === g.presetId; });
      if (found) return found;
    }
    return CE.buildCustomGradient(t, g);
  }

  function clearTextOverrides(keys) {
    if (!keys) {
      state.textOverrides = {};
      return;
    }
    keys.forEach(function (k) { delete state.textOverrides[k]; });
  }

  function hasAnyTextOverrides() {
    return Object.keys(state.textOverrides).length > 0;
  }

  function showToast(message) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span aria-hidden="true">&#10003;</span><span>' + esc(message) + '</span>';
    dom.toastRegion.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }, 2000);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('Copied ' + (label || text));
      }).catch(function () {
        fallbackCopy(text, label);
      });
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Copied ' + (label || text));
    } catch (e) {
      showToast('Could not copy automatically');
    }
    document.body.removeChild(ta);
  }

  function lockIconSvg(locked) {
    if (locked) {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
    }
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>';
  }

  function loadStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('chromaframe_saved_palettes_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) state.saved = parsed;
      }
      var theme = localStorage.getItem(THEME_KEY);
      if (theme === 'dark' || theme === 'light') {
        state.studioTheme = theme;
      }
      if (localStorage.getItem(QS_KEY) === '1') {
        state.hideQuickStart = true;
      }
      var cvdRaw = localStorage.getItem(CVD_KEY);
      if (cvdRaw) {
        var cvdParsed = JSON.parse(cvdRaw);
        if (cvdParsed && typeof cvdParsed === 'object') {
          state.cvd = Object.assign(state.cvd, cvdParsed);
        }
      }
      var uiMode = localStorage.getItem(MODE_KEY);
      if (uiMode === 'simple' || uiMode === 'pro') {
        state.uiMode = uiMode;
      }
      var lf = localStorage.getItem(FONTS_KEY);
      if (lf === '0') state.liveFonts = false;
    } catch (e) {
      // Ignore storage errors in restricted contexts
    }
  }

  function updateLibraryCount() {
    if (dom.libraryCount) {
      var total = (BT ? BT.TEMPLATES.length : 0) + CE.PRESET_THEMES.length;
      dom.libraryCount.textContent = String(total);
    }
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.saved));
    } catch (e) {
      // Ignore
    }
    updateLibraryCount();
    dom.savedCount.textContent = String(state.saved.length);
  }

  function isCvdActive() {
    var c = state.cvd;
    return c.type !== 'none' || c.shapes || c.patterns || c.labels || c.okabeStatus || c.safeOnly;
  }

  function applyCvdAssist() {
    var c = state.cvd;
    var active = isCvdActive();
    document.documentElement.setAttribute('data-cvd-type', c.type);
    document.documentElement.setAttribute('data-cvd-status', String(Boolean(c.okabeStatus)));
    document.documentElement.setAttribute('data-cvd-patterns', String(Boolean(c.patterns)));
    if (dom.btnToggleCvdAssist) {
      dom.btnToggleCvdAssist.setAttribute('aria-pressed', String(active));
      dom.btnToggleCvdAssist.classList.toggle('is-cvd-on', active);
      var prof = CVD_PROFILES.find(function (p) { return p.id === c.type; }) || CVD_PROFILES[0];
      var lblSpan = dom.btnToggleCvdAssist.querySelector('span');
      if (lblSpan) lblSpan.textContent = active ? (c.type !== 'none' ? 'CVD: ' + prof.short : 'CVD On') : 'Colorblind';
    }
    try {
      localStorage.setItem(CVD_KEY, JSON.stringify(c));
    } catch (e) {
      // Ignore
    }
  }

  function getRatioShares() {
    if (state.secondaryCount === 2) {
      return state.ratioPreset === '50-20-15-15' ? [50, 20, 15, 15] : [60, 20, 10, 10];
    }
    if (state.ratioPreset === '50-25-25') return [50, 25, 25];
    if (state.ratioPreset === '70-20-10') return [70, 20, 10];
    return [60, 30, 10];
  }

  function getExportOpts() {
    return {
      include: state.exportInclude,
      shares: getRatioShares()
    };
  }

  function formatReadout(hex) {
    if (state.codeFormat === 'rgb') return CE.formatRgb(hex);
    if (state.codeFormat === 'hsl') return CE.formatHsl(hex);
    return CE.formatRgb(hex) + ' · ' + CE.formatHsl(hex);
  }

  function applyUiMode() {
    document.documentElement.setAttribute('data-ui-mode', state.uiMode);
    if (state.uiMode === 'simple' && state.pickerMode !== 'hsl') {
      state.pickerMode = 'hsl';
    }
    try {
      localStorage.setItem(MODE_KEY, state.uiMode);
    } catch (e) {
      // Ignore
    }
  }

  var SYSTEM_FONTS = {
    'atlassian sans': true, 'sf pro': true, 'sf pro display': true, 'sf pro text': true,
    'segoe ui': true, 'helvetica neue': true, 'helvetica': true, 'arial': true,
    'georgia': true, 'system ui': true, 'verdana': true, 'times new roman': true
  };
  var SERIF_HINTS = /serif|playfair|merriweather|lora|cormorant|libre baskerville|fraunces|dm serif|bodoni|eb garamond|garamond|crimson|spectral|source serif|bitter|zilla/i;
  var loadedFontsHref = '';

  function cleanFontFamily(raw) {
    return String(raw || '')
      .trim()
      .replace(/\s+(Thin|ExtraLight|Light|Regular|Medium|SemiBold|Bold|ExtraBold|Black|Italic|Variable)$/i, '')
      .replace(/\s+(Thin|ExtraLight|Light|Regular|Medium|SemiBold|Bold|ExtraBold|Black|Italic|Variable)$/i, '')
      .trim();
  }

  function applyPreviewFonts() {
    var rootStyle = document.documentElement.style;
    var pairing = state.activeBrand && state.activeBrand.fontPairing;
    if (!state.liveFonts || !pairing) {
      rootStyle.removeProperty('--pv-font-head');
      rootStyle.removeProperty('--pv-font-body');
      return;
    }
    var parts = pairing.split('+').map(cleanFontFamily).filter(Boolean);
    var head = parts[0] || '';
    var body = parts[1] || head;
    if (!head) {
      rootStyle.removeProperty('--pv-font-head');
      rootStyle.removeProperty('--pv-font-body');
      return;
    }
    var headFallback = SERIF_HINTS.test(head) ? 'Georgia, serif' : 'var(--font-sans)';
    var bodyFallback = SERIF_HINTS.test(body) ? 'Georgia, serif' : 'var(--font-sans)';
    rootStyle.setProperty('--pv-font-head', "'" + head.replace(/'/g, '') + "', " + headFallback);
    rootStyle.setProperty('--pv-font-body', "'" + body.replace(/'/g, '') + "', " + bodyFallback);

    var toLoad = [];
    [head, body].forEach(function (f) {
      var low = f.toLowerCase();
      if (f && !SYSTEM_FONTS[low] && toLoad.indexOf(f) === -1) toLoad.push(f);
    });
    if (!toLoad.length) return;
    var href = 'https://fonts.googleapis.com/css2?' + toLoad.map(function (f) {
      return 'family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@400;500;600;700';
    }).join('&') + '&display=swap';
    if (href === loadedFontsHref) return;
    loadedFontsHref = href;
    var link = document.getElementById('cf-google-fonts');
    if (!link) {
      link = document.createElement('link');
      link.id = 'cf-google-fonts';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function applyStudioTheme() {
    document.documentElement.setAttribute('data-studio-theme', state.studioTheme);
    dom.iconMoon.hidden = state.studioTheme === 'dark';
    dom.iconSun.hidden = state.studioTheme !== 'dark';
    if (dom.btnToggleStudio) {
      dom.btnToggleStudio.setAttribute('aria-pressed', String(state.studioTheme === 'dark'));
    }
    try {
      localStorage.setItem(THEME_KEY, state.studioTheme);
    } catch (e) {
      // Ignore
    }
  }

  function readHash() {
    var h = (window.location.hash || '').replace(/^#/, '');
    if (!h) return;
    var params = new URLSearchParams(h);
    var b = CE.normalizeHex(params.get('b'));
    var s1 = CE.normalizeHex(params.get('s'));
    var s2 = CE.normalizeHex(params.get('s2'));
    var a = CE.normalizeHex(params.get('a'));
    var r = params.get('r');
    var n = params.get('n');
    var ov = params.get('ov');
    if (b) state.base = b;
    if (s1) state.secondaries[0] = s1;
    if (s2) {
      state.secondaries[1] = s2;
      state.secondaryCount = 2;
    }
    if (a) state.accent = a;
    if (r && ['60-30-10', '50-25-25', '70-20-10', '60-20-10-10', '50-20-15-15'].indexOf(r) !== -1) {
      state.ratioPreset = r;
    }
    if (n) state.paletteName = n.slice(0, 48);
    if (ov) {
      try {
        var parsedOv = JSON.parse(ov);
        if (parsedOv && typeof parsedOv === 'object') {
          var cleanOv = {};
          Object.keys(parsedOv).forEach(function (k) {
            var nh = CE.normalizeHex(parsedOv[k]);
            if (nh && /^[a-zA-Z0-9_]{1,28}$/.test(k)) cleanOv[k] = nh;
          });
          state.textOverrides = cleanOv;
        }
      } catch (e) { /* ignore invalid overrides */ }
    }
  }

  function syncHash() {
    try {
      var params = new URLSearchParams();
      params.set('b', state.base.slice(1));
      params.set('s', state.secondaries[0].slice(1));
      if (state.secondaryCount === 2) {
        params.set('s2', state.secondaries[1].slice(1));
      }
      params.set('a', state.accent.slice(1));
      var defRatio = state.secondaryCount === 2 ? '60-20-10-10' : '60-30-10';
      if (state.ratioPreset && state.ratioPreset !== defRatio) {
        params.set('r', state.ratioPreset);
      }
      if (state.paletteName && state.paletteName !== 'Cinema Navy & Gold') {
        params.set('n', state.paletteName.slice(0, 48));
      }
      if (hasAnyTextOverrides()) {
        params.set('ov', JSON.stringify(state.textOverrides));
      }
      history.replaceState(null, '', '#' + params.toString());
    } catch (e) {
      // Ignore if blocked
    }
  }

  /* ---------- Color Adaptation Logic ---------- */

  function adaptDownstreamFromBase() {
    var secOpts = CE.getSecondaryOptions(state.base, state.goal);
    if (!state.locks.sec0 && secOpts.length > 0) {
      state.secondaries[0] = secOpts[0].hex;
      clearTextOverrides(['onSecondary1', 'onSecondary1Muted', 'accentTextOnSec1']);
    }
    if (!state.locks.sec1 && secOpts.length > 1) {
      // Pick a secondary 2 that contrasts nicely with secondary 1
      var pick2 = secOpts[1].hex;
      for (var i = 1; i < secOpts.length; i++) {
        if (CE.colorDistance(secOpts[i].hex, state.secondaries[0]) > 140) {
          pick2 = secOpts[i].hex;
          break;
        }
      }
      state.secondaries[1] = pick2;
      clearTextOverrides(['onSecondary2', 'onSecondary2Muted', 'accentTextOnSec2']);
    }
    adaptAccentIfNeeded(true);
  }

  function adaptAccentIfNeeded(force) {
    if (state.locks.accent) return;
    var accOpts = CE.getAccentOptions(state.base, activeSecondaries(), state.goal);
    if (!accOpts.length) return;
    var tooClose = CE.colorDistance(state.accent, state.base) < 70 ||
      CE.colorDistance(state.accent, state.secondaries[0]) < 60 ||
      CE.contrastRatio(state.accent, state.base) < 2.6;
    if (force || tooClose) {
      state.accent = accOpts[0].hex;
      clearTextOverrides(['onAccent', 'accentTextOnBase', 'accentTextOnSec1', 'accentTextOnSec2']);
    }
  }

  function setBaseColor(hex, autoName) {
    var clean = CE.normalizeHex(hex);
    if (!clean) return;
    state.base = clean;
    clearTextOverrides(['textPrimary', 'textMuted', 'accentTextOnBase']);
    if (autoName) {
      state.paletteName = autoName + ' Scheme';
    }
    adaptDownstreamFromBase();
  }

  function setSecondaryColor(slot, hex) {
    var clean = CE.normalizeHex(hex);
    if (!clean) return;
    state.secondaries[slot] = clean;
    if (slot === 0) clearTextOverrides(['onSecondary1', 'onSecondary1Muted', 'accentTextOnSec1']);
    else clearTextOverrides(['onSecondary2', 'onSecondary2Muted', 'accentTextOnSec2']);
    adaptAccentIfNeeded(false);
  }

  function setAccentColor(hex) {
    var clean = CE.normalizeHex(hex);
    if (!clean) return;
    state.accent = clean;
    clearTextOverrides(['onAccent', 'accentTextOnBase', 'accentTextOnSec1', 'accentTextOnSec2']);
  }

  function updateBrandMark() {
    var bm1 = document.querySelector('.bm-1');
    var bm2 = document.querySelector('.bm-2');
    var bm3 = document.querySelector('.bm-3');
    if (bm1) bm1.style.fill = state.base;
    if (bm2) bm2.style.fill = state.secondaries[0];
    if (bm3) bm3.style.fill = state.accent;
  }

  /* ---------- Renderers ---------- */

  function renderStepper() {
    var secs = activeSecondaries();
    var secDots = secs.map(function (c) {
      return '<span class="step-dot" style="background:' + c + ';"></span>';
    }).join('');

    var sh = getRatioShares();
    var steps = [
      {
        num: 1,
        label: 'Base',
        pct: sh[0] + '%',
        dots: '<span class="step-dot" style="background:' + state.base + ';"></span>'
      },
      {
        num: 2,
        label: state.secondaryCount === 2 ? 'Secondaries' : 'Secondary',
        pct: state.secondaryCount === 2 ? (sh[1] + '+' + sh[2] + '%') : (sh[1] + '%'),
        dots: secDots
      },
      {
        num: 3,
        label: 'Accent',
        pct: sh[sh.length - 1] + '%',
        dots: '<span class="step-dot" style="background:' + state.accent + ';"></span>'
      },
      {
        num: 4,
        label: 'Text',
        pct: 'AA/AAA',
        dots: '<span class="step-dot" style="background:' + currentTokens().textPrimary + ';"></span>'
      },
      {
        num: 5,
        label: 'Export',
        pct: '',
        dots: ''
      }
    ];

    dom.stepper.innerHTML = steps.map(function (s) {
      var done = state.step > s.num;
      var cls = 'step-btn' + (state.step === s.num ? ' is-active' : (done ? ' is-done' : ''));
      return (
        '<button type="button" class="' + cls + '" data-go-step="' + s.num + '" aria-current="' + (state.step === s.num ? 'step' : 'false') + '">' +
          '<span class="step-num">' + (done ? '&#10003;' : s.num) + '</span>' +
          '<span>' + s.label + '</span>' +
          (s.dots ? '<span class="step-dots">' + s.dots + '</span>' : '') +
          (s.pct ? '<span class="step-pct">' + s.pct + '</span>' : '') +
        '</button>'
      );
    }).join('');
  }

  function renderStep1Base() {
    var hsl = CE.hexToHsl(state.base);
    var rgb = CE.formatRgb(state.base);
    var goals = [
      { id: 'all', label: 'All Goals' },
      { id: 'editorial', label: 'Editorial' },
      { id: 'ui', label: 'UI & Brand' },
      { id: 'video', label: 'Video & Motion' },
      { id: 'training', label: 'Training & Slides' }
    ];
    var filters = [
      { id: 'all', label: 'All Tones' },
      { id: 'dark', label: 'Dark Inks' },
      { id: 'light', label: 'Creams & Lights' },
      { id: 'mid', label: 'Heritage Mid' }
    ];

    var bases = CE.CURATED_BASES.filter(function (b) {
      var matchTone = state.baseFilter === 'all' || b.group === state.baseFilter;
      var matchGoal = state.goal === 'all' || !b.goals || b.goals.indexOf(state.goal) !== -1;
      var matchTemp = state.tempFilter === 'all' || CE.getColorTemperature(b.hex) === state.tempFilter;
      return matchTone && matchGoal && matchTemp;
    });
    if (!bases.length) {
      bases = CE.CURATED_BASES.filter(function (b) {
        return state.baseFilter === 'all' || b.group === state.baseFilter;
      });
    }

    var gridHtml = bases.map(function (b) {
      var selected = CE.normalizeHex(b.hex) === state.base;
      var fg = CE.bestTextColor(b.hex, '#111827', '#FFFFFF');
      var pillBg = CE.hexToRgbaString(fg === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.28);
      return (
        '<button type="button" class="base-card' + (selected ? ' is-selected' : '') + '" data-pick-base="' + b.hex + '" data-pick-name="' + esc(b.name) + '" title="' + esc(b.note) + '">' +
          '<div class="base-swatch" style="background:' + b.hex + ';">' +
            '<span class="base-polarity" style="background:' + pillBg + ';color:' + fg + ';">' + b.group + '</span>' +
          '</div>' +
          '<div class="base-info">' +
            '<div class="base-name">' + esc(b.name) + '</div>' +
            '<div class="base-hex">' + b.hex + '</div>' +
            (state.cvd.labels ? '<div class="rec-plain-desc">' + esc(CE.describeColorPlain(b.hex)) + '</div>' : '') +
          '</div>' +
        '</button>'
      );
    }).join('');

    var satGrad = 'linear-gradient(90deg, hsl(' + hsl.h + ', 0%, ' + hsl.l + '%), hsl(' + hsl.h + ', 100%, ' + hsl.l + '%))';
    var lightGrad = 'linear-gradient(90deg, #050507 0%, hsl(' + hsl.h + ', ' + hsl.s + '%, 50%) 50%, #ffffff 100%)';
    var rgbObj = CE.hexToRgb(state.base);
    var hsvObj = CE.hexToHsv(state.base);

    var pickerBodyHtml = '';
    if (state.pickerMode === 'rgb') {
      var rGrad = 'linear-gradient(90deg, rgb(0,' + rgbObj.g + ',' + rgbObj.b + '), rgb(255,' + rgbObj.g + ',' + rgbObj.b + '))';
      var gGrad = 'linear-gradient(90deg, rgb(' + rgbObj.r + ',0,' + rgbObj.b + '), rgb(' + rgbObj.r + ',255,' + rgbObj.b + '))';
      var bGrad = 'linear-gradient(90deg, rgb(' + rgbObj.r + ',' + rgbObj.g + ',0), rgb(' + rgbObj.r + ',' + rgbObj.g + ',255))';
      pickerBodyHtml = (
        '<div class="hsl-sliders">' +
          '<div class="slider-field"><label for="base-r">Red <span id="val-base-r">' + rgbObj.r + '</span></label><input type="range" id="base-r" class="gradient-range" style="background:' + rGrad + ';" min="0" max="255" value="' + rgbObj.r + '"></div>' +
          '<div class="slider-field"><label for="base-g">Green <span id="val-base-g">' + rgbObj.g + '</span></label><input type="range" id="base-g" class="gradient-range" style="background:' + gGrad + ';" min="0" max="255" value="' + rgbObj.g + '"></div>' +
          '<div class="slider-field"><label for="base-b">Blue <span id="val-base-b">' + rgbObj.b + '</span></label><input type="range" id="base-b" class="gradient-range" style="background:' + bGrad + ';" min="0" max="255" value="' + rgbObj.b + '"></div>' +
        '</div>'
      );
    } else if (state.pickerMode === 'spectrum') {
      pickerBodyHtml = (
        '<div class="spectrum-wrap">' +
          '<div class="spectrum-square" id="spectrum-square" tabindex="0" style="background-color:hsl(' + hsvObj.h + ',100%,50%);" role="slider" aria-label="2D color saturation and brightness picker. Use arrow keys to adjust, hold Shift for bigger steps." aria-valuetext="Saturation ' + hsvObj.s + '%, Brightness ' + hsvObj.v + '%">' +
            '<span class="spectrum-thumb" id="spectrum-thumb" style="left:' + hsvObj.s + '%;top:' + (100 - hsvObj.v) + '%;"></span>' +
          '</div>' +
          '<div class="slider-field">' +
            '<label for="spec-hue">Hue <span id="val-spec-h">' + hsvObj.h + '&deg;</span></label>' +
            '<input type="range" id="spec-hue" class="gradient-range is-hue" min="0" max="359" value="' + hsvObj.h + '">' +
            '<div class="hue-landmarks" aria-hidden="true"><span>Red</span><span>Yel</span><span>Grn</span><span>Cyn</span><span>Blu</span><span>Pur</span><span>Red</span></div>' +
          '</div>' +
        '</div>'
      );
    } else if (state.pickerMode === 'grid') {
      pickerBodyHtml = (
        '<div class="swatch-matrix" role="group" aria-label="42-color swatch grid">' +
          SWATCH_MATRIX.map(function (c) {
            var sel = c === state.base;
            return '<button type="button" class="sm-cell' + (sel ? ' is-selected' : '') + '" data-pick-base="' + c + '" style="background:' + c + ';" aria-label="' + esc(CE.describeColorPlain(c) + ' ' + c) + '" title="' + esc(CE.describeColorPlain(c) + ' · ' + c) + '"></button>';
          }).join('') +
        '</div>'
      );
    } else if (state.pickerMode === 'image') {
      var extHtml = state.extractedColors.length
        ? ('<div class="img-extracted-row">' + state.extractedColors.map(function (c) {
            return '<button type="button" class="img-ext-chip" data-pick-base="' + c + '" style="background:' + c + ';color:' + CE.bestTextColor(c) + ';" title="Click to use as Base (' + esc(CE.describeColorPlain(c)) + ')">' + c + '</button>';
          }).join('') + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" class="btn-primary btn-xs" id="btn-apply-img-palette">Apply Top 3</button>' +
            '<button type="button" class="btn-secondary btn-xs" id="btn-open-analyze-from-img">View Full Audit &rarr;</button>' +
          '</div>')
        : '<span class="picker-rgb-mini">Upload a logo, photo, or reference pin — we&rsquo;ll pull 5 dominant colors locally (never leaves your browser).</span>';
      pickerBodyHtml = (
        '<div class="img-picker-box">' +
          '<label class="img-drop-label" for="img-palette-input">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
            '<span>Choose Image (PNG, JPG, WebP)</span>' +
          '</label>' +
          '<input type="file" id="img-palette-input" accept="image/*" hidden>' +
          extHtml +
        '</div>'
      );
    } else {
      pickerBodyHtml = (
        '<div class="hsl-sliders">' +
          '<div class="slider-field">' +
            '<label for="base-h">Hue <span id="val-base-h">' + hsl.h + '&deg;</span></label>' +
            '<input type="range" id="base-h" class="gradient-range is-hue" min="0" max="359" value="' + hsl.h + '">' +
            '<div class="hue-landmarks" aria-hidden="true"><span>Red</span><span>Yel</span><span>Grn</span><span>Cyn</span><span>Blu</span><span>Pur</span><span>Red</span></div>' +
          '</div>' +
          '<div class="slider-field">' +
            '<label for="base-s">Saturation <span id="val-base-s">' + hsl.s + '%</span></label>' +
            '<input type="range" id="base-s" class="gradient-range" style="background:' + satGrad + ';" min="0" max="100" value="' + hsl.s + '">' +
          '</div>' +
          '<div class="slider-field">' +
            '<label for="base-l">Lightness <span id="val-base-l">' + hsl.l + '%</span></label>' +
            '<input type="range" id="base-l" class="gradient-range" style="background:' + lightGrad + ';" min="3" max="98" value="' + hsl.l + '">' +
          '</div>' +
        '</div>'
      );
    }

    var pickerModes = [
      { id: 'hsl', label: 'HSL' },
      { id: 'rgb', label: 'RGB' },
      { id: 'spectrum', label: 'Spectrum' },
      { id: 'grid', label: 'Grid' },
      { id: 'image', label: 'Image' }
    ];
    var hasEyeDropper = typeof window.EyeDropper === 'function';

    var quickStartHtml = '';
    if (!state.hideQuickStart) {
      quickStartHtml = (
        '<div class="quickstart-banner" role="region" aria-label="Quick start guide">' +
          '<div class="qs-top">' +
            '<p class="qs-title">How the 60&ndash;30&ndash;10 rule works</p>' +
            '<button type="button" class="qs-close" id="btn-dismiss-qs" aria-label="Dismiss guide" title="Hide this tip">&times;</button>' +
          '</div>' +
          '<div class="qs-bar" aria-hidden="true">' +
            '<span style="flex:6;background:' + state.base + ';color:' + CE.bestTextColor(state.base) + ';">60% Base</span>' +
            '<span style="flex:3;background:' + state.secondaries[0] + ';color:' + CE.bestTextColor(state.secondaries[0]) + ';">30% Sec</span>' +
            '<span style="flex:1;background:' + state.accent + ';color:' + CE.bestTextColor(state.accent) + ';">10%</span>' +
          '</div>' +
          '<p class="qs-desc">Pick <strong>1 main background</strong>, <strong>1&ndash;2 supporting card colors</strong>, and <strong>1 accent</strong> for buttons &amp; highlights.</p>' +
          '<button type="button" class="qs-link" id="btn-qs-brands">Or start from ' + BT.TEMPLATES.length + ' ready-made brand &amp; education templates &rarr;</button>' +
        '</div>'
      );
    }

    dom.selectorPanel.innerHTML = (
      '<div class="selector-scroll">' +
        quickStartHtml +
        '<div class="step-header" style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
          '<div>' +
            '<div class="step-kicker">Step 1 of 4 <span class="role-chip">60% Background</span></div>' +
            '<h2 class="step-title">Pick your main color</h2>' +
            '<p class="step-desc">Choose your background color first. We&rsquo;ll automatically suggest matching colors for every next step.</p>' +
          '</div>' +
          '<button type="button" class="btn-secondary btn-xs" id="btn-toggle-ui-mode" style="flex-shrink:0;" aria-pressed="' + (state.uiMode === 'simple') + '" title="Switch between Simple (cleaner) and Pro (all controls) mode">' + (state.uiMode === 'simple' ? 'Simple' : 'Pro') + '</button>' +
        '</div>' +

        '<div class="picker-box">' +
          '<div class="compound-picker">' +
            '<div class="compound-dot">' +
              '<input type="color" id="base-color-input" value="' + state.base + '" aria-label="Pick base color">' +
            '</div>' +
            '<input type="text" id="base-hex-input" class="compound-hex" value="' + state.base + '" maxlength="7" aria-label="Base HEX code" aria-invalid="false" aria-describedby="base-hex-error">' +
            '<span class="compound-name" id="base-name-readout">' + esc(CE.getColorName(state.base)) + '</span>' +
            (hasEyeDropper ? '<button type="button" class="compound-btn" id="btn-eyedropper" title="Pick any color from your screen" aria-label="Eyedropper"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22l1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="M15 6l3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3L15 6z"/></svg></button>' : '') +
            '<button type="button" class="compound-btn" data-copy-hex="' + state.base + '" id="btn-copy-base-hex" title="Copy HEX" aria-label="Copy Base HEX">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
            '</button>' +
          '</div>' +
          '<p class="hex-error" id="base-hex-error" hidden>Enter a 6-digit HEX code like #0D1B2A</p>' +
          '<div class="plain-color-desc" id="base-plain-desc"><span class="role-sym" aria-hidden="true">&#9632;</span><span>' + esc(CE.describeColorPlain(state.base)) + '</span></div>' +
          '<div class="picker-mode-tabs pro-only" role="tablist" aria-label="Color picker input mode">' +
            pickerModes.map(function (pm) {
              return '<button type="button" class="pm-btn' + (state.pickerMode === pm.id ? ' is-active' : '') + '" data-picker-mode="' + pm.id + '" role="tab" aria-selected="' + (state.pickerMode === pm.id) + '">' + pm.label + '</button>';
            }).join('') +
          '</div>' +
          pickerBodyHtml +
          '<div class="picker-actions-row">' +
            '<div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
              '<button type="button" class="fmt-toggle-btn" id="btn-cycle-format" title="Switch color readout format">' + state.codeFormat.toUpperCase() + '</button>' +
              '<span class="picker-rgb-mini" id="base-rgb-readout" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(formatReadout(state.base)) + '</span>' +
            '</div>' +
            '<button type="button" class="btn-secondary btn-xs" id="btn-random-base" title="Pick a random starting base">Random</button>' +
          '</div>' +
        '</div>' +

        '<div class="section-label">Project Goal</div>' +
        '<div class="filter-pills" style="margin-bottom:10px;">' +
          goals.map(function (g) {
            return '<button type="button" class="pill-btn' + (state.goal === g.id ? ' is-active' : '') + '" data-set-goal="' + g.id + '">' + g.label + '</button>';
          }).join('') +
        '</div>' +
        (state.goal === 'training' ? '<p class="filter-hint" style="margin-top:-4px;"><button type="button" class="qs-link" id="btn-open-edu-brands">Browse 19 Educational &amp; Dyslexia-Friendly templates &rarr;</button></p>' : '') +

        '<div class="subfilter-row">' +
          filters.map(function (f) {
            return '<button type="button" class="pill-btn' + (state.baseFilter === f.id ? ' is-active' : '') + '" data-base-filter="' + f.id + '">' + f.label + '</button>';
          }).join('') +
          '<select class="ratio-select temp-filter-select" aria-label="Filter by color temperature">' +
            '<option value="all"' + (state.tempFilter === 'all' ? ' selected' : '') + '>All Temps</option>' +
            '<option value="warm"' + (state.tempFilter === 'warm' ? ' selected' : '') + '>Warm</option>' +
            '<option value="cool"' + (state.tempFilter === 'cool' ? ' selected' : '') + '>Cool</option>' +
            '<option value="neutral"' + (state.tempFilter === 'neutral' ? ' selected' : '') + '>Neutral</option>' +
          '</select>' +
        '</div>' +

        '<div class="section-label">Curated Starting Bases</div>' +
        '<div class="base-grid">' + gridHtml + '</div>' +
      '</div>' +

      '<div class="step-footer">' +
        '<span class="step-desc">Next: secondary pairings</span>' +
        '<button type="button" class="btn-primary" data-go-step="2">Secondary &rarr;</button>' +
      '</div>'
    );
  }

  function renderStep2Secondary() {
    var opts = CE.getSecondaryOptions(state.base, state.goal);
    var hasCurated = opts.some(function (o) { return o.curated || (o.harmonies && o.harmonies.indexOf('curated') !== -1); });
    if (state.secFilter === 'curated' && !hasCurated) state.secFilter = 'all';
    var filters = [{ id: 'all', label: 'All' }];
    if (hasCurated) filters.push({ id: 'curated', label: '★ Curated' });
    filters.push(
      { id: 'neutral', label: 'Creams & Inks' },
      { id: 'analogous', label: 'Analogous' },
      { id: 'monochromatic', label: 'Monochromatic' },
      { id: 'complementary', label: 'Complementary' },
      { id: 'split', label: 'Split-Comp' },
      { id: 'triadic', label: 'Triadic' }
    );

    var filtered = opts.filter(function (o) {
      var matchHarm = state.secFilter === 'all' || o.harmony === state.secFilter || (o.harmonies && o.harmonies.indexOf(state.secFilter) !== -1);
      var matchTemp = state.tempFilter === 'all' || CE.getColorTemperature(o.hex) === state.tempFilter;
      var matchSafe = !state.cvd.safeOnly || CE.isPairCvdSafe(o.hex, [state.base], state.cvd.type);
      return matchHarm && matchTemp && matchSafe;
    });

    var currentSlotHex = state.secondaries[state.activeSecondarySlot];
    var baseFg = CE.bestTextColor(state.base, '#111827', '#FFFFFF');

    var cardsHtml = filtered.map(function (o) {
      var selected = o.hex === currentSlotHex;
      var secFg = CE.bestTextColor(o.hex, '#111827', '#FFFFFF');
      var tagBg = CE.hexToRgbaString(secFg === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.24);
      var ratioStr = o.contrastVsBase.toFixed(1) + ':1';
      return (
        '<button type="button" class="rec-card' + (selected ? ' is-selected' : '') + '" data-pick-secondary="' + o.hex + '">' +
          '<div class="rec-swatch-dual">' +
            '<div class="rec-swatch-dual-base" style="background:' + state.base + ';color:' + baseFg + ';">Base</div>' +
            '<div class="rec-swatch-dual-sec" style="background:' + o.hex + ';color:' + secFg + ';">' +
              '<span class="rec-tag" style="background:' + tagBg + ';color:' + secFg + ';">' + esc(o.tone) + '</span>' +
              (selected ? '<span style="font-size:13px;font-weight:700;">&#10003;</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="rec-body">' +
            '<div class="rec-top">' +
              '<span class="rec-name">' + esc(o.name) + '</span>' +
              '<span class="rec-hex">' + o.hex + '</span>' +
            '</div>' +
            '<div class="rec-note">' + esc(o.useCase) + '</div>' +
            (state.cvd.labels
              ? '<div class="rec-foot"><span class="rec-plain-desc">' + esc(CE.describeColorPlain(o.hex)) + '</span><span class="cvd-safe-chip' + (CE.isPairCvdSafe(o.hex, [state.base], state.cvd.type) ? '' : ' is-warn') + '">' + (CE.isPairCvdSafe(o.hex, [state.base], state.cvd.type) ? '&#10003; Safe' : '&#9650; Close') + '</span></div>'
              : '') +
            '<div class="rec-foot">' +
              '<span class="rec-harmony' + (o.curated ? ' is-curated' : '') + '">' + (o.curated ? '★ ' : '') + esc(o.harmonyLabel) + '</span>' +
              '<span class="badge-wcag ' + o.wcagVsBase.level + '" title="Contrast vs Base">' + ratioStr + ' ' + o.wcagVsBase.label + '</span>' +
            '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var slotsHtml = '';
    if (state.secondaryCount === 2) {
      slotsHtml = (
        '<div class="slot-cards">' +
          '<button type="button" class="slot-card' + (state.activeSecondarySlot === 0 ? ' is-active' : '') + '" data-sec-slot="0">' +
            '<span class="slot-swatch" style="background:' + state.secondaries[0] + ';"></span>' +
            '<div>' +
              '<div class="slot-title">Secondary 1 &middot; 20%</div>' +
              '<div class="slot-sub">' + state.secondaries[0] + '</div>' +
            '</div>' +
          '</button>' +
          '<button type="button" class="slot-card' + (state.activeSecondarySlot === 1 ? ' is-active' : '') + '" data-sec-slot="1">' +
            '<span class="slot-swatch" style="background:' + state.secondaries[1] + ';"></span>' +
            '<div>' +
              '<div class="slot-title">Secondary 2 &middot; 10%</div>' +
              '<div class="slot-sub">' + state.secondaries[1] + '</div>' +
            '</div>' +
          '</button>' +
        '</div>'
      );
    }

    // Step 2: Secondary wrap with selector-scroll
    dom.selectorPanel.innerHTML = (
      '<div class="selector-scroll">' +
        '<div class="step-header">' +
          '<div>' +
            '<div class="step-kicker">Step 2 of 4 <span class="role-chip">30% Structure</span></div>' +
          '<h2 class="step-title">Choose Secondary Color' + (state.secondaryCount === 2 ? 's' : '') + '</h2>' +
          '<p class="step-desc">Generated to pair cleanly with your Base for cards, sidebars, slide blocks, and lower-thirds.</p>' +
        '</div>' +
      '</div>' +

      '<div class="anchor-bar">' +
        '<span class="anchor-label">Base:</span>' +
        '<button type="button" class="anchor-chip" data-go-step="1" title="Click to change Base">' +
          '<span class="anchor-dot" style="background:' + state.base + ';"></span>' +
          '<span>' + esc(CE.getColorName(state.base)) + '</span>' +
          '<span class="anchor-hex">' + state.base + '</span>' +
        '</button>' +
      '</div>' +

      '<div class="mode-row">' +
        '<span class="section-label" style="margin:0;">Count &amp; Ratio</span>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<div class="segmented" role="group" aria-label="Number of secondary colors">' +
            '<button type="button" class="seg-btn' + (state.secondaryCount === 1 ? ' is-active' : '') + '" data-sec-count="1">1 Sec</button>' +
            '<button type="button" class="seg-btn' + (state.secondaryCount === 2 ? ' is-active' : '') + '" data-sec-count="2">2 Sec</button>' +
          '</div>' +
          '<select id="ratio-preset-select" class="ratio-select pro-only" aria-label="Color proportion ratio">' +
            (state.secondaryCount === 1
              ? '<option value="60-30-10"' + (state.ratioPreset === '60-30-10' ? ' selected' : '') + '>60/30/10 Classic</option>' +
                '<option value="50-25-25"' + (state.ratioPreset === '50-25-25' ? ' selected' : '') + '>50/25/25 Bold</option>' +
                '<option value="70-20-10"' + (state.ratioPreset === '70-20-10' ? ' selected' : '') + '>70/20/10 Airy</option>'
              : '<option value="60-20-10-10"' + (state.ratioPreset !== '50-20-15-15' ? ' selected' : '') + '>60/20/10/10</option>' +
                '<option value="50-20-15-15"' + (state.ratioPreset === '50-20-15-15' ? ' selected' : '') + '>50/20/15/15</option>') +
          '</select>' +
        '</div>' +
      '</div>' +

      slotsHtml +

      '<div class="subfilter-row">' +
        '<select class="ratio-select temp-filter-select" aria-label="Filter secondary colors by temperature">' +
          '<option value="all"' + (state.tempFilter === 'all' ? ' selected' : '') + '>All Temps</option>' +
          '<option value="warm"' + (state.tempFilter === 'warm' ? ' selected' : '') + '>Warm</option>' +
          '<option value="cool"' + (state.tempFilter === 'cool' ? ' selected' : '') + '>Cool</option>' +
          '<option value="neutral"' + (state.tempFilter === 'neutral' ? ' selected' : '') + '>Neutral</option>' +
        '</select>' +
        '<button type="button" class="pill-btn is-safe-pill' + (state.cvd.safeOnly ? ' is-active' : '') + '" data-toggle-safe-only="1" aria-pressed="' + state.cvd.safeOnly + '" title="Hide options that clash for colorblind viewers">&#10003; Safe Only</button>' +
      '</div>' +

      '<div class="filter-pills">' +
        filters.map(function (f) {
          return '<button type="button" class="pill-btn' + (state.secFilter === f.id ? ' is-active' : '') + '" data-sec-filter="' + f.id + '" aria-pressed="' + (state.secFilter === f.id) + '">' + f.label + '</button>';
        }).join('') +
      '</div>' +
      '<p class="filter-hint">' + esc(SEC_FILTER_HINTS[state.secFilter] || '') + '</p>' +

      '<div class="rec-grid">' + (cardsHtml || '<div class="empty-state" style="grid-column:1/-1;padding:18px;">No colors match these filters. <button type="button" class="qs-link" data-reset-rec-filters="1" style="display:inline;margin-left:4px;">Show all</button></div>') + '</div>' +

      '<div class="section-label" style="margin-top:14px;">Or enter a custom ' + (state.secondaryCount === 2 ? 'Secondary ' + (state.activeSecondarySlot + 1) : 'Secondary') + '</div>' +
      '<div class="compound-picker">' +
        '<div class="compound-dot"><input type="color" id="sec-color-input" value="' + currentSlotHex + '" aria-label="Pick custom secondary color"></div>' +
        '<input type="text" id="sec-hex-input" class="compound-hex" value="' + currentSlotHex + '" maxlength="7" aria-label="Custom secondary HEX" aria-invalid="false" aria-describedby="sec-hex-error">' +
        '<span class="compound-name" id="sec-name-readout">' + esc(CE.getColorName(currentSlotHex)) + '</span>' +
        '<button type="button" class="compound-btn" data-copy-hex="' + currentSlotHex + '" title="Copy HEX" aria-label="Copy Secondary HEX"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '</div>' +
      '<p class="hex-error" id="sec-hex-error" hidden>Enter a 6-digit HEX code like #1B4965</p>' +
      '</div>' +

      '<div class="step-footer">' +
        '<button type="button" class="btn-secondary" data-go-step="1">&larr; Back to Base</button>' +
        '<button type="button" class="btn-primary" data-go-step="3">Select Accent &rarr;</button>' +
      '</div>'
    );
  }

  function renderStep3Accent() {
    var secs = activeSecondaries();
    var opts = CE.getAccentOptions(state.base, secs, state.goal);
    var hasCurated = opts.some(function (o) { return o.curated || (o.strategies && o.strategies.indexOf('curated') !== -1); });
    if (state.accFilter === 'curated' && !hasCurated) state.accFilter = 'all';
    var filters = [{ id: 'all', label: 'All' }];
    if (hasCurated) filters.push({ id: 'curated', label: '★ Curated' });
    filters.push(
      { id: 'cta', label: 'High-Impact CTA' },
      { id: 'complementary', label: 'Complementary' },
      { id: 'triadic', label: 'Triadic / Split' },
      { id: 'warm', label: 'Warm' },
      { id: 'cool', label: 'Cool' },
      { id: 'subtle', label: 'Subtle / Editorial' }
    );

    var filtered = opts.filter(function (o) {
      var matchStrat = state.accFilter === 'all' || o.strategy === state.accFilter || (o.strategies && o.strategies.indexOf(state.accFilter) !== -1);
      var matchTemp = state.tempFilter === 'all' || CE.getColorTemperature(o.hex) === state.tempFilter;
      var matchSafe = !state.cvd.safeOnly || CE.isPairCvdSafe(o.hex, [state.base].concat(secs), state.cvd.type);
      return matchStrat && matchTemp && matchSafe;
    });

    var anchorSecsHtml = secs.map(function (c, idx) {
      return (
        '<button type="button" class="anchor-chip" data-go-step="2" title="Click to change Secondary">' +
          '<span class="anchor-dot" style="background:' + c + ';"></span>' +
          '<span>' + (secs.length === 2 ? 'Sec ' + (idx + 1) : 'Sec') + '</span>' +
          '<span class="anchor-hex">' + c + '</span>' +
        '</button>'
      );
    }).join('');

    var cardsHtml = filtered.map(function (o) {
      var selected = o.hex === state.accent;
      var ratioStr = o.contrastVsBase.toFixed(1) + ':1';
      return (
        '<button type="button" class="rec-card' + (selected ? ' is-selected' : '') + '" data-pick-accent="' + o.hex + '">' +
          '<div class="rec-accent-stage" style="background:' + state.base + ';">' +
            '<span class="rec-mini-btn" style="background:' + o.hex + ';color:' + o.onAccent + ';">' +
              'Action' + (selected ? ' &#10003;' : ' &rarr;') +
            '</span>' +
            '<span class="rec-accent-dot" style="background:' + o.hex + ';" title="' + o.hex + '"></span>' +
          '</div>' +
          '<div class="rec-body">' +
            '<div class="rec-top">' +
              '<span class="rec-name">' + esc(o.name) + '</span>' +
              '<span class="rec-hex">' + o.hex + '</span>' +
            '</div>' +
            '<div class="rec-note">' + esc(o.useCase) + '</div>' +
            (state.cvd.labels
              ? '<div class="rec-foot"><span class="rec-plain-desc">' + esc(CE.describeColorPlain(o.hex)) + '</span><span class="cvd-safe-chip' + (CE.isPairCvdSafe(o.hex, [state.base], state.cvd.type) ? '' : ' is-warn') + '">' + (CE.isPairCvdSafe(o.hex, [state.base], state.cvd.type) ? '&#10003; Safe' : '&#9650; Close') + '</span></div>'
              : '') +
            '<div class="rec-foot">' +
              '<span class="rec-harmony' + (o.curated ? ' is-curated' : '') + '">' + (o.curated ? '★ ' : '') + esc(o.strategyLabel) + '</span>' +
              '<span class="badge-wcag ' + o.wcagVsBase.level + '" title="Accent contrast vs Base">' + ratioStr + ' ' + o.wcagVsBase.label + '</span>' +
            '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    dom.selectorPanel.innerHTML = (
      '<div class="selector-scroll">' +
        '<div class="step-header">' +
          '<div>' +
            '<div class="step-kicker">Step 3 of 4 <span class="role-chip">10% Emphasis</span></div>' +
          '<h2 class="step-title">Choose Accent Color</h2>' +
          '<p class="step-desc">Tuned to stand out sharply from both your Base and Secondary for buttons, highlights, and key callouts.</p>' +
        '</div>' +
      '</div>' +

      '<div class="anchor-bar">' +
        '<span class="anchor-label">Foundation:</span>' +
        '<button type="button" class="anchor-chip" data-go-step="1" title="Click to change Base">' +
          '<span class="anchor-dot" style="background:' + state.base + ';"></span>' +
          '<span>Base</span>' +
          '<span class="anchor-hex">' + state.base + '</span>' +
        '</button>' +
        anchorSecsHtml +
      '</div>' +

      '<div class="subfilter-row">' +
        '<select class="ratio-select temp-filter-select" aria-label="Filter accents by temperature">' +
          '<option value="all"' + (state.tempFilter === 'all' ? ' selected' : '') + '>All Temps</option>' +
          '<option value="warm"' + (state.tempFilter === 'warm' ? ' selected' : '') + '>Warm</option>' +
          '<option value="cool"' + (state.tempFilter === 'cool' ? ' selected' : '') + '>Cool</option>' +
          '<option value="neutral"' + (state.tempFilter === 'neutral' ? ' selected' : '') + '>Neutral</option>' +
        '</select>' +
        '<button type="button" class="pill-btn is-safe-pill' + (state.cvd.safeOnly ? ' is-active' : '') + '" data-toggle-safe-only="1" aria-pressed="' + state.cvd.safeOnly + '" title="Hide accents that clash with Base or Secondary">&#10003; Safe Only</button>' +
      '</div>' +

      '<div class="filter-pills">' +
        filters.map(function (f) {
          return '<button type="button" class="pill-btn' + (state.accFilter === f.id ? ' is-active' : '') + '" data-acc-filter="' + f.id + '" aria-pressed="' + (state.accFilter === f.id) + '">' + f.label + '</button>';
        }).join('') +
      '</div>' +
      '<p class="filter-hint">' + esc(ACC_FILTER_HINTS[state.accFilter] || '') + '</p>' +

      '<div class="rec-grid">' + (cardsHtml || '<div class="empty-state" style="grid-column:1/-1;padding:18px;">No accents match these filters. <button type="button" class="qs-link" data-reset-rec-filters="1" style="display:inline;margin-left:4px;">Show all</button></div>') + '</div>' +

      '<div class="section-label" style="margin-top:14px;">Or enter a custom Accent</div>' +
      '<div class="compound-picker">' +
        '<div class="compound-dot"><input type="color" id="acc-color-input" value="' + state.accent + '" aria-label="Pick custom accent color"></div>' +
        '<input type="text" id="acc-hex-input" class="compound-hex" value="' + state.accent + '" maxlength="7" aria-label="Custom accent HEX" aria-invalid="false" aria-describedby="acc-hex-error">' +
        '<span class="compound-name" id="acc-name-readout">' + esc(CE.getColorName(state.accent)) + '</span>' +
        '<button type="button" class="compound-btn" data-copy-hex="' + state.accent + '" title="Copy HEX" aria-label="Copy Accent HEX"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
      '</div>' +
      '<p class="hex-error" id="acc-hex-error" hidden>Enter a 6-digit HEX code like #F4B400</p>' +
      '</div>' +

      '<div class="step-footer">' +
        '<button type="button" class="btn-secondary" data-go-step="2">&larr; Back to Secondary</button>' +
        '<button type="button" class="btn-primary" data-go-step="4">Text &amp; Readability &rarr;</button>' +
      '</div>'
    );
  }

  function renderStep4Text() {
    var t = currentTokens();
    var hasSec2 = state.secondaryCount === 2 && Boolean(t.secondary2);
    if (state.textSurface === 'sec1' && !hasSec2) state.textSurface = 'base';

    var cvdReport = CE.checkColorblindSafety(t.base, activeSecondaries(), t.accent);
    var cvdBadgeSym = cvdReport.overall === 'pass' ? '&#10003;' : (cvdReport.overall === 'warn' ? '&#9650;' : '&#10005;');

    var surfaces = [
      { id: 'base', label: 'On Base', hex: t.base },
      { id: 'sec0', label: hasSec2 ? 'On Sec 1' : 'On Secondary', hex: t.secondary1 }
    ];
    if (hasSec2) surfaces.push({ id: 'sec1', label: 'On Sec 2', hex: t.secondary2 });
    surfaces.push({ id: 'accent', label: 'On Accent', hex: t.accent });
    surfaces.push({ id: 'cvd', label: 'Colorblind ' + cvdBadgeSym, hex: null });

    var surfaceTabsHtml = surfaces.map(function (s) {
      return (
        '<button type="button" class="pill-btn' + (state.textSurface === s.id ? ' is-active' : '') + '" data-text-surface="' + s.id + '" aria-pressed="' + (state.textSurface === s.id) + '">' +
          (s.hex ? '<span class="step-dot" style="background:' + s.hex + ';display:inline-block;vertical-align:-2px;margin-right:5px;"></span>' : '') +
          s.label +
        '</button>'
      );
    }).join('');

    function optCard(bg, opt, activeHex, tokenKey) {
      var selected = opt.hex === activeHex;
      return (
        '<button type="button" class="text-opt-card' + (selected ? ' is-selected' : '') + '" data-set-text-token="' + tokenKey + '" data-set-text-hex="' + opt.hex + '" title="' + esc(opt.note) + '">' +
          '<span class="text-opt-aa" style="background:' + bg + ';color:' + opt.hex + ';">Aa</span>' +
          '<div class="text-opt-info">' +
            '<div class="text-opt-top">' +
              '<span class="text-opt-label">' + esc(opt.label) + '</span>' +
              '<span class="badge-wcag ' + opt.grade.level + '">' + opt.ratio.toFixed(1) + ':1</span>' +
            '</div>' +
            '<span class="text-opt-hex">' + opt.hex + ' &middot; ' + opt.grade.label + '</span>' +
          '</div>' +
        '</button>'
      );
    }

    function passBadge(ok, text) {
      return '<span class="badge-wcag ' + (ok ? 'pass-aa' : 'fail') + '">' + (ok ? '&#10003; ' : '&#10005; ') + text + '</span>';
    }

    var bodyHtml = '';
    var bgHex;
    var rec;

    if (state.textSurface === 'cvd') {
      var overallTitle = cvdReport.overall === 'pass'
        ? 'Colorblind-Safe Palette'
        : (cvdReport.overall === 'warn' ? 'Minor Similarity Detected' : 'Color Clash Detected');
      var overallDesc = cvdReport.overall === 'pass'
        ? 'All colors stay clearly distinct across Red-Green (Deuteranopia & Protanopia) and Blue-Yellow (Tritanopia) vision.'
        : 'Some colors look too similar under certain types of colorblindness. Click Auto-Fix to adjust your accent toward a universally distinct hue, or add brightness contrast.';
      var overallCls = cvdReport.overall === 'pass' ? 'pass-aa' : (cvdReport.overall === 'warn' ? 'pass-large' : 'fail');
      var overallLbl = cvdReport.overall === 'pass' ? '&#10003; Safe' : (cvdReport.overall === 'warn' ? '&#9650; Close' : '&#10005; Clash');

      var patForKey = { base: '', sec1: 'pat-sec1', sec2: 'pat-sec2', accent: 'pat-accent' };
      var symForKey = { base: '&#9632;', sec1: '&#9650;', sec2: '&#9670;', accent: '&#9733;' };

      var modesHtml = cvdReport.modes.map(function (m) {
        var mCls = m.status === 'pass' ? 'pass-aa' : (m.status === 'warn' ? 'pass-large' : 'fail');
        var mLbl = m.status === 'pass' ? '&#10003; Distinct' : (m.status === 'warn' ? '&#9650; Close' : '&#10005; Confusable');
        var segsHtml = m.roles.map(function (r) {
          var fg = CE.bestTextColor(r.sim, '#0B1020', '#FFFFFF');
          return '<div class="cvd-sim-seg ' + (patForKey[r.key] || '') + '" style="background:' + r.sim + ';color:' + fg + ';" title="' + esc(r.label + ' appears as ' + r.sim) + '">' + (state.cvd.shapes ? '<span class="role-sym">' + symForKey[r.key] + '</span>' : '') + esc(r.label) + '</div>';
        }).join('');
        var notesHtml = m.conflicts.map(function (cf) {
          return '<div class="cvd-conflict-note' + (cf.severity === 'warn' ? ' is-warn' : '') + '"><strong>' + esc(cf.a.label) + '</strong> and <strong>' + esc(cf.b.label) + '</strong> look ' + (cf.severity === 'fail' ? 'very similar' : 'slightly close') + ' here. Make one lighter or darker, or rely on shape/labels too.</div>';
        }).join('');
        return (
          '<div class="cvd-mode-card">' +
            '<div class="cvd-mode-head">' +
              '<div><span class="cvd-mode-name">' + esc(m.label) + '</span><span class="cvd-mode-sci">' + esc(m.sci) + ' &middot; ' + esc(m.share) + '</span></div>' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                '<span class="badge-wcag ' + mCls + '">' + mLbl + '</span>' +
                '<button type="button" class="btn-secondary btn-xs" data-preview-cvd="' + m.id + '" title="Preview the full right canvas in this vision mode">' + (state.visionMode === m.id ? 'Active' : 'Preview') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="cvd-sim-bar">' + segsHtml + '</div>' +
            notesHtml +
          '</div>'
        );
      }).join('');

      bodyHtml = (
        '<div class="cvd-summary-card">' +
          '<div class="cvd-summary-top">' +
            '<span class="cvd-summary-title">' + overallTitle + '</span>' +
            '<span class="badge-wcag ' + overallCls + '">' + overallLbl + '</span>' +
          '</div>' +
          '<p class="cvd-summary-desc">' + esc(overallDesc) + '</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            (cvdReport.overall !== 'pass' ? '<button type="button" class="btn-primary btn-xs" data-fix-cvd="accent">Auto-Fix Accent</button>' : '') +
            '<button type="button" class="btn-secondary btn-xs" id="btn-open-cvd-presets">Browse Colorblind-Safe Palettes</button>' +
            (state.visionMode !== 'normal' ? '<button type="button" class="btn-secondary btn-xs" data-preview-cvd="normal">Reset Preview Vision</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="cvd-modes-list">' + modesHtml + '</div>' +
        '<div class="readability-tips">' +
          '<p><strong>Tip for colorblind users:</strong> Turn on <strong>Colorblind</strong> in the top bar to show shape symbols (&#9632; &#9650; &#9670; &#9733;), hatch patterns, plain color-family names (e.g. <em>Dark Cool Green</em>), and blue/orange status badges across the whole app.</p>' +
        '</div>'
      );
    } else if (state.textSurface === 'accent') {
      bgHex = t.accent;
      rec = CE.getTextRecommendations(bgHex, t.accent);
      var btnCheck = CE.checkTextReadability(t.onAccent, bgHex);
      var btnOpts = [
        { hex: '#0B1020', label: 'Deep Ink', note: 'Crisp near-black for bright accents' },
        { hex: '#000000', label: 'Pure Black', note: 'Maximum contrast on light/mid accents' },
        { hex: '#FFFFFF', label: 'Pure White', note: 'Maximum contrast on dark/rich accents' },
        { hex: '#F8FAFC', label: 'Soft White', note: 'Gentle off-white on saturated accents' }
      ].map(function (o) {
        var c = CE.checkTextReadability(o.hex, bgHex);
        return { hex: o.hex, label: o.label, note: o.note, ratio: c.ratio, grade: c.grade };
      });
      btnOpts.sort(function (a, b) { return b.ratio - a.ratio; });

      bodyHtml = (
        '<div class="text-sample-card">' +
          '<div class="text-sample-body" style="background:' + t.base + ';display:flex;align-items:center;justify-content:center;padding:24px;">' +
            '<div class="text-sample-accent-row">' +
              '<span class="text-sample-btn-mock" style="background:' + bgHex + ';color:' + t.onAccent + ';">Start Learning &rarr;</span>' +
              '<span class="text-sample-pill-mock" style="background:' + bgHex + ';color:' + t.onAccent + ';">KEY TAKEAWAY</span>' +
            '</div>' +
          '</div>' +
          '<div class="text-sample-bar">' +
            '<span>Button text <strong>' + btnCheck.ratioText + '</strong></span>' +
            '<div class="wcag-checks-inline">' +
              passBadge(btnCheck.largeAA, 'Large 3:1') +
              passBadge(btnCheck.normalAA, 'Normal 4.5:1') +
              passBadge(btnCheck.normalAAA, 'AAA 7:1') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="text-group">' +
          '<div class="text-group-head">' +
            '<span class="section-label">Recommended Button &amp; Badge Text</span>' +
            (!btnCheck.normalAA ? '<button type="button" class="btn-secondary btn-xs" data-fix-contrast="on-accent">Adjust Accent</button>' : '') +
          '</div>' +
          '<div class="text-opt-grid">' +
            btnOpts.map(function (o) { return optCard(bgHex, o, t.onAccent, 'onAccent'); }).join('') +
          '</div>' +
        '</div>' +

        '<div class="custom-inline" style="margin-top:4px;margin-bottom:14px;">' +
          '<span class="custom-inline-label">Custom button text:</span>' +
          '<div class="native-color-wrap"><input type="color" id="txt-custom-color" data-custom-token="onAccent" value="' + t.onAccent + '" aria-label="Custom button text color"></div>' +
          '<input type="text" id="txt-custom-hex" data-custom-token="onAccent" class="hex-input" value="' + t.onAccent + '" maxlength="7" aria-label="Custom button text HEX">' +
        '</div>' +

        '<div class="readability-tips">' +
          '<p>' + esc(btnCheck.verdict) + '</p>' +
        '</div>'
      );
    } else {
      var primKey, mutedKey, accKey, primHex, mutedHex, accHex;
      if (state.textSurface === 'sec0') {
        bgHex = t.secondary1;
        primKey = 'onSecondary1'; mutedKey = 'onSecondary1Muted'; accKey = 'accentTextOnSec1';
        primHex = t.onSecondary1; mutedHex = t.onSecondary1Muted; accHex = t.accentTextOnSec1;
      } else if (state.textSurface === 'sec1') {
        bgHex = t.secondary2;
        primKey = 'onSecondary2'; mutedKey = 'onSecondary2Muted'; accKey = 'accentTextOnSec2';
        primHex = t.onSecondary2; mutedHex = t.onSecondary2Muted; accHex = t.accentTextOnSec2;
      } else {
        bgHex = t.base;
        primKey = 'textPrimary'; mutedKey = 'textMuted'; accKey = 'accentTextOnBase';
        primHex = t.textPrimary; mutedHex = t.textMuted; accHex = t.accentTextOnBase;
      }

      rec = CE.getTextRecommendations(bgHex, t.accent);
      var hCheck = CE.checkTextReadability(primHex, bgHex);
      var mCheck = CE.checkTextReadability(mutedHex, bgHex);
      var aCheck = CE.checkTextReadability(accHex, bgHex);

      bodyHtml = (
        '<div class="text-sample-card">' +
          '<div class="text-sample-body" style="background:' + bgHex + ';">' +
            '<div class="text-sample-h" style="color:' + primHex + ';">Clear, Readable Headline (' + primHex + ')</div>' +
            '<p class="text-sample-p" style="color:' + mutedHex + ';">Body copy, slide bullets, and descriptions appear in regular weight so learners can read comfortably without fatigue.</p>' +
            '<div class="text-sample-sm" style="color:' + mutedHex + ';">' +
              '<span>Caption &middot; 11px regular (' + mutedHex + ')</span>' +
              '<span class="text-sample-link" style="color:' + accHex + ';">Accent link &rarr; (' + accHex + ')</span>' +
            '</div>' +
          '</div>' +
          '<div class="text-sample-bar">' +
            '<span>Heading <strong>' + hCheck.ratioText + '</strong> &middot; Body <strong>' + mCheck.ratioText + '</strong></span>' +
            '<div class="wcag-checks-inline">' +
              passBadge(hCheck.normalAA && mCheck.normalAA, 'AA 4.5:1') +
              passBadge(hCheck.normalAAA, 'Title AAA') +
              passBadge(aCheck.normalAA, 'Link AA') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="text-group">' +
          '<div class="text-group-head">' +
            '<span class="section-label">Heading &amp; Primary Text</span>' +
            '<span class="badge-wcag ' + hCheck.grade.level + '">' + hCheck.ratioText + ' ' + hCheck.grade.label + '</span>' +
          '</div>' +
          '<div class="text-opt-grid">' +
            rec.heading.map(function (o) { return optCard(bgHex, o, primHex, primKey); }).join('') +
          '</div>' +
        '</div>' +

        '<div class="text-group">' +
          '<div class="text-group-head">' +
            '<span class="section-label">Body, Muted &amp; Caption Text</span>' +
            '<span class="badge-wcag ' + mCheck.grade.level + '">' + mCheck.ratioText + ' ' + mCheck.grade.label + '</span>' +
          '</div>' +
          '<div class="text-opt-grid">' +
            rec.muted.map(function (o) { return optCard(bgHex, o, mutedHex, mutedKey); }).join('') +
          '</div>' +
        '</div>' +

        '<div class="text-group">' +
          '<div class="text-group-head">' +
            '<span class="section-label">Inline Accent / Link Text</span>' +
            '<span class="badge-wcag ' + aCheck.grade.level + '">' + aCheck.ratioText + ' ' + aCheck.grade.label + '</span>' +
          '</div>' +
          '<div class="text-opt-grid">' +
            rec.accent.map(function (o) { return optCard(bgHex, o, accHex, accKey); }).join('') +
          '</div>' +
        '</div>' +

        '<div class="readability-tips">' +
          rec.warnings.map(function (w) {
            return '<p class="' + (rec.isTrickyMid ? 'readability-tip-warn' : '') + '">' + esc(w) + '</p>';
          }).join('') +
          '<div class="caption-rec-row">' +
            '<span>Video subtitle pill:</span>' +
            '<span class="caption-rec-pill" style="background:' + rec.caption.bg + ';color:' + rec.caption.fg + ';">' + rec.caption.fg + ' on ' + rec.caption.bg + ' (86%)</span>' +
          '</div>' +
        '</div>'
      );
    }

    dom.selectorPanel.innerHTML = (
      '<div class="selector-scroll">' +
        '<div class="step-header">' +
          '<div>' +
            '<div class="step-kicker">Step 4 of 4 <span class="role-chip">Readability</span></div>' +
          '<h2 class="step-title">Text Colors &amp; Readability</h2>' +
          '<p class="step-desc">Verified text color recommendations for every surface in your scheme — tuned for screens, slides, and video.</p>' +
        '</div>' +
      '</div>' +

      '<div class="filter-pills">' + surfaceTabsHtml + '</div>' +

      bodyHtml +
      '</div>' +

      '<div class="step-footer">' +
        '<button type="button" class="btn-secondary" data-go-step="3">&larr; Back to Accent</button>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          (hasAnyTextOverrides() ? '<button type="button" class="btn-secondary btn-xs" id="btn-reset-text" title="Restore optimal auto-selected text colors">Reset Auto</button>' : '') +
          '<button type="button" class="btn-primary" data-go-step="5">Review &amp; Export &rarr;</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderStep5Review() {
    var t = currentTokens();
    var hasSec2 = Boolean(t.secondary2);

    var sh5 = getRatioShares();
    var segs = [
      { label: sh5[0] + '% ' + t.base, pct: sh5[0], bg: t.base, fg: t.textPrimary, hex: t.base },
      { label: sh5[1] + '%', pct: sh5[1], bg: t.secondary1, fg: t.onSecondary1, hex: t.secondary1 }
    ];
    if (hasSec2) {
      segs.push({ label: sh5[2] + '%', pct: sh5[2], bg: t.secondary2, fg: t.onSecondary2, hex: t.secondary2 });
    }
    segs.push({ label: sh5[sh5.length - 1] + '%', pct: sh5[sh5.length - 1], bg: t.accent, fg: t.onAccent, hex: t.accent });

    var checks = [
      { label: 'Heading text on Base', fg: t.textPrimary, bg: t.base, min: 4.5, fix: 'text-base' },
      { label: 'Body / muted on Base', fg: t.textMuted, bg: t.base, min: 4.5, fix: 'muted-base' },
      { label: 'Heading on Secondary', fg: t.onSecondary1, bg: t.secondary1, min: 4.5, fix: 'text-sec1' },
      { label: 'Body / muted on Secondary', fg: t.onSecondary1Muted, bg: t.secondary1, min: 4.5, fix: 'muted-sec1' },
      { label: 'Accent link on Base', fg: t.accentTextOnBase, bg: t.base, min: 4.5, fix: 'accent-link-base' },
      { label: 'Button text on Accent', fg: t.onAccent, bg: t.accent, min: 4.5, fix: 'on-accent' },
      { label: 'Accent on Base (graphics)', fg: t.accent, bg: t.base, min: 3.0, fix: 'accent-base' }
    ];

    var checksHtml = checks.map(function (c) {
      var ratio = CE.contrastRatio(c.fg, c.bg);
      var grade = CE.wcagGrade(ratio);
      var needsFix = c.fix && ratio < c.min;
      return (
        '<div class="contrast-row">' +
          '<div class="contrast-pair">' +
            '<span class="contrast-sample" style="background:' + c.bg + ';color:' + c.fg + ';">Aa</span>' +
            '<span>' + c.label + '</span>' +
          '</div>' +
          '<div class="contrast-right">' +
            '<span class="badge-wcag ' + grade.level + '" title="' + esc(grade.label + ': ' + grade.desc) + '">' + ratio.toFixed(1) + ':1 &middot; ' + friendlyWcag(grade) + '</span>' +
            (needsFix ? '<button type="button" class="btn-secondary btn-xs" data-fix-contrast="' + c.fix + '">Auto-Fix</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    var cvd5 = CE.checkColorblindSafety(t.base, activeSecondaries(), t.accent);
    var cvd5Cls = cvd5.rgSafe ? 'pass-aa' : 'fail';
    checksHtml += (
      '<div class="contrast-row">' +
        '<div class="contrast-pair">' +
          '<span class="contrast-sample" style="background:' + t.base + ';color:' + t.accent + ';">&#9733;</span>' +
          '<span>Colorblind distinction (Red-Green)</span>' +
        '</div>' +
        '<div class="contrast-right">' +
          '<span class="badge-wcag ' + cvd5Cls + '">' + (cvd5.rgSafe ? '&#10003; Distinct' : '&#10005; Clash') + '</span>' +
          (!cvd5.rgSafe ? '<button type="button" class="btn-secondary btn-xs" data-fix-cvd="accent">Auto-Fix</button>' : '') +
        '</div>' +
      '</div>'
    );

    var derived = [
      { name: 'Heading (Base)', hex: t.textPrimary },
      { name: 'Body (Base)', hex: t.textMuted },
      { name: 'Link (Base)', hex: t.accentTextOnBase },
      { name: 'On Secondary', hex: t.onSecondary1 },
      { name: 'On Accent', hex: t.onAccent },
      { name: 'Border (3:1)', hex: t.borderControlOnBase },
      { name: 'Focus Ring', hex: t.focusRingOnBase }
    ];

    var w22 = CE.getWcag22Audit(t);
    var w22Cls = w22.level === 'AAA' ? 'pass-aaa' : (w22.level === 'AA' ? 'pass-aa' : 'pass-large');
    var w22Html = (
      '<div class="wcag22-box">' +
        '<div class="wcag22-head">' +
          '<span class="wcag22-title">W3C WCAG 2.2 Scorecard</span>' +
          '<span class="badge-wcag ' + w22Cls + '">Level ' + w22.level + '</span>' +
        '</div>' +
        w22.criteria.map(function (cr) {
          var cCls = cr.pass ? 'pass-aa' : (cr.warnOnly || cr.level === 'AAA' ? 'pass-large' : 'fail');
          var cLbl = cr.pass ? '&#10003; Pass' : (cr.warnOnly ? '&#9650; Underline' : (cr.level === 'AAA' ? '&#9650; AA' : '&#10005; Low'));
          return (
            '<div class="wcag22-row">' +
              '<div>' +
                '<div><span class="wcag22-sc">SC ' + cr.sc + ' (' + cr.level + ')</span> &middot; <strong>' + esc(cr.name) + '</strong></div>' +
                '<div class="wcag22-detail">' + esc(cr.detail) + '</div>' +
              '</div>' +
              '<span class="badge-wcag ' + cCls + '">' + cLbl + '</span>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );

    var derivedHtml = derived.map(function (d) {
      return (
        '<button type="button" class="derived-chip" data-copy-hex="' + d.hex + '" title="Copy ' + d.hex + '">' +
          '<span class="derived-dot" style="background:' + d.hex + ';"></span>' +
          '<div>' +
            '<div class="derived-name">' + d.name + '</div>' +
            '<div class="derived-hex">' + d.hex + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var formats = [
      { id: 'css', label: 'CSS Vars' },
      { id: 'tailwind', label: 'Tailwind' },
      { id: 'json', label: 'JSON' },
      { id: 'figma', label: 'Figma Tokens' },
      { id: 'ae', label: 'After Effects' },
      { id: 'sheet', label: 'Spec Sheet' }
    ];

    var payload = EX.getExportPayload(state.exportFormat, t, state.paletteName, resolveActiveGradient(t), getExportOpts());
    var inc = state.exportInclude;
    var incItems = [
      { k: 'core', label: 'Base & Sec' },
      { k: 'accent', label: 'Accent' },
      { k: 'text', label: 'Text Tokens' },
      { k: 'gradients', label: 'Gradients' },
      { k: 'comments', label: 'Comments' }
    ];

    dom.selectorPanel.innerHTML = (
      '<div class="selector-scroll">' +
        '<div class="step-header">' +
          '<div>' +
            '<div class="step-kicker">Complete <span class="role-chip">' + sh5.join(' / ') + '</span></div>' +
          '<h2 class="step-title">Review &amp; Export</h2>' +
          '<p class="step-desc">Save this palette, verify accessibility ratios, or export directly into web, design, or video tools.</p>' +
        '</div>' +
      '</div>' +

      '<div class="save-row">' +
        '<input type="text" id="palette-name-input" class="text-input" value="' + esc(state.paletteName) + '" placeholder="Name this palette..." aria-label="Palette name">' +
        '<button type="button" class="btn-primary" id="btn-save-palette">Save</button>' +
      '</div>' +

      '<div class="ratio-bar">' +
        segs.map(function (s) {
          return '<button type="button" class="ratio-seg" data-copy-hex="' + s.hex + '" style="flex:' + s.pct + ';background:' + s.bg + ';color:' + s.fg + ';" title="Click to copy ' + s.hex + '">' + s.label + '</button>';
        }).join('') +
      '</div>' +

      '<div class="section-label">WCAG 2.2 Compliance Audit</div>' +
      w22Html +

      '<div class="section-label">Pair-by-Pair Contrast Checks</div>' +
      '<div class="contrast-table">' + checksHtml + '</div>' +

      '<div class="section-label">Auto-Derived Theme Tokens</div>' +
      '<div class="derived-grid">' + derivedHtml + '</div>' +

      '<div class="section-label pro-only">Include in Export</div>' +
      '<div class="export-checklist pro-only">' +
        incItems.map(function (it) {
          return '<label class="exp-check-pill"><input type="checkbox" data-export-check="' + it.k + '"' + (inc[it.k] ? ' checked' : '') + '><span>' + it.label + '</span></label>';
        }).join('') +
      '</div>' +

      '<div class="section-label">Export Code &amp; Assets</div>' +
      '<div class="export-tabs">' +
        formats.map(function (f) {
          return '<button type="button" class="pill-btn' + (state.exportFormat === f.id ? ' is-active' : '') + '" data-export-format="' + f.id + '">' + f.label + '</button>';
        }).join('') +
      '</div>' +
      '<pre class="code-block" id="export-code-block">' + esc(payload.code) + '</pre>' +
      '<div class="export-actions">' +
        '<button type="button" class="btn-primary" id="btn-copy-export">Copy Code</button>' +
        '<button type="button" class="btn-secondary" id="btn-download-export">Download File</button>' +
        '<button type="button" class="btn-secondary" id="btn-download-ase" title="Adobe Swatch Exchange for Photoshop, Illustrator &amp; InDesign">Download .ASE</button>' +
        '<button type="button" class="btn-secondary" id="btn-download-png">Download PNG Card</button>' +
        '<button type="button" class="btn-secondary" id="btn-copy-share-link" title="Copy a URL containing this exact palette, ratio, name &amp; text overrides">Copy Share Link</button>' +
      '</div>' +
      '</div>' +

      '<div class="step-footer">' +
        '<button type="button" class="btn-secondary" data-go-step="4">&larr; Edit Text Colors</button>' +
        '<button type="button" class="btn-secondary" data-go-step="1">Start New Base</button>' +
      '</div>'
    );
  }

  function renderSelector() {
    switch (state.step) {
      case 1: renderStep1Base(); break;
      case 2: renderStep2Secondary(); break;
      case 3: renderStep3Accent(); break;
      case 4: renderStep4Text(); break;
      case 5: renderStep5Review(); break;
    }
  }

  var cachedInspectImg = null;
  var cachedInspectUrl = null;

  function paintInspectCanvas(canvas, img) {
    if (!canvas || !img) return;
    var maxW = 560;
    var scale = Math.min(1, maxW / Math.max(1, img.naturalWidth || img.width));
    var w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    var h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) ctx.drawImage(img, 0, 0, w, h);
  }

  function drawInspectCanvas() {
    var canvas = document.getElementById('az-inspect-canvas');
    if (!canvas || !state.analysisImageUrl) return;
    if (cachedInspectImg && cachedInspectUrl === state.analysisImageUrl && cachedInspectImg.complete) {
      paintInspectCanvas(canvas, cachedInspectImg);
      return;
    }
    var img = new Image();
    var url = state.analysisImageUrl;
    img.onload = function () {
      cachedInspectImg = img;
      cachedInspectUrl = url;
      var currentCanvas = document.getElementById('az-inspect-canvas');
      if (currentCanvas && state.analysisImageUrl === url) {
        paintInspectCanvas(currentCanvas, img);
      }
    };
    img.src = url;
  }

  function sampleInspectCanvas(canvas, e) {
    if (!canvas || !canvas.width || !canvas.height) return null;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var nx = CE.clamp((e.clientX - rect.left) / rect.width, 0, 1);
    var ny = CE.clamp((e.clientY - rect.top) / rect.height, 0, 1);
    var px = Math.min(canvas.width - 1, Math.floor(nx * canvas.width));
    var py = Math.min(canvas.height - 1, Math.floor(ny * canvas.height));
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    var d = ctx.getImageData(px, py, 1, 1).data;
    return { hex: CE.rgbToHex(d[0], d[1], d[2]), x: nx, y: ny };
  }

  function renderPreview(animate) {
    var t = currentTokens();
    state.resolvedGradient = resolveActiveGradient(t);
    state.ratioShares = getRatioShares();
    dom.previewStage.innerHTML = PR.render(state.previewMode, t, state);
    if (state.previewMode === 'analyze' && state.analysisImageUrl) {
      drawInspectCanvas();
    }

    // Toggle subtle macOS browser chrome only on the UI preview tab
    if (dom.browserChrome) {
      dom.browserChrome.hidden = state.previewMode !== 'ui';
    }

    // Smooth crossfade on tab switch
    if (animate) {
      dom.previewStage.classList.remove('is-switching');
      void dom.previewStage.offsetWidth;
      dom.previewStage.classList.add('is-switching');
    }

    // Apply vision filter
    var baseCls = 'preview-stage' + (state.visionMode !== 'normal' ? ' cvd-' + state.visionMode : '');
    if (!animate) dom.previewStage.className = baseCls;
    else dom.previewStage.className = baseCls + ' is-switching';

    // Canvas header title, ratio & active gradient badge
    var hasSec2 = Boolean(t.secondary2);
    if (dom.canvasTitle) dom.canvasTitle.textContent = state.paletteName || (CE.getColorName(t.base) + ' Scheme');
    if (dom.canvasRatio) dom.canvasRatio.textContent = state.ratioShares.join(' / ');
    if (dom.btnClearAppliedGrad) {
      dom.btnClearAppliedGrad.hidden = !state.gradient.applyToPreviews;
    }

    // 50-950 Tonal Micro-Strip (tracks active Base, or Secondary on Step 2, or Accent on Step 3)
    if (dom.shadeStrip) {
      var scaleHex = state.step === 2 ? state.secondaries[state.activeSecondarySlot] : (state.step === 3 ? state.accent : state.base);
      var scaleRole = state.step === 2 ? (state.secondaryCount === 2 ? 'Secondary ' + (state.activeSecondarySlot + 1) : 'Secondary') : (state.step === 3 ? 'Accent' : 'Base');
      if (dom.shadeStripLabel) dom.shadeStripLabel.textContent = 'Shades of ' + scaleRole + ' (' + scaleHex + ')';
      var scale = CE.generateTailwindScale(scaleHex);
      dom.shadeStrip.innerHTML = scale.map(function (st) {
        var fg = CE.bestTextColor(st.hex, '#0F172A', '#FFFFFF');
        return (
          '<button type="button" class="shade-cell" data-copy-hex="' + st.hex + '" style="background:' + st.hex + ';color:' + fg + ';" title="Copy shade ' + st.key + ' (' + st.hex + ')">' +
            (st.isAnchor ? '<span class="shade-anchor-dot" style="background:' + fg + ';"></span>' : '<span></span>') +
            '<span class="shade-meta">' +
              '<span class="shade-key">' + st.key + '</span>' +
              '<span class="shade-hex">' + st.hex + '</span>' +
            '</span>' +
          '</button>'
        );
      }).join('');
    }

    // Floating Bottom Semantic Palette Dock
    var tiles = [
      { role: 'Base', sym: '&#9632;', pat: '', hex: t.base, step: 1, lockKey: null, ok: true },
      { role: hasSec2 ? 'Sec 1' : 'Secondary', sym: '&#9650;', pat: 'pat-sec1', hex: t.secondary1, step: 2, slot: 0, lockKey: 'sec0', ok: CE.contrastRatio(t.onSecondary1, t.secondary1) >= 4.5 }
    ];
    if (hasSec2) {
      tiles.push({ role: 'Sec 2', sym: '&#9670;', pat: 'pat-sec2', hex: t.secondary2, step: 2, slot: 1, lockKey: 'sec1', ok: CE.contrastRatio(t.onSecondary2, t.secondary2) >= 4.5 });
    }
    tiles.push(
      { role: 'Accent', sym: '&#9733;', pat: 'pat-accent', hex: t.accent, step: 3, lockKey: 'accent', ok: CE.contrastRatio(t.onAccent, t.accent) >= 4.5 },
      { role: 'Text', sym: 'T', pat: '', hex: t.textPrimary, step: 4, lockKey: null, ok: CE.contrastRatio(t.textPrimary, t.base) >= 4.5 }
    );

    dom.swatchStrip.innerHTML = tiles.map(function (tile) {
      var locked = tile.lockKey ? state.locks[tile.lockKey] : false;
      var fg = CE.bestTextColor(tile.hex, '#0F172A', '#FFFFFF');
      return (
        '<div class="dock-sw ' + tile.pat + '" style="background:' + tile.hex + ';color:' + fg + ';">' +
          '<button type="button" class="dock-sw-main" data-dock-step="' + tile.step + '"' + (tile.slot !== undefined ? ' data-dock-slot="' + tile.slot + '"' : '') + ' data-dock-hex="' + tile.hex + '" aria-label="' + tile.role + ' color ' + tile.hex + ' (' + esc(CE.describeColorPlain(tile.hex)) + '), ' + (tile.ok ? 'readable contrast' : 'low contrast') + '. Click to edit, double-click to copy." title="' + tile.role + ' ' + tile.hex + ' · ' + esc(CE.describeColorPlain(tile.hex)) + ' — click to edit, double-click to copy">' +
            '<div class="dock-sw-top">' +
              '<span class="dock-sw-role">' + (state.cvd.shapes ? '<span class="role-sym" aria-hidden="true">' + tile.sym + '</span>' : '') + tile.role + '</span>' +
            '</div>' +
            '<div class="dock-sw-bot">' +
              '<span class="dock-sw-hex">' + tile.hex + '</span>' +
              '<span class="dock-sw-check" aria-hidden="true">' + (tile.ok ? '&#10003;' : '!') + '</span>' +
            '</div>' +
          '</button>' +
          (tile.lockKey
            ? '<button type="button" class="dock-sw-lock' + (locked ? ' is-locked' : '') + '" data-toggle-lock="' + tile.lockKey + '" aria-pressed="' + locked + '" title="' + (locked ? 'Unlock' : 'Lock') + ' ' + tile.role + '" aria-label="' + (locked ? 'Unlock' : 'Lock') + ' ' + tile.role + '">' + lockIconSvg(locked) + '</button>'
            : '') +
        '</div>'
      );
    }).join('');

    // Quick contrast pills (click to open Text & Readability for that surface)
    var quick = [
      { label: 'Heading', r: CE.contrastRatio(t.textPrimary, t.base), surf: 'base' },
      { label: 'Body', r: CE.contrastRatio(t.textMuted, t.base), surf: 'base' },
      { label: 'On Sec', r: CE.contrastRatio(t.onSecondary1, t.secondary1), surf: 'sec0' },
      { label: 'On Accent', r: CE.contrastRatio(t.onAccent, t.accent), surf: 'accent' }
    ];
    var cvdQuick = CE.checkColorblindSafety(t.base, activeSecondaries(), t.accent);
    dom.contrastStrip.innerHTML = quick.map(function (q) {
      var g = CE.wcagGrade(q.r);
      return (
        '<button type="button" class="contrast-pill" data-open-readability="' + q.surf + '" title="Check &amp; customize text colors for this surface">' +
          '<span>' + q.label + '</span>' +
          '<span class="badge-wcag ' + g.level + '">' + q.r.toFixed(1) + ':1 ' + g.label + '</span>' +
        '</button>'
      );
    }).join('') +
      '<button type="button" class="contrast-pill" data-open-readability="cvd" title="Open side-by-side colorblindness safety check">' +
        '<span>CVD</span>' +
        '<span class="badge-wcag ' + (cvdQuick.rgSafe ? 'pass-aa' : 'fail') + '">' + (cvdQuick.rgSafe ? '&#10003; Safe' : '&#10005; Check') + '</span>' +
      '</button>';

    // Sync active grouped preview tab + inline sub-switcher
    var activeGroup = getGroupForMode(state.previewMode);
    var tabBtns = dom.previewTabs.querySelectorAll('.pv-tab');
    for (var i = 0; i < tabBtns.length; i++) {
      var active = tabBtns[i].getAttribute('data-preview-group') === activeGroup;
      tabBtns[i].classList.toggle('is-active', active);
      tabBtns[i].setAttribute('aria-selected', String(active));
    }
    if (dom.previewSubtabs) {
      var subItems = PREVIEW_GROUPS[activeGroup] || [];
      dom.previewSubtabs.innerHTML = subItems.map(function (it) {
        var isAct = it.mode === state.previewMode &&
          (!it.slideStyle || it.slideStyle === state.slideStyle) &&
          (!it.boardStyle || it.boardStyle === state.boardStyle);
        return (
          '<button type="button" class="pv-sub-btn' + (isAct ? ' is-active' : '') + '"' +
            ' data-preview="' + it.mode + '"' +
            (it.slideStyle ? ' data-slide-style="' + it.slideStyle + '"' : '') +
            (it.boardStyle ? ' data-board-style="' + it.boardStyle + '"' : '') +
            ' aria-pressed="' + isAct + '">' + esc(it.label) + '</button>'
        );
      }).join('');
    }
  }

  function renderAll() {
    applyPreviewFonts();
    updateBrandMark();
    renderStepper();
    renderSelector();
    renderPreview();
    syncHash();
    pushHistory();
  }

  /* ---------- Live Slider Update (avoids replacing focused input) ---------- */

  function syncBasePickerLive() {
    var hsl = CE.hexToHsl(state.base);
    var colorIn = document.getElementById('base-color-input');
    var hexIn = document.getElementById('base-hex-input');
    var hIn = document.getElementById('base-h');
    var sIn = document.getElementById('base-s');
    var lIn = document.getElementById('base-l');
    var hVal = document.getElementById('val-base-h');
    var sVal = document.getElementById('val-base-s');
    var lVal = document.getElementById('val-base-l');
    var nameEl = document.getElementById('base-name-readout');
    var rgbEl = document.getElementById('base-rgb-readout');

    if (colorIn && document.activeElement !== colorIn) colorIn.value = state.base;
    if (hexIn && document.activeElement !== hexIn) {
      hexIn.value = state.base;
      hexIn.classList.remove('is-invalid');
    }
    if (hIn && document.activeElement !== hIn) hIn.value = String(hsl.h);
    if (sIn && document.activeElement !== sIn) sIn.value = String(hsl.s);
    if (lIn && document.activeElement !== lIn) lIn.value = String(hsl.l);
    if (sIn) sIn.style.background = 'linear-gradient(90deg, hsl(' + hsl.h + ', 0%, ' + hsl.l + '%), hsl(' + hsl.h + ', 100%, ' + hsl.l + '%))';
    if (lIn) lIn.style.background = 'linear-gradient(90deg, #050507 0%, hsl(' + hsl.h + ', ' + hsl.s + '%, 50%) 50%, #ffffff 100%)';
    var copyBtn = document.getElementById('btn-copy-base-hex');
    if (copyBtn) copyBtn.setAttribute('data-copy-hex', state.base);
    if (hVal) hVal.innerHTML = hsl.h + '&deg;';
    if (sVal) sVal.textContent = hsl.s + '%';
    if (lVal) lVal.textContent = hsl.l + '%';
    var plainEl = document.getElementById('base-plain-desc');
    if (nameEl) nameEl.textContent = CE.getColorName(state.base);
    if (plainEl) plainEl.innerHTML = '<span class="role-sym" aria-hidden="true">&#9632;</span><span>' + esc(CE.describeColorPlain(state.base)) + '</span>';
    if (rgbEl) rgbEl.textContent = formatReadout(state.base);
    var rgb = CE.hexToRgb(state.base);
    var rIn = document.getElementById('base-r');
    var gIn = document.getElementById('base-g');
    var bIn = document.getElementById('base-b');
    if (rIn && document.activeElement !== rIn) rIn.value = String(rgb.r);
    if (gIn && document.activeElement !== gIn) gIn.value = String(rgb.g);
    if (bIn && document.activeElement !== bIn) bIn.value = String(rgb.b);
    if (rIn) rIn.style.background = 'linear-gradient(90deg, rgb(0,' + rgb.g + ',' + rgb.b + '), rgb(255,' + rgb.g + ',' + rgb.b + '))';
    if (gIn) gIn.style.background = 'linear-gradient(90deg, rgb(' + rgb.r + ',0,' + rgb.b + '), rgb(' + rgb.r + ',255,' + rgb.b + '))';
    if (bIn) bIn.style.background = 'linear-gradient(90deg, rgb(' + rgb.r + ',' + rgb.g + ',0), rgb(' + rgb.r + ',' + rgb.g + ',255))';
    var rv = document.getElementById('val-base-r');
    var gv = document.getElementById('val-base-g');
    var bv = document.getElementById('val-base-b');
    if (rv) rv.textContent = String(rgb.r);
    if (gv) gv.textContent = String(rgb.g);
    if (bv) bv.textContent = String(rgb.b);
    var hsv = CE.hexToHsv(state.base);
    var sq = document.getElementById('spectrum-square');
    var th = document.getElementById('spectrum-thumb');
    var sh = document.getElementById('spec-hue');
    var shv = document.getElementById('val-spec-h');
    if (sq) {
      sq.style.backgroundColor = 'hsl(' + hsv.h + ',100%,50%)';
      sq.setAttribute('aria-valuetext', 'Saturation ' + hsv.s + '%, Brightness ' + hsv.v + '%');
    }
    if (th) { th.style.left = hsv.s + '%'; th.style.top = (100 - hsv.v) + '%'; }
    if (sh && document.activeElement !== sh) sh.value = String(hsv.h);
    if (shv) shv.innerHTML = hsv.h + '&deg;';
    updateBrandMark();
    renderStepper();
    renderPreview();
    syncHash();
  }

  /* ---------- Modal: Presets & Saved ---------- */

  function showModal(focusSelector) {
    if (dom.modalBackdrop.hidden) {
      lastFocusedEl = document.activeElement;
    }
    dom.modalBackdrop.hidden = false;
    setTimeout(function () {
      var target = focusSelector ? dom.modalBackdrop.querySelector(focusSelector) : null;
      if (!target) target = dom.btnCloseModal;
      if (target && typeof target.focus === 'function') target.focus();
    }, 20);
  }

  function openCvdModal() {
    setModalWide(false);
    var c = state.cvd;
    dom.modalTitle.textContent = 'Colorblind Vision & Assist Options';
    dom.modalSub.textContent = 'Select your vision profile to adapt labels, status colors, filtering, and auto-fix.';
    var profHtml = CVD_PROFILES.map(function (p) {
      var sel = c.type === p.id;
      return (
        '<button type="button" class="cvd-profile-opt' + (sel ? ' is-selected' : '') + '" data-cvd-profile="' + p.id + '" aria-pressed="' + sel + '">' +
          '<span class="cvd-radio-dot" aria-hidden="true"></span>' +
          '<div><div class="cvd-prof-name">' + esc(p.name) + '</div><div class="cvd-prof-desc">' + esc(p.desc) + '</div></div>' +
        '</button>'
      );
    }).join('');
    var checks = [
      { k: 'shapes', label: 'Role shape symbols (■ ▲ ◆ ★)' },
      { k: 'patterns', label: 'Hatch pattern overlays' },
      { k: 'labels', label: 'Color-family labels (e.g. Dark Green)' },
      { k: 'okabeStatus', label: 'Colorblind-safe status colors' },
      { k: 'safeOnly', label: 'Hide clashing colors in Steps 2–3' }
    ];
    dom.modalBody.innerHTML = (
      '<div class="section-label">My Vision Profile</div>' +
      '<div class="cvd-profile-list" role="radiogroup" aria-label="Color vision profile">' + profHtml + '</div>' +
      '<div class="section-label">Visual Assist Features</div>' +
      '<div class="cvd-check-grid">' +
        checks.map(function (ch) {
          return '<label class="check-tile"><input type="checkbox" data-cvd-check="' + ch.k + '"' + (c[ch.k] ? ' checked' : '') + '><span>' + esc(ch.label) + '</span></label>';
        }).join('') +
      '</div>' +
      '<div class="readability-tips" style="margin-top:14px;">' +
        '<p><strong>Built with W3C WCAG 2.2:</strong> Uses the official <code>0.04045</code> sRGB luminance formula, checks SC 1.4.1 (Use of Color), 1.4.3 (AA), 1.4.6 (AAA), 1.4.11 (3:1 UI borders/graphics), 2.4.11 (focus not obscured), 2.4.13 (dual-ring focus), and 2.5.8 (24&times;24px minimum targets). <a class="wcag22-link" href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Read W3C WCAG 2.2 &nearr;</a></p>' +
      '</div>' +
      '<div class="step-footer" style="margin-top:14px;padding:12px 0 0;">' +
        '<button type="button" class="btn-secondary btn-xs" id="btn-open-cvd-presets">Browse Colorblind-Safe Palettes</button>' +
        '<button type="button" class="btn-primary btn-xs" id="btn-open-cvd-check">Open 4-Vision Check &rarr;</button>' +
      '</div>'
    );
    showModal();
  }

  function openHelpModal() {
    setModalWide(false);
    dom.modalTitle.textContent = 'How HueFrame Works';
    dom.modalSub.textContent = 'A quick guide to picking balanced, readable color schemes — no design jargon required.';
    dom.modalBody.innerHTML = (
      '<div class="help-grid">' +
        '<div class="help-card">' +
          '<div class="help-card-num">Step 1 · 60%</div>' +
          '<h3>Dominant / Base</h3>' +
          '<p>Your main background color. It covers most of your screen, slide, or page and sets the overall mood (dark or light).</p>' +
        '</div>' +
        '<div class="help-card">' +
          '<div class="help-card-num">Step 2 · 30%</div>' +
          '<h3>Secondary Color(s)</h3>' +
          '<p>Used for cards, sidebars, slide blocks, and boxes. Pick 1 for a clean 60/30/10 look or 2 for extra structure (60/20/10/10).</p>' +
        '</div>' +
        '<div class="help-card">' +
          '<div class="help-card-num">Step 3 · 10%</div>' +
          '<h3>Accent Color</h3>' +
          '<p>The stand-out pop used sparingly for buttons, key takeaways, progress bars, and highlights so viewers know where to look.</p>' +
        '</div>' +
        '<div class="help-card">' +
          '<div class="help-card-num">Step 4 · Clarity</div>' +
          '<h3>Text &amp; Readability</h3>' +
          '<p>Every text color is checked automatically. <strong>Good (AA 4.5:1)</strong> works for body text; <strong>Excellent (AAA 7:1)</strong> is best for video &amp; small text.</p>' +
        '</div>' +
      '</div>' +
      '<div class="section-label">Preferences</div>' +
      '<div class="cvd-check-grid" style="margin-bottom:14px;">' +
        '<label class="check-tile"><input type="checkbox" id="chk-ui-mode"' + (state.uiMode === 'simple' ? ' checked' : '') + '><span>Simple mode (hide advanced pickers, ratios &amp; shade strip)</span></label>' +
        '<label class="check-tile"><input type="checkbox" id="chk-live-fonts"' + (state.liveFonts ? ' checked' : '') + '><span>Live preview fonts (Google Fonts when online)</span></label>' +
      '</div>' +
      '<div class="section-label">Keyboard Shortcuts</div>' +
      '<div class="shortcut-list">' +
        '<div class="shortcut-row"><span>Shuffle unlocked colors</span><kbd class="kbd">Space</kbd></div>' +
        '<div class="shortcut-row"><span>Undo last change</span><kbd class="kbd">Ctrl + Z</kbd></div>' +
        '<div class="shortcut-row"><span>Redo change</span><kbd class="kbd">Ctrl + Y</kbd></div>' +
        '<div class="shortcut-row"><span>Jump to Step 1&ndash;5</span><kbd class="kbd">Alt + 1..5</kbd></div>' +
        '<div class="shortcut-row"><span>Switch preview tabs</span><kbd class="kbd">&larr; / &rarr;</kbd></div>' +
        '<div class="shortcut-row"><span>Close popup window</span><kbd class="kbd">Esc</kbd></div>' +
      '</div>' +
      '<div class="readability-tips" style="margin-top:14px;">' +
        '<p><strong>Built with W3C WCAG 2.2:</strong> Uses the official <code>0.04045</code> sRGB luminance formula, checks SC 1.4.1 (Use of Color), 1.4.3 (AA), 1.4.6 (AAA), 1.4.11 (3:1 UI borders/graphics), 2.4.11 (focus not obscured), 2.4.13 (dual-ring focus), and 2.5.8 (24&times;24px minimum targets). <a class="wcag22-link" href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Read W3C WCAG 2.2 &nearr;</a></p>' +
      '</div>' +
      '<div class="step-footer" style="margin-top:14px;padding:12px 0 0;">' +
        '<button type="button" class="btn-secondary btn-xs" id="btn-show-quickstart">Show Step 1 Quick Tip</button>' +
        '<button type="button" class="btn-secondary btn-xs" id="btn-reset-all">Reset Palette to Default</button>' +
      '</div>'
    );
    showModal();
  }

  function setModalWide(wide) {
    var card = dom.modalBackdrop.querySelector('.modal-card');
    if (card) card.classList.toggle('is-wide', Boolean(wide));
  }

  function renderBrandsGrid() {
    var q = state.brandQuery.trim().toLowerCase();
    var list = BT.TEMPLATES.filter(function (b) {
      var matchInd = state.brandFilter === 'all' || b.indId === state.brandFilter;
      if (!matchInd) return false;
      if (!q) return true;
      var hay = (b.name + ' ' + b.industry + ' ' + b.subNiche + ' ' + (b.eduTag || '') + ' ' + b.psychology + ' ' + (b.bestFor || []).join(' ')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    var gridEl = document.getElementById('brand-tpl-grid');
    if (!gridEl) return;
    if (!list.length) {
      gridEl.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No brand templates match your search. Try "coffee", "saas", "luxury", "skincare", or "finance".</div>';
      return;
    }

    gridEl.innerHTML = list.map(function (b) {
      var bLum = CE.relativeLuminance(b.base);
      var sLum = CE.relativeLuminance(b.secondaries[0]);
      var bannerBg = bLum <= sLum ? b.base : b.secondaries[0];
      var bannerFg = CE.bestTextColor(bannerBg, '#0B1020', '#FFFFFF');
      var bannerAcc = CE.contrastRatio(b.accent, bannerBg) >= 3.0 ? b.accent : CE.ensureContrast(b.accent, bannerBg, 4.5, CE.relativeLuminance(bannerBg) < 0.2 ? 'lighter' : 'darker');
      var pillBg = CE.hexToRgbaString(bannerFg === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.3);
      var wmCls = 'brand-tpl-wordmark' + (b.fontStyle === 'serif' ? ' is-serif' : (b.fontStyle === 'display' ? ' is-display' : ''));

      var circles = b.swatches.map(function (s) {
        return (
          '<div class="brand-tpl-dot-wrap" title="' + esc(s.name + ' ' + s.hex) + '">' +
            '<span class="brand-tpl-dot" style="background:' + s.hex + ';"></span>' +
            '<span class="brand-tpl-dot-hex">' + s.hex + '</span>' +
          '</div>'
        );
      }).join('');

      return (
        '<div class="brand-tpl-card">' +
          '<div class="brand-tpl-banner" style="background:' + bannerBg + ';color:' + bannerFg + ';">' +
            '<span class="brand-tpl-ind" style="background:' + pillBg + ';color:' + bannerFg + ';">' + esc(b.eduTag || b.industry) + '</span>' +
            '<div class="' + wmCls + '">' + esc(b.wordmark) + '</div>' +
            '<div class="brand-tpl-rule" style="background:' + bannerAcc + ';"></div>' +
            '<div class="brand-tpl-niche">' + esc(b.subNiche) + '</div>' +
          '</div>' +
          '<div class="brand-tpl-body">' +
            '<div class="brand-tpl-circles">' + circles + '</div>' +
            '<p class="brand-tpl-psych">' + esc(b.psychology) + '</p>' +
            '<div class="brand-tpl-font">Type: ' + esc(b.fontPairing) + '</div>' +
            '<div class="brand-tpl-foot">' +
              '<span class="preset-cat">' + esc((b.bestFor || []).slice(0, 2).join(' · ')) + (CE.checkColorblindSafety(b.base, b.secondaries, b.accent).rgSafe ? ' <span class="cvd-safe-chip" title="Distinct for red-green colorblind viewers">&#10003; CVD</span>' : '') + '</span>' +
              '<button type="button" class="btn-primary btn-xs" data-load-brand="' + esc(b.id) + '">Use Template</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function openLibraryModal(tab) {
    if (tab === 'brands' || tab === 'presets') {
      state.libraryTab = tab;
    }
    var isBrands = state.libraryTab !== 'presets';
    setModalWide(true);
    dom.modalTitle.textContent = 'Palette Library';
    dom.modalSub.textContent = isBrands
      ? BT.TEMPLATES.length + ' industry-researched color schemes with font pairings, psychology notes, and live Brand Kit previews.'
      : CE.PRESET_THEMES.length + ' verified starter palettes for editorial, UI, video, training, education, and colorblind-safe design.';

    var topTabsHtml = (
      '<div class="lib-tabs" role="tablist" aria-label="Library sections">' +
        '<button type="button" class="lib-tab-btn' + (isBrands ? ' is-active' : '') + '" data-library-tab="brands" role="tab" aria-selected="' + isBrands + '">Brands &amp; Edu (' + BT.TEMPLATES.length + ')</button>' +
        '<button type="button" class="lib-tab-btn' + (!isBrands ? ' is-active' : '') + '" data-library-tab="presets" role="tab" aria-selected="' + (!isBrands) + '">Quick Presets (' + CE.PRESET_THEMES.length + ')</button>' +
      '</div>'
    );

    if (isBrands) {
      var pillsHtml = BT.INDUSTRIES.map(function (ind) {
        var cnt = ind.id === 'all' ? BT.TEMPLATES.length : BT.TEMPLATES.filter(function (b) { return b.indId === ind.id; }).length;
        return '<button type="button" class="pill-btn' + (state.brandFilter === ind.id ? ' is-active' : '') + '" data-brand-filter="' + ind.id + '">' + esc(ind.label) + ' (' + cnt + ')</button>';
      }).join('');

      dom.modalBody.innerHTML = (
        topTabsHtml +
        '<div class="brand-toolbar">' +
          '<input type="search" id="brand-search-input" class="brand-search" value="' + esc(state.brandQuery) + '" placeholder="Search brand type, niche, or vibe (e.g. coffee, saas, skincare, fitness, luxury, finance)..." aria-label="Search brand templates">' +
          '<div class="filter-pills" style="margin:0;">' + pillsHtml + '</div>' +
        '</div>' +
        '<div class="brand-grid" id="brand-tpl-grid"></div>'
      );
      renderBrandsGrid();
      showModal('#brand-search-input');
      return;
    }

    var cats = [
      { id: 'all', label: 'All (' + CE.PRESET_THEMES.length + ')' },
      { id: 'education', label: 'Education' },
      { id: 'cvd', label: '✓ Colorblind-Safe' },
      { id: 'editorial', label: 'Editorial' },
      { id: 'ui', label: 'UI & Product' },
      { id: 'video', label: 'Video & Motion' },
      { id: 'training', label: 'Training & Slides' }
    ];
    var list = CE.PRESET_THEMES.map(function (p, idx) { return Object.assign({ _idx: idx }, p); })
      .filter(function (p) { return state.presetFilter === 'all' || p.catId === state.presetFilter; });

    var tabsHtml = '<div class="filter-pills" style="margin-bottom:14px;">' + cats.map(function (c) {
      return '<button type="button" class="pill-btn' + (state.presetFilter === c.id ? ' is-active' : '') + '" data-preset-filter="' + c.id + '">' + c.label + '</button>';
    }).join('') + '</div>';

    dom.modalBody.innerHTML = topTabsHtml + tabsHtml + '<div class="preset-grid">' + list.map(function (p) {
      var has2 = p.secondaries.length === 2;
      var hexes = [p.base].concat(p.secondaries).concat([p.accent]);
      return (
        '<div class="preset-card">' +
          '<div class="preset-bar">' +
            '<div style="flex:5;background:' + p.base + ';"></div>' +
            '<div style="flex:' + (has2 ? 2.5 : 3.5) + ';background:' + p.secondaries[0] + ';"></div>' +
            (has2 ? '<div style="flex:1.5;background:' + p.secondaries[1] + ';"></div>' : '') +
            '<div style="flex:1.5;background:' + p.accent + ';"></div>' +
          '</div>' +
          '<div class="preset-info">' +
            '<div class="preset-top">' +
              '<span class="preset-name">' + esc(p.name) + '</span>' +
              '<span class="preset-cat">' + esc(p.category) + '</span>' +
            '</div>' +
            (p.vibe ? '<div class="preset-vibe">' + esc(p.vibe) + '</div>' : '') +
            '<div class="preset-hexes">' + hexes.map(function (h) { return '<span class="preset-hex-tag">' + h + '</span>'; }).join('') + '</div>' +
            '<p class="preset-note">' + esc(p.note) + '</p>' +
            '<div class="preset-actions">' +
              '<button type="button" class="btn-primary btn-xs" data-load-preset="' + p._idx + '">Apply Theme</button>' +
              (CE.checkColorblindSafety(p.base, p.secondaries, p.accent).rgSafe ? '<span class="cvd-safe-chip" title="Distinct for red-green colorblind viewers">&#10003; CVD-Safe</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('') + '</div>';
    showModal();
  }

  function openBrandsModal() {
    openLibraryModal('brands');
  }

  function openPresetsModal() {
    openLibraryModal('presets');
  }

  function openSavedModal() {
    setModalWide(false);
    dom.modalTitle.textContent = 'Saved Palettes';
    dom.modalSub.textContent = 'Stored locally in your browser. Export JSON to back up or move between devices.';
    var toolbarHtml = (
      '<div class="saved-toolbar">' +
        '<span class="saved-toolbar-note">' + state.saved.length + ' saved ' + (state.saved.length === 1 ? 'palette' : 'palettes') + '</span>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="btn-secondary btn-xs" id="btn-export-saved"' + (!state.saved.length ? ' disabled' : '') + '>Export JSON</button>' +
          '<label class="btn-secondary btn-xs" for="import-saved-input" style="cursor:pointer;">Import JSON</label>' +
          '<input type="file" id="import-saved-input" accept=".json,application/json" hidden>' +
        '</div>' +
      '</div>'
    );
    if (!state.saved.length) {
      dom.modalBody.innerHTML = toolbarHtml + '<div class="empty-state">No palettes saved yet. Finish a palette and click <strong>Save</strong> in Step 5 to keep it here, or import a JSON backup.</div>';
    } else {
      dom.modalBody.innerHTML = toolbarHtml + '<div class="preset-grid">' + state.saved.map(function (p) {
        var has2 = p.secondaries.length === 2;
        return (
          '<div class="preset-card">' +
            '<div class="preset-bar">' +
              '<div style="flex:6;background:' + p.base + ';"></div>' +
              '<div style="flex:' + (has2 ? 2 : 3) + ';background:' + p.secondaries[0] + ';"></div>' +
              (has2 ? '<div style="flex:1;background:' + p.secondaries[1] + ';"></div>' : '') +
              '<div style="flex:1;background:' + p.accent + ';"></div>' +
            '</div>' +
            '<div class="preset-info">' +
              '<div class="preset-top">' +
                '<span class="preset-name">' + esc(p.name) + '</span>' +
                '<span class="preset-cat">' + esc(p.base) + '</span>' +
              '</div>' +
              '<div class="preset-actions" style="margin-top:8px;">' +
                '<button type="button" class="btn-primary btn-xs" data-load-saved="' + esc(p.id) + '">Load</button>' +
                '<button type="button" class="btn-secondary btn-xs' + (state.pendingDeleteId === p.id ? ' btn-danger-confirm' : '') + '" data-delete-saved="' + esc(p.id) + '">' + (state.pendingDeleteId === p.id ? 'Confirm Delete?' : 'Delete') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    }
    showModal();
  }

  function closeModal() {
    dom.modalBackdrop.hidden = true;
    state.pendingDeleteId = null;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  /* ---------- Event Delegation ---------- */

  document.addEventListener('click', function (e) {
    // 2-Point pixel contrast picker click on inspect canvas
    if (e.target && e.target.id === 'az-inspect-canvas') {
      var sample = sampleInspectCanvas(e.target, e);
      if (sample) {
        var slot = state.spotPicker.activeSlot || 'fg';
        if (slot === 'fg') {
          state.spotPicker.fg = sample.hex;
          state.spotPicker.fgPt = { x: sample.x, y: sample.y };
          state.spotPicker.activeSlot = 'bg';
        } else {
          state.spotPicker.bg = sample.hex;
          state.spotPicker.bgPt = { x: sample.x, y: sample.y };
        }
        renderPreview();
      }
      return;
    }

    // Handle lock button inside floating dock swatch first
    var lockEl = e.target.closest('[data-toggle-lock]');
    if (lockEl) {
      e.stopPropagation();
      var lk = lockEl.getAttribute('data-toggle-lock');
      state.locks[lk] = !state.locks[lk];
      renderPreview();
      showToast(state.locks[lk] ? 'Color locked' : 'Color unlocked');
      return;
    }

    // Handle floating dock swatch click -> navigate to step
    var dockSw = e.target.closest('[data-dock-step]');
    if (dockSw) {
      state.step = Number(dockSw.getAttribute('data-dock-step'));
      var ds = dockSw.getAttribute('data-dock-slot');
      if (ds !== null) state.activeSecondarySlot = Number(ds);
      renderAll();
      return;
    }

    var target = e.target.closest('button');
    if (!target) return;

    // Copy hex swatch
    var copyHex = target.getAttribute('data-copy-hex');
    if (copyHex) {
      copyText(copyHex, copyHex);
      return;
    }

    // Navigate step
    var goStep = target.getAttribute('data-go-step');
    if (goStep) {
      state.step = Number(goStep);
      var goSlot = target.getAttribute('data-go-slot');
      if (goSlot !== null) state.activeSecondarySlot = Number(goSlot);
      renderAll();
      var stepNames = ['', 'Step 1: Pick your main color', 'Step 2: Choose secondary colors', 'Step 3: Choose accent color', 'Step 4: Text colors and readability', 'Step 5: Review and export'];
      announce(stepNames[state.step] || '');
      return;
    }

    if (target.id === 'btn-toggle-ui-mode') {
      state.uiMode = state.uiMode === 'simple' ? 'pro' : 'simple';
      applyUiMode();
      renderSelector();
      showToast(state.uiMode === 'simple' ? 'Switched to Simple mode' : 'Switched to Pro mode');
      return;
    }

    var libTab = target.getAttribute('data-library-tab');
    if (libTab) {
      openLibraryModal(libTab);
      return;
    }

    var spotSlot = target.getAttribute('data-spot-slot');
    if (spotSlot === 'fg' || spotSlot === 'bg') {
      state.spotPicker.activeSlot = spotSlot;
      renderPreview();
      return;
    }

    if (target.id === 'btn-spot-clear') {
      state.spotPicker = { activeSlot: 'fg', fg: null, bg: null, fgPt: null, bgPt: null };
      renderPreview();
      return;
    }

    if (target.id === 'btn-export-saved') {
      EX.downloadText('hueframe-saved-palettes.json', JSON.stringify(state.saved, null, 2), 'application/json');
      showToast('Exported ' + state.saved.length + ' saved palettes');
      return;
    }

    if (target.id === 'btn-dismiss-qs') {
      state.hideQuickStart = true;
      try { localStorage.setItem(QS_KEY, '1'); } catch (err) { /* ignore */ }
      renderSelector();
      return;
    }

    if (target.id === 'btn-show-quickstart') {
      state.hideQuickStart = false;
      try { localStorage.removeItem(QS_KEY); } catch (err) { /* ignore */ }
      closeModal();
      state.step = 1;
      renderAll();
      showToast('Quick tip restored on Step 1');
      return;
    }

    if (target.id === 'btn-qs-brands') {
      openBrandsModal();
      return;
    }

    if (target.id === 'btn-clear-applied-grad') {
      state.gradient.applyToPreviews = false;
      renderPreview();
      showToast('Switched previews back to solid Base');
      return;
    }

    if (target.id === 'btn-reset-all') {
      state.base = '#0D1B2A';
      state.secondaryCount = 1;
      state.activeSecondarySlot = 0;
      state.secondaries = ['#1B4965', '#E6F4F1'];
      state.accent = '#F4B400';
      state.locks = { sec0: false, sec1: false, accent: false };
      state.activeBrand = null;
      state.paletteName = 'Cinema Navy & Gold';
      state.goal = 'all';
      state.gradient.applyToPreviews = false;
      clearTextOverrides();
      closeModal();
      renderAll();
      showToast('Reset to default palette');
      return;
    }

    // Toggle lock
    var lockKey = target.getAttribute('data-toggle-lock');
    if (lockKey) {
      state.locks[lockKey] = !state.locks[lockKey];
      renderPreview();
      showToast(state.locks[lockKey] ? 'Color locked' : 'Color unlocked');
      return;
    }

    // Step 1: Project goal, base filter & pick
    var setGoal = target.getAttribute('data-set-goal');
    if (setGoal) {
      state.goal = setGoal;
      if (setGoal === 'video' && (state.previewMode === 'ui' || state.previewMode === 'training')) state.previewMode = 'thumbnail';
      if (setGoal === 'training' && state.previewMode !== 'readability') state.previewMode = 'training';
      if (setGoal === 'ui') state.previewMode = 'ui';
      if (setGoal === 'editorial') state.previewMode = 'board';
      renderAll();
      return;
    }

    // Gradients tab interactions
    var pickGrad = target.getAttribute('data-pick-gradient');
    if (pickGrad) {
      var listG = CE.getGradientOptions(currentTokens());
      var matchedG = listG.find(function (item) { return item.id === pickGrad; });
      if (matchedG) {
        state.gradient.presetId = matchedG.id;
        state.gradient.type = matchedG.type;
        if (matchedG.angle !== undefined) state.gradient.angle = matchedG.angle;
        state.gradient.reverse = false;
        state.gradient.soften = false;
        renderPreview();
      }
      return;
    }

    var gradType = target.getAttribute('data-grad-type');
    if (gradType) {
      state.gradient.presetId = 'custom';
      state.gradient.type = gradType;
      renderPreview();
      return;
    }

    var gradFilter = target.getAttribute('data-grad-filter');
    if (gradFilter) {
      state.gradient.filter = gradFilter;
      renderPreview();
      return;
    }

    var gradOverlay = target.getAttribute('data-grad-overlay');
    if (gradOverlay) {
      state.gradient.overlay = gradOverlay;
      renderPreview();
      return;
    }

    var copyGradCss = target.getAttribute('data-copy-grad-css');
    if (copyGradCss) {
      copyText(copyGradCss, 'gradient CSS');
      return;
    }

    if (target.id === 'btn-copy-active-grad') {
      var ag = resolveActiveGradient();
      copyText('background: ' + ag.css + ';', ag.name + ' CSS');
      return;
    }

    if (target.id === 'btn-download-grad-png') {
      EX.downloadGradientPng(resolveActiveGradient(), state.paletteName);
      showToast('Downloading 1920×1080 gradient PNG...');
      return;
    }

    if (target.id === 'btn-toggle-apply-grad') {
      state.gradient.applyToPreviews = !state.gradient.applyToPreviews;
      renderPreview();
      showToast(state.gradient.applyToPreviews ? 'Gradient applied to UI, Title & Thumbnail' : 'Reverted previews to solid Base');
      return;
    }

    if (target.id === 'btn-grad-reverse') {
      state.gradient.presetId = 'custom';
      state.gradient.reverse = !state.gradient.reverse;
      renderPreview();
      return;
    }

    if (target.id === 'btn-grad-soften') {
      state.gradient.presetId = 'custom';
      state.gradient.soften = !state.gradient.soften;
      renderPreview();
      return;
    }

    var slideStyle = target.getAttribute('data-slide-style');
    if (slideStyle) {
      var pmSlide = target.getAttribute('data-preview');
      if (pmSlide) state.previewMode = pmSlide;
      state.slideStyle = slideStyle;
      renderPreview();
      return;
    }

    if (target.id === 'btn-soften-base-glare') {
      state.base = '#FAF7F0';
      clearTextOverrides(['textPrimary', 'textMuted', 'accentTextOnBase']);
      renderAll();
      showToast('Softened Base to Notebook Cream (#FAF7F0)');
      return;
    }

    if (target.id === 'btn-open-edu-brands') {
      state.brandFilter = 'education';
      openBrandsModal();
      return;
    }

    var boardStyle = target.getAttribute('data-board-style');
    if (boardStyle) {
      var pmBoard = target.getAttribute('data-preview');
      if (pmBoard) state.previewMode = pmBoard;
      state.boardStyle = boardStyle;
      renderPreview();
      return;
    }

    var brandFilter = target.getAttribute('data-brand-filter');
    if (brandFilter) {
      state.brandFilter = brandFilter;
      openBrandsModal();
      return;
    }

    var loadBrandId = target.getAttribute('data-load-brand');
    if (loadBrandId) {
      var bt = BT.TEMPLATES.find(function (item) { return item.id === loadBrandId; });
      if (bt) {
        state.base = bt.base;
        state.secondaries[0] = bt.secondaries[0];
        if (bt.secondaries[1]) {
          state.secondaries[1] = bt.secondaries[1];
          state.secondaryCount = 2;
        } else {
          state.secondaryCount = 1;
          state.activeSecondarySlot = 0;
        }
        state.accent = bt.accent;
        state.paletteName = bt.name + ' (' + bt.subNiche + ')';
        state.activeBrand = bt;
        state.locks = { sec0: false, sec1: false, accent: false };
        clearTextOverrides();
        state.previewMode = 'brand';
        closeModal();
        renderAll();
        showToast('Applied ' + bt.name + ' brand template');
      }
      return;
    }

    var presetFilter = target.getAttribute('data-preset-filter');
    if (presetFilter) {
      state.presetFilter = presetFilter;
      openPresetsModal();
      return;
    }

    var baseFilter = target.getAttribute('data-base-filter');
    if (baseFilter) {
      state.baseFilter = baseFilter;
      renderSelector();
      return;
    }

    var pickBase = target.getAttribute('data-pick-base');
    if (pickBase) {
      setBaseColor(pickBase, target.getAttribute('data-pick-name'));
      renderAll();
      return;
    }

    if (target.id === 'btn-random-base') {
      var list = CE.CURATED_BASES;
      var pick = list[Math.floor(Math.random() * list.length)];
      if (pick.hex === state.base) {
        var h = Math.floor(Math.random() * 360);
        var s = 18 + Math.floor(Math.random() * 58);
        var l = Math.random() < 0.5 ? (10 + Math.floor(Math.random() * 14)) : (88 + Math.floor(Math.random() * 9));
        setBaseColor(CE.hslToHex(h, s, l));
      } else {
        setBaseColor(pick.hex, pick.name);
      }
      renderAll();
      return;
    }

    // Step 2: Secondary count, slot, filter, pick
    var secCount = target.getAttribute('data-sec-count');
    if (secCount) {
      state.secondaryCount = Number(secCount);
      if (state.secondaryCount === 1) {
        state.activeSecondarySlot = 0;
        if (state.ratioPreset.split('-').length === 4) state.ratioPreset = '60-30-10';
      } else {
        if (state.ratioPreset.split('-').length === 3) state.ratioPreset = '60-20-10-10';
        if (CE.colorDistance(state.secondaries[0], state.secondaries[1]) < 40) {
          adaptDownstreamFromBase();
        }
      }
      renderAll();
      return;
    }

    var secSlot = target.getAttribute('data-sec-slot');
    if (secSlot !== null) {
      state.activeSecondarySlot = Number(secSlot);
      renderSelector();
      return;
    }

    var secFilter = target.getAttribute('data-sec-filter');
    if (secFilter) {
      state.secFilter = secFilter;
      renderSelector();
      return;
    }

    var pickSec = target.getAttribute('data-pick-secondary');
    if (pickSec) {
      setSecondaryColor(state.activeSecondarySlot, pickSec);
      renderAll();
      return;
    }

    // Step 3: Accent filter & pick
    var accFilter = target.getAttribute('data-acc-filter');
    if (accFilter) {
      state.accFilter = accFilter;
      renderSelector();
      return;
    }

    var pickAcc = target.getAttribute('data-pick-accent');
    if (pickAcc) {
      setAccentColor(pickAcc);
      renderAll();
      return;
    }

    if (target.id === 'btn-open-cvd-presets') {
      state.presetFilter = 'cvd';
      openPresetsModal();
      return;
    }

    var previewCvd = target.getAttribute('data-preview-cvd');
    if (previewCvd) {
      state.visionMode = previewCvd;
      if (dom.visionSelect) dom.visionSelect.value = previewCvd;
      renderAll();
      showToast(previewCvd === 'normal' ? 'Preview vision reset to Normal' : 'Previewing ' + previewCvd);
      return;
    }

    if (target.getAttribute('data-fix-cvd')) {
      var fixed = CE.fixColorblindPalette(state.base, activeSecondaries(), state.accent, state.cvd.type);
      state.accent = fixed.accent;
      clearTextOverrides(['onAccent', 'accentTextOnBase', 'accentTextOnSec1', 'accentTextOnSec2']);
      renderAll();
      showToast('Updated accent to ' + fixed.accent + ' for better colorblind distinction');
      announce('Accent updated to ' + fixed.accent + ' for colorblind safety');
      return;
    }

    // Colorblind profile modal selections
    var cvdProf = target.getAttribute('data-cvd-profile');
    if (cvdProf) {
      state.cvd.type = cvdProf;
      if (cvdProf === 'none') {
        state.cvd.shapes = false; state.cvd.patterns = false; state.cvd.labels = false; state.cvd.okabeStatus = false; state.cvd.safeOnly = false;
      } else {
        state.cvd.shapes = true; state.cvd.patterns = true; state.cvd.labels = true; state.cvd.okabeStatus = true;
      }
      applyCvdAssist();
      renderAll();
      openCvdModal();
      return;
    }

    if (target.id === 'btn-open-cvd-check') {
      closeModal();
      state.step = 4;
      state.textSurface = 'cvd';
      renderAll();
      return;
    }

    // Picker input mode & format cycle & eyedropper & image apply
    var pm = target.getAttribute('data-picker-mode');
    if (pm) {
      state.pickerMode = pm;
      renderSelector();
      return;
    }

    if (target.id === 'btn-cycle-format') {
      var order = ['hex', 'rgb', 'hsl'];
      state.codeFormat = order[(order.indexOf(state.codeFormat) + 1) % order.length];
      renderSelector();
      return;
    }

    if (target.id === 'btn-eyedropper' && typeof window.EyeDropper === 'function') {
      var dropper = new window.EyeDropper();
      dropper.open().then(function (res) {
        if (res && res.sRGBHex) {
          setBaseColor(res.sRGBHex);
          renderAll();
          showToast('Picked ' + res.sRGBHex.toUpperCase());
        }
      }).catch(function () { /* cancelled */ });
      return;
    }

    if (target.id === 'btn-open-analyze-from-img') {
      state.previewMode = 'analyze';
      renderPreview(true);
      return;
    }

    if (target.id === 'btn-az-load' && state.analysisReport) {
      var sg = state.analysisReport.suggested;
      state.base = sg.base;
      state.secondaries[0] = sg.secondary;
      if (sg.secondary2) {
        state.secondaries[1] = sg.secondary2;
        state.secondaryCount = 2;
      } else {
        state.secondaryCount = 1;
        state.activeSecondarySlot = 0;
      }
      state.accent = sg.accent;
      state.paletteName = state.analysisReport.fileName.replace(/\.[^.]+$/, '') + ' Palette';
      state.activeBrand = null;
      clearTextOverrides();
      renderAll();
      showToast('Loaded extracted palette into studio');
      return;
    }

    if (target.id === 'btn-az-autofix' && state.analysisReport) {
      var repFix = state.analysisReport;
      var sg2 = repFix.suggested;
      var newBase = repFix.stats.hasStarkGlare ? '#FAF7F0' : sg2.base;
      var newSecs = sg2.secondary2 ? [sg2.secondary, sg2.secondary2] : [sg2.secondary];
      var cvdFixed = CE.fixColorblindPalette(newBase, newSecs, sg2.accent, state.cvd.type);
      var newAcc = CE.ensureContrast(cvdFixed.accent, newBase, 3.0);
      state.base = newBase;
      state.secondaries[0] = newSecs[0];
      if (newSecs[1]) {
        state.secondaries[1] = newSecs[1];
        state.secondaryCount = 2;
      } else {
        state.secondaryCount = 1;
        state.activeSecondarySlot = 0;
      }
      state.accent = newAcc;
      state.paletteName = repFix.fileName.replace(/\.[^.]+$/, '') + ' (Fixed)';
      state.activeBrand = null;
      clearTextOverrides();
      state.previewMode = 'ui';
      renderAll();
      showToast('Applied auto-fixed accessible palette');
      return;
    }

    if (target.id === 'btn-az-copy' && state.analysisReport && IA) {
      copyText(IA.formatReportMarkdown(state.analysisReport), 'audit report');
      return;
    }

    if (target.id === 'btn-apply-img-palette' && state.extractedColors.length >= 2) {
      var ext = state.extractedColors;
      state.base = ext[0];
      state.secondaries[0] = ext[1];
      if (ext.length >= 4 && state.secondaryCount === 2) {
        state.secondaries[1] = ext[2];
        state.accent = ext[3];
      } else {
        state.accent = ext[2] || ext[1];
      }
      state.paletteName = 'Extracted Image Palette';
      state.activeBrand = null;
      clearTextOverrides();
      renderAll();
      showToast('Applied colors from image');
      return;
    }

    if (target.getAttribute('data-toggle-safe-only')) {
      state.cvd.safeOnly = !state.cvd.safeOnly;
      applyCvdAssist();
      renderSelector();
      return;
    }

    if (target.getAttribute('data-reset-rec-filters')) {
      state.tempFilter = 'all';
      state.cvd.safeOnly = false;
      state.secFilter = 'all';
      state.accFilter = 'all';
      applyCvdAssist();
      renderSelector();
      return;
    }

    // Step 4: Text surface switcher, pick recommended text color, reset
    var openRd = target.getAttribute('data-open-readability');
    if (openRd) {
      state.textSurface = openRd;
      state.step = 4;
      if (openRd !== 'cvd') state.previewMode = 'readability';
      renderAll();
      return;
    }

    var textSurf = target.getAttribute('data-text-surface');
    if (textSurf) {
      state.textSurface = textSurf;
      renderSelector();
      return;
    }

    var setTextToken = target.getAttribute('data-set-text-token');
    if (setTextToken) {
      var txHex = CE.normalizeHex(target.getAttribute('data-set-text-hex'));
      if (txHex) {
        state.textOverrides[setTextToken] = txHex;
        renderAll();
      }
      return;
    }

    if (target.id === 'btn-reset-text') {
      clearTextOverrides();
      showToast('Restored optimal auto-selected text colors');
      renderAll();
      return;
    }

    // Step 5: Auto-fix contrast
    var fixType = target.getAttribute('data-fix-contrast');
    if (fixType === 'text-base' || fixType === 'muted-base' || fixType === 'accent-link-base') {
      clearTextOverrides([fixType === 'text-base' ? 'textPrimary' : (fixType === 'muted-base' ? 'textMuted' : 'accentTextOnBase')]);
      showToast('Restored AA-safe text color on Base');
      renderAll();
      return;
    }
    if (fixType === 'text-sec1' || fixType === 'muted-sec1') {
      clearTextOverrides([fixType === 'text-sec1' ? 'onSecondary1' : 'onSecondary1Muted']);
      showToast('Restored AA-safe text color on Secondary');
      renderAll();
      return;
    }
    if (fixType === 'accent-base') {
      state.accent = CE.ensureContrast(state.accent, state.base, 4.5);
      clearTextOverrides(['onAccent', 'accentTextOnBase']);
      showToast('Adjusted accent lightness for better contrast');
      renderAll();
      return;
    }
    if (fixType === 'on-accent') {
      var bgLum = CE.relativeLuminance(state.accent);
      var hsl = CE.hexToHsl(state.accent);
      state.accent = CE.colorAtLuminance(hsl.h, hsl.s, bgLum > 0.18 ? 0.56 : 0.08);
      clearTextOverrides(['onAccent', 'accentTextOnBase', 'accentTextOnSec1', 'accentTextOnSec2']);
      showToast('Adjusted accent for readable button text');
      renderAll();
      return;
    }

    // Step 4: Export format & actions
    var expFmt = target.getAttribute('data-export-format');
    if (expFmt) {
      state.exportFormat = expFmt;
      renderSelector();
      return;
    }

    if (target.id === 'btn-copy-export') {
      var tExp = currentTokens();
      var payload = EX.getExportPayload(state.exportFormat, tExp, state.paletteName, resolveActiveGradient(tExp), getExportOpts());
      copyText(payload.code, state.exportFormat.toUpperCase() + ' export');
      return;
    }

    if (target.id === 'btn-download-export') {
      var tDl = currentTokens();
      var dl = EX.getExportPayload(state.exportFormat, tDl, state.paletteName, resolveActiveGradient(tDl), getExportOpts());
      EX.downloadText(dl.filename, dl.code, dl.mime);
      showToast('Downloaded ' + dl.filename);
      return;
    }

    if (target.id === 'btn-download-ase') {
      EX.downloadAseFile(currentTokens(), state.paletteName);
      showToast('Downloaded Adobe .ASE swatch file');
      return;
    }

    if (target.id === 'btn-copy-share-link') {
      syncHash();
      copyText(window.location.href, 'share link');
      return;
    }

    if (target.id === 'btn-download-png') {
      EX.downloadPngCard(currentTokens(), state.paletteName, getRatioShares());
      showToast('Generating PNG swatch card...');
      return;
    }

    if (target.id === 'btn-save-palette') {
      var nameIn = document.getElementById('palette-name-input');
      var name = (nameIn ? nameIn.value.trim() : '') || (CE.getColorName(state.base) + ' Scheme');
      state.paletteName = name;
      state.saved.unshift({
        id: 'pal-' + Date.now(),
        name: name,
        base: state.base,
        secondaries: activeSecondaries(),
        accent: state.accent,
        textOverrides: Object.assign({}, state.textOverrides)
      });
      if (state.saved.length > 100) state.saved.pop();
      saveStorage();
      showToast('Saved "' + name + '"');
      return;
    }

    // Preview group tabs
    var pvGroup = target.getAttribute('data-preview-group');
    if (pvGroup && PREVIEW_GROUPS[pvGroup]) {
      var curGroup = getGroupForMode(state.previewMode);
      if (curGroup !== pvGroup) {
        var firstItem = PREVIEW_GROUPS[pvGroup][0];
        state.previewMode = firstItem.mode;
        if (firstItem.slideStyle) state.slideStyle = firstItem.slideStyle;
        if (firstItem.boardStyle) state.boardStyle = firstItem.boardStyle;
        renderPreview(true);
      }
      return;
    }

    // Preview tabs / sub-tabs
    var pvMode = target.getAttribute('data-preview');
    if (pvMode) {
      state.previewMode = pvMode;
      renderPreview(true);
      return;
    }

    // Modal loads
    var presetIdx = target.getAttribute('data-load-preset');
    if (presetIdx !== null) {
      var p = CE.PRESET_THEMES[Number(presetIdx)];
      if (p) {
        state.base = p.base;
        state.secondaries[0] = p.secondaries[0];
        if (p.secondaries[1]) {
          state.secondaries[1] = p.secondaries[1];
          state.secondaryCount = 2;
        } else {
          state.secondaryCount = 1;
          state.activeSecondarySlot = 0;
        }
        state.accent = p.accent;
        state.paletteName = p.name;
        state.activeBrand = null;
        state.locks = { sec0: false, sec1: false, accent: false };
        clearTextOverrides();
        closeModal();
        renderAll();
        showToast('Loaded "' + p.name + '"');
      }
      return;
    }

    var savedId = target.getAttribute('data-load-saved');
    if (savedId) {
      var found = state.saved.find(function (item) { return item.id === savedId; });
      if (found) {
        state.base = found.base;
        state.secondaries[0] = found.secondaries[0];
        if (found.secondaries[1]) {
          state.secondaries[1] = found.secondaries[1];
          state.secondaryCount = 2;
        } else {
          state.secondaryCount = 1;
          state.activeSecondarySlot = 0;
        }
        state.accent = found.accent;
        state.paletteName = found.name;
        state.textOverrides = Object.assign({}, found.textOverrides || {});
        closeModal();
        renderAll();
        showToast('Loaded "' + found.name + '"');
      }
      return;
    }

    var delId = target.getAttribute('data-delete-saved');
    if (delId) {
      if (state.pendingDeleteId !== delId) {
        state.pendingDeleteId = delId;
        openSavedModal();
        return;
      }
      state.pendingDeleteId = null;
      state.saved = state.saved.filter(function (item) { return item.id !== delId; });
      saveStorage();
      openSavedModal();
      showToast('Deleted saved palette');
      return;
    }
  });

  // Live input handlers
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'base-color-input') {
      setBaseColor(t.value);
      syncBasePickerLive();
    } else if (t.id === 'base-hex-input') {
      var norm = CE.normalizeHex(t.value);
      var errEl = document.getElementById('base-hex-error');
      if (norm) {
        t.classList.remove('is-invalid');
        t.setAttribute('aria-invalid', 'false');
        if (errEl) errEl.hidden = true;
        setBaseColor(norm);
        syncBasePickerLive();
      } else {
        t.classList.add('is-invalid');
        t.setAttribute('aria-invalid', 'true');
        if (errEl) errEl.hidden = false;
      }
    } else if (t.id === 'base-r' || t.id === 'base-g' || t.id === 'base-b') {
      var rv = Number(document.getElementById('base-r').value);
      var gv = Number(document.getElementById('base-g').value);
      var bv = Number(document.getElementById('base-b').value);
      setBaseColor(CE.rgbToHex(rv, gv, bv));
      syncBasePickerLive();
    } else if (t.id === 'spec-hue') {
      var curHsv = CE.hexToHsv(state.base);
      setBaseColor(CE.hsvToHex(Number(t.value), curHsv.s, curHsv.v));
      syncBasePickerLive();
    } else if (t.id === 'base-h' || t.id === 'base-s' || t.id === 'base-l') {
      var h = Number(document.getElementById('base-h').value);
      var s = Number(document.getElementById('base-s').value);
      var l = Number(document.getElementById('base-l').value);
      setBaseColor(CE.hslToHex(h, s, l));
      syncBasePickerLive();
    } else if (t.id === 'sec-color-input') {
      setSecondaryColor(state.activeSecondarySlot, t.value);
      var sh = document.getElementById('sec-hex-input');
      var sn = document.getElementById('sec-name-readout');
      var se = document.getElementById('sec-hex-error');
      if (sh) sh.value = state.secondaries[state.activeSecondarySlot];
      if (sn) sn.textContent = CE.getColorName(state.secondaries[state.activeSecondarySlot]);
      if (se) se.hidden = true;
      updateBrandMark();
      renderStepper();
      renderPreview();
      syncHash();
    } else if (t.id === 'sec-hex-input') {
      var ns = CE.normalizeHex(t.value);
      var se2 = document.getElementById('sec-hex-error');
      if (ns) {
        t.classList.remove('is-invalid');
        t.setAttribute('aria-invalid', 'false');
        if (se2) se2.hidden = true;
        setSecondaryColor(state.activeSecondarySlot, ns);
        var sc = document.getElementById('sec-color-input');
        var sn2 = document.getElementById('sec-name-readout');
        if (sc) sc.value = ns;
        if (sn2) sn2.textContent = CE.getColorName(ns);
        updateBrandMark();
        renderStepper();
        renderPreview();
        syncHash();
      } else {
        t.classList.add('is-invalid');
        t.setAttribute('aria-invalid', 'true');
        if (se2) se2.hidden = false;
      }
    } else if (t.id === 'acc-color-input') {
      setAccentColor(t.value);
      var ah = document.getElementById('acc-hex-input');
      var an = document.getElementById('acc-name-readout');
      var ae = document.getElementById('acc-hex-error');
      if (ah) ah.value = state.accent;
      if (an) an.textContent = CE.getColorName(state.accent);
      if (ae) ae.hidden = true;
      updateBrandMark();
      renderStepper();
      renderPreview();
      syncHash();
    } else if (t.id === 'acc-hex-input') {
      var na = CE.normalizeHex(t.value);
      var ae2 = document.getElementById('acc-hex-error');
      if (na) {
        t.classList.remove('is-invalid');
        t.setAttribute('aria-invalid', 'false');
        if (ae2) ae2.hidden = true;
        setAccentColor(na);
        var ac = document.getElementById('acc-color-input');
        var an2 = document.getElementById('acc-name-readout');
        if (ac) ac.value = na;
        if (an2) an2.textContent = CE.getColorName(na);
        updateBrandMark();
        renderStepper();
        renderPreview();
        syncHash();
      } else {
        t.classList.add('is-invalid');
        t.setAttribute('aria-invalid', 'true');
        if (ae2) ae2.hidden = false;
      }
    } else if (t.id === 'txt-custom-color') {
      var tok = t.getAttribute('data-custom-token');
      var cn = CE.normalizeHex(t.value);
      if (tok && cn) {
        state.textOverrides[tok] = cn;
        var th = document.getElementById('txt-custom-hex');
        if (th) th.value = cn;
        renderStepper();
        renderPreview();
      }
    } else if (t.id === 'txt-custom-hex') {
      var tok2 = t.getAttribute('data-custom-token');
      var cn2 = CE.normalizeHex(t.value);
      if (tok2 && cn2) {
        t.classList.remove('is-invalid');
        state.textOverrides[tok2] = cn2;
        var tc = document.getElementById('txt-custom-color');
        if (tc) tc.value = cn2;
        renderStepper();
        renderPreview();
      } else {
        t.classList.add('is-invalid');
      }
    } else if (t.id === 'brand-search-input') {
      state.brandQuery = t.value;
      renderBrandsGrid();
    } else if (t.id === 'grad-angle-input') {
      state.gradient.presetId = 'custom';
      state.gradient.angle = Number(t.value);
      var av = document.getElementById('val-grad-angle');
      if (av) av.innerHTML = state.gradient.angle + '&deg;';
      var agLive = resolveActiveGradient();
      var hero = document.getElementById('grad-hero-stage');
      if (hero) hero.style.background = agLive.css;
      var cssOut = document.getElementById('grad-css-readout');
      if (cssOut) cssOut.textContent = 'background: ' + agLive.css + ';';
    } else if (t.id === 'palette-name-input') {
      state.paletteName = t.value;
      if (dom.canvasTitle) dom.canvasTitle.textContent = state.paletteName || (CE.getColorName(state.base) + ' Scheme');
      var codeEl = document.getElementById('export-code-block');
      if (codeEl) {
        var tNm = currentTokens();
        codeEl.textContent = EX.getExportPayload(state.exportFormat, tNm, state.paletteName, resolveActiveGradient(tNm), getExportOpts()).code;
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains('temp-filter-select')) {
      state.tempFilter = t.value;
      renderSelector();
      return;
    }
    if (t.id === 'ratio-preset-select') {
      state.ratioPreset = t.value;
      renderAll();
      return;
    }
    var cvdChk = t.getAttribute('data-cvd-check');
    if (cvdChk) {
      state.cvd[cvdChk] = Boolean(t.checked);
      applyCvdAssist();
      renderAll();
      return;
    }
    var expChk = t.getAttribute('data-export-check');
    if (expChk) {
      state.exportInclude[expChk] = Boolean(t.checked);
      renderSelector();
      return;
    }
    if (t.id === 'chk-ui-mode') {
      state.uiMode = t.checked ? 'simple' : 'pro';
      applyUiMode();
      renderSelector();
      showToast(state.uiMode === 'simple' ? 'Switched to Simple mode' : 'Switched to Pro mode');
      return;
    }
    if (t.id === 'chk-live-fonts') {
      state.liveFonts = Boolean(t.checked);
      try { localStorage.setItem(FONTS_KEY, state.liveFonts ? '1' : '0'); } catch (err) { /* ignore */ }
      applyPreviewFonts();
      showToast(state.liveFonts ? 'Live preview fonts enabled' : 'Using system preview fonts');
      return;
    }
    if (t.id === 'import-saved-input' && t.files && t.files[0]) {
      var importFile = t.files[0];
      t.value = '';
      var fr = new FileReader();
      fr.onload = function (ev) {
        try {
          var arr = JSON.parse(String(ev.target.result || ''));
          if (!Array.isArray(arr)) throw new Error('Expected JSON array');
          var existingIds = {};
          state.saved.forEach(function (item) { existingIds[item.id] = true; });
          var added = 0;
          var toAdd = [];
          arr.forEach(function (item, idx) {
            if (!item || typeof item !== 'object') return;
            var b = CE.normalizeHex(item.base);
            var a = CE.normalizeHex(item.accent);
            if (!b || !a || !Array.isArray(item.secondaries) || !item.secondaries.length) return;
            var secs = item.secondaries.map(function (s) { return CE.normalizeHex(s); }).filter(Boolean).slice(0, 2);
            if (!secs.length) return;
            var id = (typeof item.id === 'string' && item.id) ? item.id : ('pal-imp-' + Date.now() + '-' + idx);
            if (existingIds[id]) return;
            existingIds[id] = true;
            toAdd.push({
              id: id,
              name: String(item.name || (CE.getColorName(b) + ' Scheme')).slice(0, 60),
              base: b,
              secondaries: secs,
              accent: a,
              textOverrides: (item.textOverrides && typeof item.textOverrides === 'object') ? item.textOverrides : {}
            });
            added++;
          });
          if (toAdd.length) {
            state.saved = toAdd.concat(state.saved).slice(0, 100);
            saveStorage();
            openSavedModal();
          }
          showToast(added ? ('Imported ' + added + ' ' + (added === 1 ? 'palette' : 'palettes')) : 'No new valid palettes found in JSON');
        } catch (err) {
          showToast('Could not import JSON file — invalid format');
        }
      };
      fr.readAsText(importFile);
      return;
    }
    if ((t.id === 'img-palette-input' || t.id === 'az-file-input') && t.files && t.files[0]) {
      processImageFile(t.files[0], t.id === 'az-file-input');
      t.value = '';
      return;
    }
    if (t.id === 'grad-mix-select') {
      state.gradient.presetId = 'custom';
      state.gradient.mix = e.target.value;
      renderPreview();
    }
    if (e.target.id === 'txt-custom-color' || e.target.id === 'txt-custom-hex') {
      if (CE.normalizeHex(e.target.value)) renderSelector();
    }
    if (e.target.id === 'base-h' || e.target.id === 'base-s' || e.target.id === 'base-l' || e.target.id === 'base-r' || e.target.id === 'base-g' || e.target.id === 'base-b' || e.target.id === 'spec-hue' || e.target.id === 'base-color-input' || e.target.id === 'sec-color-input' || e.target.id === 'acc-color-input') {
      pushHistory();
    }
  });

  // Double-click dock swatch to copy HEX
  document.addEventListener('dblclick', function (e) {
    var dockSw = e.target.closest('[data-dock-hex]');
    if (dockSw) {
      var hx = dockSw.getAttribute('data-dock-hex');
      if (hx) copyText(hx, hx);
    }
  });

  if (dom.btnUndo) dom.btnUndo.addEventListener('click', function () { restoreHistory(historyIndex - 1); });
  if (dom.btnRedo) dom.btnRedo.addEventListener('click', function () { restoreHistory(historyIndex + 1); });

  // Top bar & preview controls
  dom.visionSelect.addEventListener('change', function () {
    state.visionMode = this.value;
    renderPreview();
  });

  dom.btnSwap.addEventListener('click', function () {
    var prevBase = state.base;
    state.base = state.secondaries[0];
    state.secondaries[0] = prevBase;
    clearTextOverrides(['textPrimary', 'textMuted', 'accentTextOnBase', 'onSecondary1', 'onSecondary1Muted', 'accentTextOnSec1']);
    adaptAccentIfNeeded(false);
    renderAll();
    showToast('Swapped Base and Secondary');
  });

  dom.btnShuffle.addEventListener('click', function () {
    var secOpts = CE.getSecondaryOptions(state.base, state.goal);
    if (!state.locks.sec0 && secOpts.length > 0) {
      var pick = secOpts[Math.floor(Math.random() * Math.min(secOpts.length, 10))];
      state.secondaries[0] = pick.hex;
      clearTextOverrides(['onSecondary1', 'onSecondary1Muted', 'accentTextOnSec1']);
    }
    if (state.secondaryCount === 2 && !state.locks.sec1 && secOpts.length > 1) {
      var pool = secOpts.filter(function (o) { return CE.colorDistance(o.hex, state.secondaries[0]) > 100; });
      if (pool.length) {
        state.secondaries[1] = pool[Math.floor(Math.random() * pool.length)].hex;
        clearTextOverrides(['onSecondary2', 'onSecondary2Muted', 'accentTextOnSec2']);
      }
    }
    if (!state.locks.accent) {
      var accOpts = CE.getAccentOptions(state.base, activeSecondaries(), state.goal);
      if (accOpts.length) {
        var ap = accOpts[Math.floor(Math.random() * Math.min(accOpts.length, 12))];
        state.accent = ap.hex;
        clearTextOverrides(['onAccent', 'accentTextOnBase', 'accentTextOnSec1', 'accentTextOnSec2']);
      }
    }
    renderAll();
    showToast('Shuffled unlocked harmony colors');
  });

  // Hover readout for 2-point pixel contrast picker
  document.addEventListener('mousemove', function (e) {
    var readout = document.getElementById('az-hover-readout');
    if (!readout) return;
    if (e.target && e.target.id === 'az-inspect-canvas') {
      var s = sampleInspectCanvas(e.target, e);
      if (s) {
        var dot = document.getElementById('az-hover-dot');
        var txt = document.getElementById('az-hover-txt');
        if (dot) dot.style.background = s.hex;
        if (txt) txt.textContent = s.hex + ' · ' + CE.describeColorPlain(s.hex);
        readout.hidden = false;
        return;
      }
    }
    if (!readout.hidden) readout.hidden = true;
  });

  if (dom.btnOpenLibrary) {
    dom.btnOpenLibrary.addEventListener('click', function () { openLibraryModal(state.libraryTab); });
  }
  dom.btnOpenSaved.addEventListener('click', openSavedModal);
  if (dom.btnOpenHelp) dom.btnOpenHelp.addEventListener('click', openHelpModal);
  dom.btnCloseModal.addEventListener('click', closeModal);
  dom.modalBackdrop.addEventListener('click', function (e) {
    if (e.target === dom.modalBackdrop) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    // Modal focus trap & Escape
    if (!dom.modalBackdrop.hidden) {
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      if (e.key === 'Tab') {
        var focusables = dom.modalBackdrop.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]');
        if (focusables.length) {
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      return;
    }

    // Keyboard navigation on 2D spectrum square (WCAG 2.2 SC 2.1.1)
    if (e.target && e.target.id === 'spectrum-square') {
      var step = e.shiftKey ? 10 : 2;
      var cur = CE.hexToHsv(state.base);
      var changed = false;
      if (e.key === 'ArrowRight') { cur.s = CE.clamp(cur.s + step, 0, 100); changed = true; }
      else if (e.key === 'ArrowLeft') { cur.s = CE.clamp(cur.s - step, 0, 100); changed = true; }
      else if (e.key === 'ArrowUp') { cur.v = CE.clamp(cur.v + step, 0, 100); changed = true; }
      else if (e.key === 'ArrowDown') { cur.v = CE.clamp(cur.v - step, 0, 100); changed = true; }
      if (changed) {
        e.preventDefault();
        setBaseColor(CE.hsvToHex(cur.h, cur.s, cur.v));
        syncBasePickerLive();
        return;
      }
    }

    // Floating dock swatch keyboard activation
    if ((e.key === 'Enter' || e.code === 'Space') && e.target && e.target.hasAttribute('data-dock-step')) {
      e.preventDefault();
      state.step = Number(e.target.getAttribute('data-dock-step'));
      var ds = e.target.getAttribute('data-dock-slot');
      if (ds !== null) state.activeSecondarySlot = Number(ds);
      renderAll();
      return;
    }

    // WAI-ARIA arrow-key navigation across preview tabs
    if (e.target && e.target.classList && e.target.classList.contains('pv-tab')) {
      var tabs = Array.prototype.slice.call(dom.previewTabs.querySelectorAll('.pv-tab'));
      var idx = tabs.indexOf(e.target);
      var nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx >= 0) {
        e.preventDefault();
        tabs[nextIdx].focus();
        tabs[nextIdx].click();
        return;
      }
    }

    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);

    // Alt+1..5 jump directly to steps
    if (e.altKey && !isInput && /^[1-5]$/.test(e.key)) {
      e.preventDefault();
      state.step = Number(e.key);
      renderAll();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && !isInput) {
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        restoreHistory(historyIndex - 1);
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        restoreHistory(historyIndex + 1);
      }
    } else if (e.code === 'Space' && !isInput && tag !== 'button') {
      e.preventDefault();
      dom.btnShuffle.click();
    }
  });

  function processImageFile(file, openAnalyzeTab) {
    if (!file || !/^image\//.test(file.type)) {
      showToast('Please select an image file (PNG, JPG, WebP)');
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var dataUrl = ev.target.result;
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 180 / Math.max(img.width, img.height));
        var cw = Math.max(1, Math.round(img.width * scale));
        var ch = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw; canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        var pixels = ctx.getImageData(0, 0, cw, ch).data;
        state.extractedColors = CE.extractPaletteFromPixels(pixels, 5);
        state.analysisImageUrl = dataUrl;
        state.spotPicker = { activeSlot: 'fg', fg: null, bg: null, fgPt: null, bgPt: null };
        cachedInspectImg = null;
        cachedInspectUrl = null;
        if (IA) {
          state.analysisReport = IA.analyzeImagePixels(pixels, file.name);
        }
        if (openAnalyzeTab) {
          state.previewMode = 'analyze';
          renderAll();
          if (state.analysisReport) {
            showToast('Audit complete: ' + state.analysisReport.overall + '/100 (' + state.analysisReport.verdict + ')');
            announce('Image audit complete. Score ' + state.analysisReport.overall + ' out of 100, rated ' + state.analysisReport.verdict);
          }
        } else {
          renderSelector();
          showToast('Extracted ' + state.extractedColors.length + ' colors from image');
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  // Drag-and-drop support on the Analyze tab dropzone
  document.addEventListener('dragover', function (e) {
    var dz = e.target && e.target.closest ? e.target.closest('#az-dropzone') : null;
    if (dz) {
      e.preventDefault();
      dz.classList.add('is-dragover');
    }
  });
  document.addEventListener('dragleave', function (e) {
    var dz = e.target && e.target.closest ? e.target.closest('#az-dropzone') : null;
    if (dz && !dz.contains(e.relatedTarget)) {
      dz.classList.remove('is-dragover');
    }
  });
  document.addEventListener('drop', function (e) {
    var dz = e.target && e.target.closest ? e.target.closest('#az-dropzone') : null;
    if (dz) {
      e.preventDefault();
      dz.classList.remove('is-dragover');
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) processImageFile(file, true);
    }
  });

  // Paste screenshot directly (Ctrl+V) to analyze
  document.addEventListener('paste', function (e) {
    if (!e.clipboardData || !e.clipboardData.items) return;
    for (var i = 0; i < e.clipboardData.items.length; i++) {
      var item = e.clipboardData.items[i];
      if (item.type && item.type.indexOf('image/') === 0) {
        var f = item.getAsFile();
        if (f) {
          processImageFile(f, true);
          break;
        }
      }
    }
  });

  // 2D Spectrum square pointer drag
  var draggingSpectrum = false;
  function updateSpectrumFromEvent(e) {
    var sq = document.getElementById('spectrum-square');
    if (!sq) return;
    var rect = sq.getBoundingClientRect();
    var x = CE.clamp((e.clientX - rect.left) / rect.width, 0, 1);
    var y = CE.clamp((e.clientY - rect.top) / rect.height, 0, 1);
    var curHsv = CE.hexToHsv(state.base);
    var hueIn = document.getElementById('spec-hue');
    var h = hueIn ? Number(hueIn.value) : curHsv.h;
    setBaseColor(CE.hsvToHex(h, Math.round(x * 100), Math.round((1 - y) * 100)));
    syncBasePickerLive();
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.id === 'spectrum-square') {
      draggingSpectrum = true;
      updateSpectrumFromEvent(e);
    }
  });
  document.addEventListener('pointermove', function (e) {
    if (draggingSpectrum) updateSpectrumFromEvent(e);
  });
  document.addEventListener('pointerup', function () {
    if (draggingSpectrum) {
      draggingSpectrum = false;
      pushHistory();
    }
  });

  if (dom.btnToggleCvdAssist) {
    dom.btnToggleCvdAssist.addEventListener('click', openCvdModal);
  }

  dom.btnToggleStudio.addEventListener('click', function () {
    state.studioTheme = state.studioTheme === 'light' ? 'dark' : 'light';
    applyStudioTheme();
  });

  /* ---------- Init ---------- */
  loadStorage();
  readHash();
  applyStudioTheme();
  applyCvdAssist();
  applyUiMode();
  updateLibraryCount();
  dom.savedCount.textContent = String(state.saved.length);
  renderAll();
})(window);
