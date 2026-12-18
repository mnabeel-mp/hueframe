/**
 * ChromaFrame — Live Multi-Context Preview Renderers
 * Supports: UI / Brand, Video Title Card, Motion Lower-Third, Training Slide, Palette Board.
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderUiPreview(t, meta, activeGrad) {
    var altBg = t.secondary2 || t.secondary1;
    var altFg = t.secondary2 ? t.onSecondary2 : t.onSecondary1;
    var altMuted = t.secondary2 ? t.onSecondary2Muted : t.onSecondary1Muted;
    var uiBg = activeGrad ? activeGrad.css : t.base;
    var uiFg = activeGrad ? activeGrad.readability.bestFg : t.textPrimary;

    return (
      '<div class="pv-ui" style="background:' + uiBg + ';background-color:' + t.base + ';color:' + uiFg + ';">' +
        '<div class="pv-ui-nav" style="border-bottom:1px solid ' + t.baseBorder + ';">' +
          '<div class="pv-ui-brand">' +
            '<span class="pv-ui-logo-dot" style="background:' + t.accent + ';"></span>' +
            '<span class="pv-ui-brand-name">Northstar</span>' +
          '</div>' +
          '<div class="pv-ui-links" style="color:' + t.textMuted + ';">' +
            '<span style="color:' + t.textPrimary + ';">Overview</span>' +
            '<span>Modules</span>' +
            '<span>Reports</span>' +
          '</div>' +
          '<span class="pv-ui-nav-btn" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border:1px solid ' + t.sec1Border + ';">Sign in</span>' +
        '</div>' +

        '<div class="pv-ui-hero">' +
          '<span class="pv-ui-pill" style="background:' + t.accentSoft + ';color:' + t.accentTextOnBase + ';">' +
            '<span class="pv-dot-sm" style="background:' + t.accent + ';"></span>' +
            esc(meta.ratioLabel) + ' Balance Preview' +
          '</span>' +
          '<h3 class="pv-ui-title" style="color:' + t.textPrimary + ';">Design systems that stay clear on every screen.</h3>' +
          '<p class="pv-ui-sub" style="color:' + t.textMuted + ';">Your dominant base sets the mood, secondary surfaces organize structure, and your accent directs attention to the key action.</p>' +
          '<div class="pv-ui-actions">' +
            '<span class="pv-btn-primary" style="background:' + t.accent + ';color:' + t.onAccent + ';">Start Free Trial &rarr;</span>' +
            '<span class="pv-btn-ghost" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border:1px solid ' + t.sec1Border + ';">View Demo</span>' +
          '</div>' +
        '</div>' +

        '<div class="pv-ui-grid">' +
          '<div class="pv-ui-card" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border:1px solid ' + t.sec1Border + ';">' +
            '<div class="pv-ui-card-head">' +
              '<span class="pv-ui-tag" style="color:' + t.accentTextOnSec1 + ';">COMPLETION</span>' +
              '<span class="pv-ui-bar-mini"><span style="width:84%;background:' + t.accent + ';"></span></span>' +
            '</div>' +
            '<div class="pv-ui-kpi">94.2%</div>' +
            '<div class="pv-ui-card-desc" style="color:' + t.onSecondary1Muted + ';">Teams completing onboarding on schedule.</div>' +
          '</div>' +
          '<div class="pv-ui-card" style="background:' + altBg + ';color:' + altFg + ';border:1px solid ' + t.sec1Border + ';">' +
            '<div class="pv-ui-card-head">' +
              '<span class="pv-ui-tag" style="color:' + (t.secondary2 ? t.accentTextOnSec2 : t.accentTextOnSec1) + ';">' + (t.secondary2 ? 'SECONDARY 2' : 'ENGAGEMENT') + '</span>' +
              '<span class="pv-ui-badge-dot" style="background:' + t.accent + ';color:' + t.onAccent + ';">+18%</span>' +
            '</div>' +
            '<div class="pv-ui-kpi">3.4m</div>' +
            '<div class="pv-ui-card-desc" style="color:' + altMuted + ';">Average watch time per training module.</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderVideoTitlePreview(t, activeGrad) {
    var grad = activeGrad
      ? activeGrad.css
      : ('radial-gradient(circle at 82% 20%, ' +
        global.ColorEngine.hexToRgbaString(t.secondary1, 0.55) + ' 0%, ' +
        t.base + ' 64%)');
    var vtFg = activeGrad ? activeGrad.readability.bestFg : t.textPrimary;
    var cardBg = t.secondary2 || t.secondary1;
    var cardFg = t.secondary2 ? t.onSecondary2 : t.onSecondary1;
    var cardMuted = t.secondary2 ? t.onSecondary2Muted : t.onSecondary1Muted;

    return (
      '<div class="pv-frame-16x9 pv-video-title" style="background:' + grad + ';background-color:' + t.base + ';color:' + vtFg + ';">' +
        '<div class="pv-corner pv-c-tl" style="border-color:' + t.accent + ';"></div>' +
        '<div class="pv-corner pv-c-tr" style="border-color:' + t.accent + ';"></div>' +
        '<div class="pv-corner pv-c-bl" style="border-color:' + t.accent + ';"></div>' +
        '<div class="pv-corner pv-c-br" style="border-color:' + t.accent + ';"></div>' +

        '<div class="pv-vt-inner">' +
          '<div class="pv-vt-eyebrow" style="background:' + t.accentSoft + ';color:' + t.accentTextOnBase + ';border:1px solid ' + global.ColorEngine.hexToRgbaString(t.accent, 0.35) + ';">' +
            '<span class="pv-dot-sm" style="background:' + t.accent + ';"></span>' +
            'LEADERSHIP SERIES &middot; EPISODE 04' +
          '</div>' +
          '<h3 class="pv-vt-headline" style="color:' + t.textPrimary + ';">Building Clear Visual<br>Standards That Scale</h3>' +
          '<div class="pv-vt-rule" style="background:' + t.accent + ';"></div>' +
          '<p class="pv-vt-sub" style="color:' + t.textMuted + ';">How cohesive color hierarchy reduces viewer fatigue across training and brand video.</p>' +

          '<div class="pv-vt-speaker" style="background:' + cardBg + ';color:' + cardFg + ';border-left:3px solid ' + t.accent + ';">' +
            '<div class="pv-vt-avatar" style="background:' + t.accent + ';color:' + t.onAccent + ';">AR</div>' +
            '<div class="pv-vt-speaker-meta">' +
              '<div class="pv-vt-speaker-name">Alex Rivera</div>' +
              '<div class="pv-vt-speaker-role" style="color:' + cardMuted + ';">Head of Learning Design</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="pv-vt-progress-track" style="background:' + t.baseBorder + ';">' +
          '<div class="pv-vt-progress-fill" style="background:' + t.accent + ';width:38%;"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderLowerThirdPreview(t) {
    var strap2Bg = t.secondary2 || t.secondary1;
    var strap2Fg = t.secondary2 ? t.onSecondary2 : t.onSecondary1;

    return (
      '<div class="pv-frame-16x9 pv-l3">' +
        // Stylized neutral photographic scene backdrop (represents live footage)
        '<div class="pv-l3-footage">' +
          '<div class="pv-l3-silhouette"></div>' +
          '<div class="pv-l3-bokeh pv-b1"></div>' +
          '<div class="pv-l3-bokeh pv-b2"></div>' +
        '</div>' +

        // Top-right chapter bug
        '<div class="pv-l3-top">' +
          '<div class="pv-l3-rec" style="background:' + global.ColorEngine.hexToRgbaString(t.base, 0.88) + ';color:' + t.textPrimary + ';border:1px solid ' + t.baseBorder + ';">' +
            '<span class="pv-dot-sm" style="background:' + t.accent + ';"></span>' +
            'MODULE 02' +
          '</div>' +
          '<div class="pv-l3-topic" style="background:' + strap2Bg + ';color:' + strap2Fg + ';">Key Takeaway</div>' +
        '</div>' +

        // Lower-third speaker strap (above caption safe zone)
        '<div class="pv-l3-strap">' +
          '<div class="pv-l3-bar" style="background:' + t.accent + ';"></div>' +
          '<div class="pv-l3-box">' +
            '<div class="pv-l3-name-row" style="background:' + t.base + ';color:' + t.textPrimary + ';">Jordan Patel</div>' +
            '<div class="pv-l3-role-row" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';">Operations Director &middot; Safety Systems</div>' +
          '</div>' +
        '</div>' +

        // Right-side compact callout card
        '<div class="pv-l3-callout" style="background:' + global.ColorEngine.hexToRgbaString(t.base, 0.92) + ';color:' + t.textPrimary + ';border-top:2px solid ' + t.accent + ';">' +
          '<div class="pv-l3-callout-num" style="color:' + t.accentTextOnBase + ';">03 STEPS</div>' +
          '<div class="pv-l3-callout-txt">Verify &middot; Report &middot; Follow up</div>' +
        '</div>' +

        // Bottom-center burned-in caption (normal weight, high contrast)
        '<div class="pv-l3-caption" style="background:rgba(8,10,16,0.84);color:#F8FAFC;">' +
          'Use your accent sparingly so viewers immediately spot the action.' +
        '</div>' +
      '</div>'
    );
  }

  function renderTrainingSlidePreview(t, state) {
    var CE = global.ColorEngine;
    var slideStyle = (state && state.slideStyle) || 'lesson';
    var sec2Bg = t.secondary2 || t.secondary1;
    var sec2Fg = t.secondary2 ? t.onSecondary2 : t.onSecondary1;
    var sec2Muted = t.secondary2 ? t.onSecondary2Muted : t.onSecondary1Muted;
    var isStarkWhite = t.base === '#FFFFFF';

    var bar = (
      '<div class="pv-bd-switch">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="pv-bd-title">Educational Slide</span>' +
          (isStarkWhite
            ? '<button type="button" class="btn-secondary btn-xs" id="btn-soften-base-glare" title="Pure white + black can cause halation glare for dyslexic readers">Tip: Soften white &rarr; #FAF7F0</button>'
            : '') +
        '</div>' +
        '<div class="segmented" role="group" aria-label="Educational slide layout">' +
          '<button type="button" class="seg-btn' + (slideStyle === 'lesson' ? ' is-active' : '') + '" data-slide-style="lesson">Lesson</button>' +
          '<button type="button" class="seg-btn' + (slideStyle === 'quiz' ? ' is-active' : '') + '" data-slide-style="quiz">Quiz</button>' +
          '<button type="button" class="seg-btn' + (slideStyle === 'flashcard' ? ' is-active' : '') + '" data-slide-style="flashcard">Flashcard</button>' +
        '</div>' +
      '</div>'
    );

    if (slideStyle === 'quiz') {
      return (
        bar +
        '<div class="pv-frame-16x9 pv-slide" style="background:' + t.base + ';color:' + t.textPrimary + ';">' +
          '<div class="pv-sl-header" style="border-bottom:1px solid ' + t.baseBorder + ';">' +
            '<div class="pv-sl-header-left">' +
              '<span class="pv-sl-badge" style="background:' + t.accent + ';color:' + t.onAccent + ';">QUIZ</span>' +
              '<span class="pv-sl-series" style="color:' + t.textMuted + ';">KNOWLEDGE CHECK &middot; Q2 OF 5</span>' +
            '</div>' +
            '<span class="pv-sl-counter" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';">+10 pts</span>' +
          '</div>' +
          '<div class="pv-qz-body">' +
            '<h3 class="pv-sl-title" style="color:' + t.textPrimary + ';margin-bottom:4px;">Why use warm off-white instead of pure #FFFFFF in lessons?</h3>' +
            '<p class="pv-sl-lead" style="color:' + t.textMuted + ';">Choose the answer that best describes learner readability.</p>' +
            '<div class="pv-qz-opts">' +
              '<div class="pv-qz-opt" style="background:' + t.baseElevated + ';color:' + t.textPrimary + ';border:1px solid ' + t.baseBorder + ';">' +
                '<span class="pv-qz-key" style="background:' + t.baseBorder + ';color:' + t.textPrimary + ';">A</span>' +
                '<span>It makes projectors consume significantly less power.</span>' +
              '</div>' +
              '<div class="pv-qz-opt is-correct" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border:2px solid ' + t.accent + ';">' +
                '<span class="pv-qz-key" style="background:' + t.accent + ';color:' + t.onAccent + ';">B</span>' +
                '<span>It reduces screen glare and visual stress during long reading.</span>' +
                '<span class="pv-qz-tag" style="background:' + t.accent + ';color:' + t.onAccent + ';">&#10003; Correct</span>' +
              '</div>' +
              '<div class="pv-qz-opt" style="background:' + t.baseElevated + ';color:' + t.textPrimary + ';border:1px solid ' + t.baseBorder + ';">' +
                '<span class="pv-qz-key" style="background:' + t.baseBorder + ';color:' + t.textPrimary + ';">C</span>' +
                '<span>It allows you to use light gray text at smaller sizes.</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pv-sl-caption-zone">' +
            '<span class="pv-sl-caption" style="background:rgba(8,10,16,0.82);color:#F8FAFC;">Correct! Soft tinted paper lowers halation while keeping 14:1+ contrast.</span>' +
          '</div>' +
        '</div>'
      );
    }

    if (slideStyle === 'flashcard') {
      return (
        bar +
        '<div class="pv-frame-16x9 pv-slide" style="background:' + t.base + ';color:' + t.textPrimary + ';">' +
          '<div class="pv-sl-header" style="border-bottom:1px solid ' + t.baseBorder + ';">' +
            '<div class="pv-sl-header-left">' +
              '<span class="pv-sl-badge" style="background:' + t.accent + ';color:' + t.onAccent + ';">CARDS</span>' +
              '<span class="pv-sl-series" style="color:' + t.textMuted + ';">UNIT 02 &middot; STUDY DECK</span>' +
            '</div>' +
            '<span class="pv-sl-counter" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';">Card 08 / 20</span>' +
          '</div>' +
          '<div class="pv-fc-grid">' +
            '<div class="pv-fc-card" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border-top:4px solid ' + t.accent + ';">' +
              '<span class="pv-fc-kicker" style="color:' + t.onSecondary1Muted + ';">FRONT &middot; KEY TERM</span>' +
              '<div class="pv-fc-term">Cognitive Load</div>' +
              '<span class="pv-fc-pill" style="background:' + t.accent + ';color:' + t.onAccent + ';">Core Concept</span>' +
            '</div>' +
            '<div class="pv-fc-card" style="background:' + sec2Bg + ';color:' + sec2Fg + ';border:1px solid ' + t.sec1Border + ';">' +
              '<span class="pv-fc-kicker" style="color:' + sec2Muted + ';">BACK &middot; DEFINITION</span>' +
              '<div class="pv-fc-def">The amount of mental effort used in working memory. Capping slides at 3&ndash;4 consistent colors reduces distraction and aids recall.</div>' +
              '<div class="pv-fc-tip" style="color:' + sec2Muted + ';border-top:1px solid ' + t.sec1Border + ';">Tip: One color = one meaning across every card.</div>' +
            '</div>' +
          '</div>' +
          '<div class="pv-sl-caption-zone">' +
            '<span class="pv-sl-caption" style="background:rgba(8,10,16,0.82);color:#F8FAFC;">Use your Secondary card for structure and Accent strictly for key terms.</span>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      bar +
      '<div class="pv-frame-16x9 pv-slide" style="background:' + t.base + ';color:' + t.textPrimary + ';">' +
        '<div class="pv-sl-header" style="border-bottom:1px solid ' + t.baseBorder + ';">' +
          '<div class="pv-sl-header-left">' +
            '<span class="pv-sl-badge" style="background:' + t.accent + ';color:' + t.onAccent + ';">3.2</span>' +
            '<span class="pv-sl-series" style="color:' + t.textMuted + ';">WORKPLACE INDUCTION</span>' +
          '</div>' +
          '<span class="pv-sl-counter" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';">Slide 04 / 12</span>' +
        '</div>' +

        '<div class="pv-sl-body">' +
          '<div class="pv-sl-main">' +
            '<h3 class="pv-sl-title" style="color:' + t.textPrimary + ';">Three-Step Hazard Check</h3>' +
            '<p class="pv-sl-lead" style="color:' + t.textMuted + ';">Complete this quick sequence before starting any shift on site.</p>' +

            '<div class="pv-sl-steps">' +
              '<div class="pv-sl-step" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border-left:3px solid ' + t.accent + ';">' +
                '<span class="pv-sl-num" style="background:' + t.accent + ';color:' + t.onAccent + ';">1</span>' +
                '<div>' +
                  '<div class="pv-sl-step-t">Pause &amp; Scan</div>' +
                  '<div class="pv-sl-step-d" style="color:' + t.onSecondary1Muted + ';">Check pathways, lighting, and moving equipment.</div>' +
                '</div>' +
              '</div>' +
              '<div class="pv-sl-step" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border-left:3px solid ' + t.accent + ';">' +
                '<span class="pv-sl-num" style="background:' + t.accent + ';color:' + t.onAccent + ';">2</span>' +
                '<div>' +
                  '<div class="pv-sl-step-t">Control the Risk</div>' +
                  '<div class="pv-sl-step-d" style="color:' + t.onSecondary1Muted + ';">Isolate hazards or wear the required PPE.</div>' +
                '</div>' +
              '</div>' +
              '<div class="pv-sl-step" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border-left:3px solid ' + t.accent + ';">' +
                '<span class="pv-sl-num" style="background:' + t.accent + ';color:' + t.onAccent + ';">3</span>' +
                '<div>' +
                  '<div class="pv-sl-step-t">Log &amp; Share</div>' +
                  '<div class="pv-sl-step-d" style="color:' + t.onSecondary1Muted + ';">Notify your supervisor so the team stays updated.</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="pv-sl-aside" style="background:' + sec2Bg + ';color:' + sec2Fg + ';border:1px solid ' + t.sec1Border + ';">' +
            '<div class="pv-sl-aside-tag" style="color:' + (t.secondary2 ? t.accentTextOnSec2 : t.accentTextOnSec1) + ';">KEY RULE</div>' +
            '<div class="pv-sl-aside-kpi" style="color:' + sec2Fg + ';">100%</div>' +
            '<div class="pv-sl-aside-txt" style="color:' + sec2Muted + ';">Near misses are logged without blame within 24 hours.</div>' +
            '<div class="pv-sl-aside-pill" style="background:' + t.accent + ';color:' + t.onAccent + ';">Remember This</div>' +
          '</div>' +
        '</div>' +

        // Dedicated caption safe zone preview
        '<div class="pv-sl-caption-zone">' +
          '<span class="pv-sl-caption" style="background:rgba(8,10,16,0.82);color:#F8FAFC;">Take thirty seconds to scan your workspace before beginning.</span>' +
        '</div>' +
      '</div>'
    );
  }

  function renderThumbnailPreview(t, activeGrad) {
    var CE = global.ColorEngine;
    var hasDarkBase = activeGrad ? activeGrad.readability.isDark : (CE.contrastRatio(t.base, '#FFFFFF') >= CE.contrastRatio(t.base, '#000000'));
    var bg = activeGrad
      ? activeGrad.css
      : ('radial-gradient(circle at 76% 42%, ' + CE.hexToRgbaString(t.secondary1, hasDarkBase ? 0.52 : 0.25) + ' 0%, ' + t.base + ' 62%)');
    var bigAccent = CE.contrastRatio(t.accent, t.base) >= 3.0 ? t.accent : t.accentTextOnBase;
    var pillBg = t.accent;
    var pillFg = t.onAccent;

    return (
      '<div class="pv-frame-16x9 pv-thumb" style="background:' + bg + ';background-color:' + t.base + ';color:' + t.textPrimary + ';">' +
        '<div class="pv-thumb-grid-bg" style="opacity:' + (hasDarkBase ? '0.1' : '0.07') + ';"></div>' +
        '<div class="pv-thumb-left">' +
          '<span class="pv-thumb-kicker" style="background:' + pillBg + ';color:' + pillFg + ';">NEW GUIDE &middot; 2026</span>' +
          '<div class="pv-thumb-words">' +
            '<span class="pv-thumb-w1" style="color:' + t.textPrimary + ';">COLOR</span>' +
            '<span class="pv-thumb-w2" style="color:' + bigAccent + ';">SYSTEMS</span>' +
            '<span class="pv-thumb-w3" style="color:' + t.textPrimary + ';">THAT POP</span>' +
          '</div>' +
          '<div class="pv-thumb-bar" style="background:' + bigAccent + ';"></div>' +
        '</div>' +
        '<div class="pv-thumb-right">' +
          '<div class="pv-thumb-card" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border:2px solid ' + bigAccent + ';">' +
            '<div class="pv-thumb-card-top" style="color:' + t.onSecondary1Muted + ';">DUOTONE PAIR</div>' +
            '<div class="pv-thumb-card-big" style="color:' + (CE.contrastRatio(t.accent, t.secondary1) >= 3.0 ? t.accent : t.onSecondary1) + ';">60/30/10</div>' +
            '<div class="pv-thumb-card-swatches">' +
              '<span style="background:' + t.base + ';"></span>' +
              '<span style="background:' + t.secondary1 + ';"></span>' +
              '<span style="background:' + t.accent + ';"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<span class="pv-thumb-dur">12:48</span>' +
      '</div>'
    );
  }

  function renderBoardPreview(t, state) {
    var CE = global.ColorEngine;
    var hasSec2 = Boolean(t.secondary2);
    var style = (state && state.boardStyle) || 'pills';
    var baseName = CE.getColorName(t.base);
    var sh = (state && state.ratioShares && state.ratioShares.length === (hasSec2 ? 4 : 3))
      ? state.ratioShares
      : (hasSec2 ? [60, 20, 10, 10] : [60, 30, 10]);

    var blocks = [
      { role: 'BASE · ' + sh[0] + '%', shortRole: 'BASE', pct: sh[0], hex: t.base, fg: t.textPrimary, muted: t.textMuted, refHex: t.textPrimary, refName: CE.getColorName(t.textPrimary) },
      { role: (hasSec2 ? 'DEPTH · ' : 'SECONDARY · ') + sh[1] + '%', shortRole: hasSec2 ? 'DEPTH' : 'SECONDARY', pct: sh[1], hex: t.secondary1, fg: t.onSecondary1, muted: t.onSecondary1Muted, refHex: t.base, refName: baseName }
    ];
    if (hasSec2) {
      blocks.push({ role: 'SUPPORT · ' + sh[2] + '%', shortRole: 'SUPPORT', pct: sh[2], hex: t.secondary2, fg: t.onSecondary2, muted: t.onSecondary2Muted, refHex: t.base, refName: baseName });
    }
    blocks.push({ role: 'THE ACCENT · ' + sh[sh.length - 1] + '%', shortRole: 'ACCENT', pct: sh[sh.length - 1], hex: t.accent, fg: t.onAccent, muted: CE.hexToRgbaString(t.onAccent, 0.78), refHex: t.onAccent, refName: CE.getColorName(t.onAccent) });

    var switcher = (
      '<div class="pv-bd-switch">' +
        '<span class="pv-bd-title">' + esc((state && state.paletteName) || 'Untitled Palette') + '</span>' +
        '<div class="segmented">' +
          '<button type="button" class="seg-btn' + (style === 'pills' ? ' is-active' : '') + '" data-board-style="pills">Stacked Pills</button>' +
          '<button type="button" class="seg-btn' + (style === 'spec' ? ' is-active' : '') + '" data-board-style="spec">WCAG Spec</button>' +
          '<button type="button" class="seg-btn' + (style === 'ratio' ? ' is-active' : '') + '" data-board-style="ratio">60/30/10</button>' +
        '</div>' +
      '</div>'
    );

    if (style === 'pills') {
      // Inspired by Pinterest "the palette." stacked rounded pills + gradient bar
      var pillItems = blocks.concat([
        { role: 'TEXT + LIGHT', shortRole: 'TEXT', hex: t.textPrimary, fg: CE.bestTextColor(t.textPrimary, '#0B1020', '#FFFFFF'), muted: CE.hexToRgbaString(CE.bestTextColor(t.textPrimary, '#0B1020', '#FFFFFF'), 0.72) }
      ]);
      var gradStops = hasSec2
        ? t.base + ' 0%, ' + t.secondary1 + ' 38%, ' + t.secondary2 + ' 66%, ' + t.accent + ' 100%'
        : t.base + ' 0%, ' + t.secondary1 + ' 52%, ' + t.accent + ' 100%';
      var pillsHtml = pillItems.map(function (b) {
        return (
          '<button type="button" class="pv-pill-bar" data-copy-hex="' + b.hex + '" style="background:' + b.hex + ';color:' + b.fg + ';" title="Click to copy ' + b.hex + '">' +
            '<span class="pv-pill-name">' + esc(CE.getColorName(b.hex)) + '</span>' +
            '<span class="pv-pill-right">' +
              '<span class="pv-pill-hex">' + b.hex + '</span>' +
              '<span class="pv-pill-role" style="color:' + b.muted + ';">' + esc(b.role) + '</span>' +
            '</span>' +
          '</button>'
        );
      }).join('');

      return (
        '<div class="pv-board pv-board-pills">' +
          switcher +
          '<div class="pv-pills-stack">' + pillsHtml + '</div>' +
          '<div class="pv-grad-bar" style="background:linear-gradient(90deg, ' + gradStops + ');color:' + CE.bestTextColor(t.secondary1) + ';">GRADIENT</div>' +
        '</div>'
      );
    }

    if (style === 'spec') {
      // Inspired by Pinterest "Accessible Palettes: EDUCATION" 2-column WCAG 2.2 cards
      var specItems = [
        { name: CE.getColorName(t.base), hex: t.base, fg: t.textPrimary, vsHex: t.textPrimary, vsLabel: 'Heading', role: 'BASE' },
        { name: CE.getColorName(t.textPrimary), hex: t.textPrimary, fg: t.base, vsHex: t.base, vsLabel: 'Base', role: 'TEXT' },
        { name: CE.getColorName(t.secondary1), hex: t.secondary1, fg: t.onSecondary1, vsHex: t.onSecondary1, vsLabel: 'Sec Text', role: hasSec2 ? 'SEC 1' : 'SECONDARY' },
        { name: CE.getColorName(t.accent), hex: t.accent, fg: t.onAccent, vsHex: t.onAccent, vsLabel: 'Btn Text', role: 'ACCENT' },
        { name: CE.getColorName(t.textMuted), hex: t.textMuted, fg: t.base, vsHex: t.base, vsLabel: 'Base', role: 'BODY' },
        { name: hasSec2 ? CE.getColorName(t.secondary2) : CE.getColorName(t.accentTextOnBase), hex: hasSec2 ? t.secondary2 : t.accentTextOnBase, fg: hasSec2 ? t.onSecondary2 : t.base, vsHex: hasSec2 ? t.onSecondary2 : t.base, vsLabel: hasSec2 ? 'Sec 2 Text' : 'Base', role: hasSec2 ? 'SEC 2' : 'LINK' }
      ];
      var cardsHtml = specItems.map(function (c) {
        var r = CE.contrastRatio(c.hex, c.vsHex);
        var g = CE.wcagGrade(r);
        return (
          '<button type="button" class="pv-spec-card" data-copy-hex="' + c.hex + '" style="background:' + c.hex + ';color:' + c.fg + ';" title="Click to copy ' + c.hex + '">' +
            '<div class="pv-spec-top">' +
              '<span class="pv-spec-badge" style="border-color:' + CE.hexToRgbaString(c.fg, 0.45) + ';color:' + c.fg + ';">' + g.label + '</span>' +
              '<span class="pv-spec-role" style="opacity:0.72;">' + c.role + '</span>' +
            '</div>' +
            '<div class="pv-spec-name">' + esc(c.name) + '</div>' +
            '<div class="pv-spec-hex" style="opacity:0.86;">' + c.hex + '</div>' +
            '<div class="pv-spec-ratio" style="opacity:0.84;">' +
              '<span class="pv-spec-dot" style="background:' + c.vsHex + ';"></span>' +
              r.toFixed(1) + ':1 with ' + c.vsLabel +
            '</div>' +
          '</button>'
        );
      }).join('');

      return (
        '<div class="pv-board pv-board-spec">' +
          switcher +
          '<div class="pv-spec-grid">' + cardsHtml + '</div>' +
        '</div>'
      );
    }

    var colsHtml = blocks.map(function (b) {
      return (
        '<button type="button" class="pv-bd-col" data-copy-hex="' + b.hex + '" style="flex:' + b.pct + ';background:' + b.hex + ';color:' + b.fg + ';" title="Click to copy ' + b.hex + '">' +
          '<div class="pv-bd-pct">' + b.pct + '%</div>' +
          '<div class="pv-bd-meta">' +
            '<div class="pv-bd-role" style="color:' + b.muted + ';">' + esc(b.shortRole) + '</div>' +
            '<div class="pv-bd-hex">' + b.hex + '</div>' +
            '<div class="pv-bd-name" style="color:' + b.muted + ';">' + esc(CE.getColorName(b.hex)) + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="pv-board">' +
        switcher +
        '<div class="pv-bd-strips">' + colsHtml + '</div>' +
      '</div>'
    );
  }

  function renderReadabilityPreview(t) {
    var CE = global.ColorEngine;
    var hasSec2 = Boolean(t.secondary2);

    function badge(fg, bg, minReq) {
      var r = CE.contrastRatio(fg, bg);
      var g = CE.wcagGrade(r);
      var cls = r >= (minReq || 4.5) ? (r >= 7 ? 'pass-aaa' : 'pass-aa') : (r >= 3 ? 'pass-large' : 'fail');
      return '<span class="pv-rd-badge ' + cls + '">' + r.toFixed(1) + ':1 ' + g.label + '</span>';
    }

    function surfaceBlock(title, bg, primary, muted, accentTxt, borderCol) {
      var bdr = borderCol || 'rgba(15,23,42,0.12)';
      return (
        '<div class="pv-rd-surface" style="background:' + bg + ';border-bottom:1px solid ' + bdr + ';">' +
          '<div class="pv-rd-head">' +
            '<span class="pv-rd-surface-tag" style="color:' + muted + ';">' + esc(title) + ' &middot; ' + bg + '</span>' +
            '<div class="pv-rd-swatches">' +
              '<button type="button" class="pv-rd-chip" data-copy-hex="' + primary + '" style="background:' + primary + ';color:' + CE.bestTextColor(primary) + ';" title="Copy heading text ' + primary + '">H ' + primary + '</button>' +
              '<button type="button" class="pv-rd-chip" data-copy-hex="' + muted + '" style="background:' + muted + ';color:' + CE.bestTextColor(muted) + ';" title="Copy body/muted text ' + muted + '">B ' + muted + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="pv-rd-row">' +
            '<div class="pv-rd-h" style="color:' + primary + ';">Heading &amp; Primary Title (Bold)</div>' +
            badge(primary, bg, 4.5) +
          '</div>' +
          '<div class="pv-rd-row">' +
            '<div class="pv-rd-body" style="color:' + muted + ';">Body copy, slide bullets, and descriptions stay comfortable and easy to scan in regular weight (400).</div>' +
            badge(muted, bg, 4.5) +
          '</div>' +
          '<div class="pv-rd-row">' +
            '<div class="pv-rd-link" style="color:' + accentTxt + ';">Inline accent link / tag &rarr; (' + accentTxt + ')</div>' +
            badge(accentTxt, bg, 4.5) +
          '</div>' +
        '</div>'
      );
    }

    var rawAccRatio = CE.contrastRatio(t.accent, t.base);
    var accNote = rawAccRatio < 4.5
      ? 'Raw accent ' + t.accent + ' is ' + rawAccRatio.toFixed(1) + ':1 on Base &mdash; use ' + t.accentTextOnBase + ' for small text.'
      : 'Raw accent ' + t.accent + ' passes WCAG AA (' + rawAccRatio.toFixed(1) + ':1) directly on Base.';

    var secGrid = (
      '<div class="pv-rd-subgrid' + (hasSec2 ? ' is-two' : '') + '">' +
        surfaceBlock(hasSec2 ? 'ON SECONDARY 1' : 'ON SECONDARY', t.secondary1, t.onSecondary1, t.onSecondary1Muted, t.accentTextOnSec1, t.sec1Border) +
        (hasSec2 ? surfaceBlock('ON SECONDARY 2', t.secondary2, t.onSecondary2, t.onSecondary2Muted, t.accentTextOnSec2, t.sec1Border) : '') +
      '</div>'
    );

    return (
      '<div class="pv-readability">' +
        surfaceBlock('ON DOMINANT / BASE', t.base, t.textPrimary, t.textMuted, t.accentTextOnBase, t.baseBorder) +
        secGrid +
        '<div class="pv-rd-footer" style="background:' + t.baseElevated + ';color:' + t.textPrimary + ';">' +
          '<div class="pv-rd-accent-demo">' +
            '<span class="pv-rd-btn-sample" style="background:' + t.accent + ';color:' + t.onAccent + ';">Button on Accent (' + t.onAccent + ')</span>' +
            badge(t.onAccent, t.accent, 4.5) +
          '</div>' +
          '<div class="pv-rd-note" style="color:' + t.textMuted + ';">' + accNote + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderBrandKitPreview(t, state) {
    var CE = global.ColorEngine;
    var b = (state && state.activeBrand) || {
      wordmark: (state && state.paletteName) ? state.paletteName.toUpperCase().slice(0, 18) : 'NORTHSTAR',
      monogram: 'NS',
      tagline: 'A cohesive visual identity built with balanced 60-30-10 color hierarchy.',
      ctaLabel: 'Explore Brand',
      cardMeta: 'BRAND IDENTITY SHEET',
      industry: 'Custom Brand',
      subNiche: 'General Identity',
      fontStyle: 'serif',
      fontPairing: 'Playfair Display + Inter',
      bestFor: ['Website', 'Packaging', 'Social']
    };

    var fontCls = 'pv-bk-font-' + (b.fontStyle || 'sans');
    var hasSec2 = Boolean(t.secondary2);

    // Pick darker & lighter hero side for split crest banner (like Pinterest luxury/brand cards)
    var baseLum = CE.relativeLuminance(t.base);
    var secLum = CE.relativeLuminance(t.secondary1);
    var crestBg = baseLum <= secLum ? t.base : t.secondary1;
    var crestFg = CE.bestTextColor(crestBg, '#0B1020', '#FFFFFF');
    var crestAcc = CE.contrastRatio(t.accent, crestBg) >= 3.0 ? t.accent : CE.ensureContrast(t.accent, crestBg, 4.5, CE.relativeLuminance(crestBg) < 0.2 ? 'lighter' : 'darker');

    var panelBg = baseLum <= secLum ? (hasSec2 && CE.relativeLuminance(t.secondary2) > 0.5 ? t.secondary2 : t.base) : t.base;
    var panelFg = CE.bestTextColor(panelBg, '#0B1020', '#FFFFFF');
    var panelMuted = CE.pickAccessibleText(panelBg, CE.hexToHsl(panelBg).h, 14, CE.relativeLuminance(panelBg) < 0.2 ? 0.60 : 0.14, 4.5);

    var swatchList = [
      { label: 'Base', hex: t.base },
      { label: hasSec2 ? 'Sec 1' : 'Secondary', hex: t.secondary1 }
    ];
    if (hasSec2) swatchList.push({ label: 'Sec 2', hex: t.secondary2 });
    swatchList.push(
      { label: 'Accent', hex: t.accent },
      { label: 'Text', hex: t.textPrimary }
    );

    var circlesHtml = swatchList.map(function (s) {
      return (
        '<button type="button" class="pv-bk-swatch" data-copy-hex="' + s.hex + '" title="Copy ' + s.hex + '">' +
          '<span class="pv-bk-circle" style="background:' + s.hex + ';"></span>' +
          '<span class="pv-bk-s-label" style="color:' + t.textPrimary + ';">' + esc(s.label) + '</span>' +
          '<span class="pv-bk-s-hex" style="color:' + t.textMuted + ';">' + s.hex + '</span>' +
        '</button>'
      );
    }).join('');

    var bizBg = hasSec2 ? t.secondary2 : t.secondary1;
    var bizFg = hasSec2 ? t.onSecondary2 : t.onSecondary1;
    var bizMuted = hasSec2 ? t.onSecondary2Muted : t.onSecondary1Muted;

    return (
      '<div class="pv-brandkit ' + fontCls + '" style="background:' + t.base + ';color:' + t.textPrimary + ';">' +
        '<div class="pv-bk-hero">' +
          '<div class="pv-bk-crest" style="background:' + crestBg + ';color:' + crestFg + ';">' +
            '<div class="pv-bk-monogram" style="border-color:' + crestAcc + ';color:' + crestAcc + ';">' + esc(b.monogram || 'B') + '</div>' +
            '<div class="pv-bk-wordmark">' + esc(b.wordmark) + '</div>' +
            '<div class="pv-bk-rule" style="background:' + crestAcc + ';"></div>' +
            '<div class="pv-bk-meta" style="color:' + crestFg + ';opacity:0.78;">' + esc(b.cardMeta) + '</div>' +
          '</div>' +
          '<div class="pv-bk-intro" style="background:' + panelBg + ';color:' + panelFg + ';border-bottom:1px solid ' + t.baseBorder + ';">' +
            '<span class="pv-bk-ind" style="color:' + (CE.contrastRatio(t.accent, panelBg) >= 4.5 ? t.accent : CE.ensureContrast(t.accent, panelBg, 4.5)) + ';">' + esc(b.industry + ' · ' + b.subNiche) + '</span>' +
            '<h3 class="pv-bk-headline">' + esc(b.tagline) + '</h3>' +
            '<span class="pv-bk-cta" style="background:' + t.accent + ';color:' + t.onAccent + ';">' + esc(b.ctaLabel) + ' &rarr;</span>' +
          '</div>' +
        '</div>' +

        '<div class="pv-bk-palette-row" style="border-bottom:1px solid ' + t.baseBorder + ';">' +
          circlesHtml +
        '</div>' +

        '<div class="pv-bk-mockups">' +
          '<div class="pv-bk-bizcard" style="background:' + t.secondary1 + ';color:' + t.onSecondary1 + ';border-left:4px solid ' + t.accent + ';">' +
            '<div class="pv-bk-biz-top">' +
              '<span class="pv-bk-biz-logo">' + esc(b.wordmark) + '</span>' +
              '<span class="pv-bk-biz-dot" style="background:' + t.accent + ';"></span>' +
            '</div>' +
            '<div class="pv-bk-biz-name">Alex Morgan</div>' +
            '<div class="pv-bk-biz-role" style="color:' + t.onSecondary1Muted + ';">Creative Director &middot; hello@brand.co</div>' +
          '</div>' +
          '<div class="pv-bk-labelcard" style="background:' + bizBg + ';color:' + bizFg + ';border:1px solid ' + t.sec1Border + ';">' +
            '<div class="pv-bk-label-tag" style="background:' + t.accent + ';color:' + t.onAccent + ';">TYPOGRAPHY</div>' +
            '<div class="pv-bk-label-font">' + esc(b.fontPairing) + '</div>' +
            '<div class="pv-bk-label-tags" style="color:' + bizMuted + ';">Best for: ' + esc((b.bestFor || []).join(' · ')) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderGradientsPreview(t, state, activeGrad) {
    var CE = global.ColorEngine;
    var gState = (state && state.gradient) || { presetId: 'aurora-mesh', type: 'mesh', angle: 135, mix: 'full', reverse: false, soften: false, filter: 'all', overlay: 'text', applyToPreviews: false };
    var allGrads = CE.getGradientOptions(t);
    var cur = activeGrad || allGrads[0];
    var rd = cur.readability;
    var fg = rd.bestFg;
    var mutedFg = CE.hexToRgbaString(fg, 0.82);
    var chipBg = CE.hexToRgbaString(fg === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.34);

    var overlayHtml = '';
    if (gState.overlay === 'text') {
      overlayHtml = (
        '<div class="pv-gr-overlay-text" style="color:' + fg + ';">' +
          '<div class="pv-gr-ov-title">Headlines That Breathe</div>' +
          '<div class="pv-gr-ov-sub" style="color:' + mutedFg + ';">Checked across every stop &mdash; safest text here is ' + fg + ' (' + rd.minRatio.toFixed(1) + ':1 min).</div>' +
        '</div>'
      );
    } else if (gState.overlay === 'button') {
      overlayHtml = (
        '<div class="pv-gr-overlay-btn">' +
          '<span class="pv-gr-sample-cta" style="background:' + cur.css + ';color:' + fg + ';border:1px solid ' + CE.hexToRgbaString(fg, 0.38) + ';">Get Started Free &rarr;</span>' +
        '</div>'
      );
    }

    var filters = [
      { id: 'all', label: 'All (' + allGrads.length + ')' },
      { id: 'linear', label: 'Linear' },
      { id: 'radial', label: 'Radial' },
      { id: 'mesh', label: 'Mesh' },
      { id: 'conic', label: 'Conic' }
    ];
    var filtered = allGrads.filter(function (g) {
      return gState.filter === 'all' || g.type === gState.filter;
    });

    var cardsHtml = filtered.map(function (g) {
      var selected = gState.presetId === g.id;
      var gFg = g.readability.bestFg;
      var gTagBg = CE.hexToRgbaString(gFg === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.3);
      return (
        '<div class="pv-gr-card' + (selected ? ' is-selected' : '') + '">' +
          '<button type="button" class="pv-gr-swatch" data-pick-gradient="' + g.id + '" style="background:' + g.css + ';color:' + gFg + ';" title="' + esc(g.useCase) + '">' +
            '<span class="pv-gr-type" style="background:' + gTagBg + ';color:' + gFg + ';">' + g.type + '</span>' +
            '<span class="pv-gr-min" style="background:' + gTagBg + ';color:' + gFg + ';">' + g.readability.minRatio.toFixed(1) + ':1</span>' +
          '</button>' +
          '<div class="pv-gr-meta">' +
            '<div class="pv-gr-meta-txt">' +
              '<div class="pv-gr-name">' + esc(g.name) + '</div>' +
              '<div class="pv-gr-use">' + esc(g.useCase) + '</div>' +
            '</div>' +
            '<button type="button" class="compound-btn" data-copy-grad-css="' + esc('background: ' + g.css + ';') + '" title="Copy CSS" aria-label="Copy ' + esc(g.name) + ' CSS">' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    var isAngleVisible = gState.type === 'linear' || gState.type === 'conic';

    return (
      '<div class="pv-gradients">' +
        '<div class="pv-gr-hero" id="grad-hero-stage" style="background:' + cur.css + ';background-color:' + t.base + ';">' +
          '<div class="pv-gr-hero-top">' +
            '<div class="pv-gr-hero-badges">' +
              '<span class="pv-gr-pill" style="background:' + chipBg + ';color:' + fg + ';">' + esc(cur.name) + ' &middot; ' + cur.type + '</span>' +
              '<span class="pv-gr-pill" style="background:' + chipBg + ';color:' + fg + ';">Min ' + rd.minRatio.toFixed(1) + ':1 ' + rd.grade.label + '</span>' +
            '</div>' +
            '<div class="pv-gr-hero-actions">' +
              '<button type="button" class="pv-gr-act' + (gState.applyToPreviews ? ' is-on' : '') + '" id="btn-toggle-apply-grad" aria-pressed="' + gState.applyToPreviews + '" title="Use this gradient as the backdrop on UI, Title &amp; Thumbnail previews">' +
                (gState.applyToPreviews ? '&#10003; Applied' : 'Apply to Previews') +
              '</button>' +
              '<button type="button" class="pv-gr-act" id="btn-copy-active-grad">Copy CSS</button>' +
              '<button type="button" class="pv-gr-act" id="btn-download-grad-png">1080p PNG</button>' +
            '</div>' +
          '</div>' +
          overlayHtml +
          '<div class="pv-gr-hero-bot">' +
            '<div class="pv-gr-ov-switch">' +
              '<button type="button" class="pv-gr-ov-btn' + (gState.overlay === 'text' ? ' is-active' : '') + '" data-grad-overlay="text">Text</button>' +
              '<button type="button" class="pv-gr-ov-btn' + (gState.overlay === 'button' ? ' is-active' : '') + '" data-grad-overlay="button">Button</button>' +
              '<button type="button" class="pv-gr-ov-btn' + (gState.overlay === 'none' ? ' is-active' : '') + '" data-grad-overlay="none">Clean</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="pv-gr-controls">' +
          '<div class="segmented" role="group" aria-label="Gradient type">' +
            ['linear', 'radial', 'mesh', 'conic'].map(function (tp) {
              return '<button type="button" class="seg-btn' + (gState.type === tp ? ' is-active' : '') + '" data-grad-type="' + tp + '">' + tp.charAt(0).toUpperCase() + tp.slice(1) + '</button>';
            }).join('') +
          '</div>' +
          '<select id="grad-mix-select" class="select-compact" aria-label="Gradient color stops">' +
            '<option value="full"' + (gState.mix === 'full' ? ' selected' : '') + '>' + (t.secondary2 ? 'All 4 Colors' : 'Base &rarr; Sec &rarr; Accent') + '</option>' +
            '<option value="base-sec"' + (gState.mix === 'base-sec' ? ' selected' : '') + '>Base &rarr; Secondary</option>' +
            '<option value="base-acc"' + (gState.mix === 'base-acc' ? ' selected' : '') + '>Base &rarr; Accent</option>' +
            '<option value="sec-acc"' + (gState.mix === 'sec-acc' ? ' selected' : '') + '>Secondary &rarr; Accent</option>' +
          '</select>' +
          (isAngleVisible
            ? '<label class="pv-gr-angle"><span>Angle</span><input type="range" id="grad-angle-input" min="0" max="360" value="' + gState.angle + '"><strong id="val-grad-angle">' + gState.angle + '&deg;</strong></label>'
            : '') +
          '<button type="button" class="btn-secondary btn-xs' + (gState.reverse ? ' is-active-toggle' : '') + '" id="btn-grad-reverse" aria-pressed="' + gState.reverse + '" title="Reverse gradient direction">&#8644; Reverse</button>' +
          '<button type="button" class="btn-secondary btn-xs' + (gState.soften ? ' is-active-toggle' : '') + '" id="btn-grad-soften" aria-pressed="' + gState.soften + '" title="Soften contrast for better text readability">Soften</button>' +
        '</div>' +

        '<div class="pv-gr-css-bar">' +
          '<code id="grad-css-readout">background: ' + esc(cur.css) + ';</code>' +
        '</div>' +

        '<div class="pv-gr-gallery-head">' +
          '<span class="section-label" style="margin:0;">Auto-Generated From Your Palette</span>' +
          '<div class="filter-pills" style="margin:0;">' +
            filters.map(function (f) {
              return '<button type="button" class="pill-btn' + (gState.filter === f.id ? ' is-active' : '') + '" data-grad-filter="' + f.id + '">' + f.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="pv-gr-grid">' + cardsHtml + '</div>' +
      '</div>'
    );
  }

  function renderAnalyzePreview(t, state) {
    var CE = global.ColorEngine;
    var rep = state && state.analysisReport;
    var imgUrl = state && state.analysisImageUrl;

    if (!rep) {
      return (
        '<div class="pv-analyze">' +
          '<div class="az-dropzone" id="az-dropzone">' +
            '<div class="az-icon" aria-hidden="true">' +
              '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
            '</div>' +
            '<h3 class="az-empty-title">Analyze Any Landing Page or Image</h3>' +
            '<p class="az-empty-desc">Drop a screenshot, brand board, slide, or photo here to get an instant color audit &mdash; checking harmony, harshness, contrast, 60&ndash;30&ndash;10 balance, and colorblind safety.</p>' +
            '<label class="btn-primary" for="az-file-input" style="cursor:pointer;">Choose Image (PNG, JPG, WebP)</label>' +
            '<input type="file" id="az-file-input" accept="image/*" hidden>' +
            '<div class="az-checks-row">' +
              '<span>&#10003; Color Harmony</span>' +
              '<span>&#10003; Harshness / Glare</span>' +
              '<span>&#10003; WCAG Contrast</span>' +
              '<span>&#10003; 60&ndash;30&ndash;10 Balance</span>' +
              '<span>&#10003; Colorblind Safety</span>' +
            '</div>' +
            '<span class="az-privacy">100% private &mdash; processed locally in your browser. Tip: you can also press <strong>Ctrl+V</strong> to paste a screenshot.</span>' +
          '</div>' +
        '</div>'
      );
    }

    var tagsHtml = rep.tags.map(function (tg) {
      var cls = tg.level === 'pass' ? 'pass-aa' : (tg.level === 'warn' ? 'pass-large' : (tg.level === 'fail' ? 'fail' : 'az-tag-neutral'));
      return '<span class="badge-wcag ' + cls + '">' + esc(tg.label) + '</span>';
    }).join('');

    var barHtml = rep.swatches.map(function (s) {
      var fg = CE.bestTextColor(s.hex, '#0B1020', '#FFFFFF');
      return '<button type="button" class="ratio-seg" data-copy-hex="' + s.hex + '" style="flex:' + s.pct + ';background:' + s.hex + ';color:' + fg + ';" title="' + esc(s.role + ' · ' + s.hex + ' · ' + s.pct + '% — click to copy') + '">' + (s.pct >= 11 ? Math.round(s.pct) + '%' : '') + '</button>';
    }).join('');

    var swatchesHtml = rep.swatches.map(function (s) {
      return (
        '<button type="button" class="az-sw-chip" data-copy-hex="' + s.hex + '" title="Click to copy ' + s.hex + '">' +
          '<span class="az-sw-dot" style="background:' + s.hex + ';"></span>' +
          '<div class="az-sw-info">' +
            '<div class="az-sw-top"><strong>' + s.hex + '</strong><span>' + s.pct + '%</span></div>' +
            '<div class="az-sw-role">' + esc(s.role) + ' &middot; ' + esc(s.plain) + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    var metricsHtml = rep.metrics.map(function (m) {
      var cls = m.score >= 78 ? 'is-good' : (m.score >= 55 ? 'is-warn' : 'is-fail');
      return (
        '<div class="az-metric">' +
          '<div class="az-m-head">' +
            '<div><span class="az-m-label">' + esc(m.label) + '</span> <span class="az-m-sub">&middot; ' + esc(m.sub) + '</span></div>' +
            '<span class="az-m-score ' + cls + '">' + m.score + '/100</span>' +
          '</div>' +
          '<div class="az-m-track"><div class="az-m-fill ' + cls + '" style="width:' + m.score + '%;"></div></div>' +
          '<p class="az-m-note">' + esc(m.note) + '</p>' +
        '</div>'
      );
    }).join('');

    var cvdMiniHtml = rep.cvdReport.modes.slice(0, 3).map(function (m) {
      var cls = m.status === 'pass' ? 'pass-aa' : (m.status === 'warn' ? 'pass-large' : 'fail');
      var lbl = m.status === 'pass' ? '&#10003; Distinct' : (m.status === 'warn' ? '&#9650; Close' : '&#10005; Clash');
      return (
        '<div class="az-cvd-col">' +
          '<div class="az-cvd-top"><span>' + esc(m.label) + '</span><span class="badge-wcag ' + cls + '">' + lbl + '</span></div>' +
          '<div class="az-cvd-bar">' +
            m.roles.map(function (r) {
              return '<span style="background:' + r.sim + ';" title="' + esc(r.label + ' appears as ' + r.sim) + '"></span>';
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');

    var spot = (state && state.spotPicker) || { activeSlot: 'fg', fg: null, bg: null, fgPt: null, bgPt: null };
    var spotResultHtml = '';
    if (spot.fg && spot.bg) {
      var spCheck = CE.checkTextReadability(spot.fg, spot.bg);
      var pb = function (ok, lbl) {
        return '<span class="badge-wcag ' + (ok ? 'pass-aa' : 'fail') + '">' + (ok ? '&#10003; ' : '&#10005; ') + lbl + '</span>';
      };
      spotResultHtml = (
        '<div class="az-spot-result">' +
          '<div class="az-spot-sample" style="background:' + spot.bg + ';color:' + spot.fg + ';">Aa &middot; Sample text</div>' +
          '<div class="az-spot-score"><strong>' + spCheck.ratioText + '</strong> ' + pb(spCheck.largeAA, 'Large 3:1') + ' ' + pb(spCheck.normalAA, 'AA 4.5:1') + ' ' + pb(spCheck.normalAAA, 'AAA 7:1') + '</div>' +
        '</div>'
      );
    } else {
      spotResultHtml = '<p class="az-spot-hint">Click any 2 spots on the screenshot (e.g. a button label, then its background) to check exact WCAG 2.2 contrast.</p>';
    }

    return (
      '<div class="pv-analyze is-report" id="az-dropzone">' +
        '<input type="file" id="az-file-input" accept="image/*" hidden>' +
        '<div class="az-summary">' +
          '<div class="az-score-box">' +
            '<div class="az-score-num">' + rep.overall + '<span>/100</span></div>' +
            '<span class="badge-wcag ' + rep.verdictLevel + '" style="font-size:11px;padding:2px 9px;">' + esc(rep.verdict) + '</span>' +
          '</div>' +
          '<div class="az-sum-text">' +
            '<div class="az-file">' + esc(rep.fileName) + '</div>' +
            '<p class="az-verdict-p">' + esc(rep.verdictSummary) + '</p>' +
            '<div class="az-actions">' +
              '<button type="button" class="btn-primary btn-xs" id="btn-az-load">Load Into Studio</button>' +
              '<button type="button" class="btn-secondary btn-xs" id="btn-az-autofix" title="Load palette with colorblind &amp; glare fixes applied">Auto-Fix &amp; Load</button>' +
              '<button type="button" class="btn-secondary btn-xs" id="btn-az-copy">Copy Report</button>' +
              '<label class="btn-secondary btn-xs" for="az-file-input" style="cursor:pointer;">New Image</label>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="az-tags">' + tagsHtml + '</div>' +

        '<div class="az-inspector">' +
          '<div class="az-canvas-wrap">' +
            '<canvas id="az-inspect-canvas" class="az-inspect-canvas" title="Click to sample a pixel for contrast check"></canvas>' +
            (spot.fgPt ? '<span class="az-pin is-fg" style="left:' + (spot.fgPt.x * 100) + '%;top:' + (spot.fgPt.y * 100) + '%;">1</span>' : '') +
            (spot.bgPt ? '<span class="az-pin is-bg" style="left:' + (spot.bgPt.x * 100) + '%;top:' + (spot.bgPt.y * 100) + '%;">2</span>' : '') +
            '<div class="az-hover-readout" id="az-hover-readout" hidden><span class="az-hover-dot" id="az-hover-dot"></span><span id="az-hover-txt"></span></div>' +
          '</div>' +
          '<div class="az-spot-panel">' +
            '<div class="section-label" style="margin-bottom:6px;">2-Point Spot Contrast Checker</div>' +
            '<div class="az-spot-slots">' +
              '<button type="button" class="az-spot-slot' + (spot.activeSlot === 'fg' ? ' is-active' : '') + '" data-spot-slot="fg" aria-pressed="' + (spot.activeSlot === 'fg') + '">' +
                '<span class="az-spot-swatch" style="background:' + (spot.fg || '#cbd5e1') + ';"></span>' +
                '<div><div class="az-spot-lbl">1. Text / Icon</div><div class="az-spot-hex">' + (spot.fg || 'Click image') + '</div></div>' +
              '</button>' +
              '<button type="button" class="az-spot-slot' + (spot.activeSlot === 'bg' ? ' is-active' : '') + '" data-spot-slot="bg" aria-pressed="' + (spot.activeSlot === 'bg') + '">' +
                '<span class="az-spot-swatch" style="background:' + (spot.bg || '#e2e8f0') + ';"></span>' +
                '<div><div class="az-spot-lbl">2. Background</div><div class="az-spot-hex">' + (spot.bg || 'Click image') + '</div></div>' +
              '</button>' +
            '</div>' +
            spotResultHtml +
            ((spot.fg || spot.bg) ? '<button type="button" class="btn-secondary btn-xs" id="btn-spot-clear" style="align-self:flex-start;">Clear pins</button>' : '') +
          '</div>' +
        '</div>' +

        '<div class="az-section">' +
          '<div class="section-label">Detected Color Distribution (click any swatch to copy)</div>' +
          '<div class="ratio-bar" style="height:30px;margin-bottom:10px;">' + barHtml + '</div>' +
          '<div class="az-sw-grid">' + swatchesHtml + '</div>' +
        '</div>' +

        '<div class="az-section">' +
          '<div class="section-label">Audit Breakdown</div>' +
          '<div class="az-metrics-grid">' + metricsHtml + '</div>' +
        '</div>' +

        '<div class="az-pros-cons">' +
          '<div class="az-list-card">' +
            '<div class="az-list-title is-good">&#10003; What Works Well</div>' +
            '<ul>' + (rep.pros.length ? rep.pros.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') : '<li>Try loading this palette into the studio to experiment with calmer adjustments.</li>') + '</ul>' +
          '</div>' +
          '<div class="az-list-card">' +
            '<div class="az-list-title is-warn">&#9650; How to Improve</div>' +
            '<ul>' + (rep.cons.length ? rep.cons.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') : '<li>No major issues detected &mdash; ready to use!</li>') + '</ul>' +
          '</div>' +
        '</div>' +

        '<div class="az-section">' +
          '<div class="section-label">Colorblindness Simulation Check</div>' +
          '<div class="az-cvd-grid">' + cvdMiniHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function render(mode, tokens, state) {
    var hasSec2 = Boolean(tokens.secondary2);
    var sh = (state && state.ratioShares && state.ratioShares.length === (hasSec2 ? 4 : 3))
      ? state.ratioShares
      : (hasSec2 ? [60, 20, 10, 10] : [60, 30, 10]);
    var meta = {
      ratioLabel: sh.join(' / ')
    };
    var resolvedGrad = (state && state.resolvedGradient) || null;
    var appliedGrad = (state && state.gradient && state.gradient.applyToPreviews) ? resolvedGrad : null;
    switch (mode) {
      case 'brand': return renderBrandKitPreview(tokens, state);
      case 'video': return renderVideoTitlePreview(tokens, appliedGrad);
      case 'thumbnail': return renderThumbnailPreview(tokens, appliedGrad);
      case 'lower-third': return renderLowerThirdPreview(tokens);
      case 'training': return renderTrainingSlidePreview(tokens, state);
      case 'board': return renderBoardPreview(tokens, state);
      case 'readability': return renderReadabilityPreview(tokens);
      case 'gradients': return renderGradientsPreview(tokens, state, resolvedGrad);
      case 'analyze': return renderAnalyzePreview(tokens, state);
      case 'ui':
      default:
        return renderUiPreview(tokens, meta, appliedGrad);
    }
  }

  global.PreviewRenderer = {
    render: render
  };
})(window);
