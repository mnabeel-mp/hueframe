# HueFrame — Guided Color Scheme Selector

A standalone, zero-install web app for building balanced, WCAG 2.2-checked color schemes using the **60–30–10 rule** (and optional **50/25/25**, **70/20/10**, **60/20/10/10**, and **50/20/15/15** ratios) for UI branding, video & motion graphics, training & educational content, and theme design.

## How to Open Locally

Double-click `index.html` to open it directly in any modern browser (Chrome, Edge, Firefox, Safari) — no server, bundler, or build step required. Everything works offline over `file://` (with optional live Google Fonts when online).

## Guided Workflow

1. **Dominant / Base (60%)** — Pick a custom color (`HSL`, `RGB`, `Spectrum`, `Grid`, or `Image` extraction, plus browser Eyedropper) or choose from **24** curated starting bases across Dark, Light, and Mid tones. Toggle **Simple / Pro** mode in Step 1 (or in Help → Preferences) to hide advanced controls when you want a cleaner workspace.
2. **Secondary Color(s) (30% or 20% + 10%)** — Browse harmony-matched options generated from your Base (Curated, Creams & Inks, Analogous, Monochromatic, Complementary, Split-Complementary, Triadic), with temperature and **Safe Only** (colorblind-friendly) filters, 1 or 2 secondary slots, and contrast badges vs. Base.
3. **Accent Color (10%)** — Browse accents tuned to stand out from both your Base and Secondary color(s) (High-Impact CTA, Complementary, Triadic / Split, Warm, Cool, Subtle / Editorial), with live button previews and WCAG ratios.
4. **Text Colors & Readability** — Inspect live contrast checks (`Normal AA 4.5:1`, `Large AA 3:1`, `AAA 7:1`) and pick from verified text color recommendations (Heading, Body/Muted, and AA-safe Accent Link) for every surface, plus a **Colorblind** 4-vision check tab (*Deuteranopia*, *Protanopia*, *Tritanopia*, *Grayscale*) with one-click **Auto-Fix Accent**.
5. **Review & Export** — Name and save palettes locally, copy an enriched **Share Link** (encodes Base, Secondary, Accent, ratio, name, and custom text overrides in the URL hash), review the **W3C WCAG 2.2 Scorecard**, and export as:
   - CSS Variables (`.css`)
   - Tailwind Config (`.js`)
   - JSON Design Tokens (`.json`)
   - **Figma Tokens / W3C DTCG** (`.figma-tokens.json` with `$type`, `$value`, `$description`)
   - After Effects Expressions (`.jsx`)
   - Markdown Spec Sheet (`.md`)
   - **Adobe Swatch Exchange (`.ase`)** binary v1.0 for Photoshop, Illustrator & InDesign
   - High-resolution `1600×900` PNG Swatch Card (`.png`)

## Studio Interface & Live Previews

- **Full-Viewport Split Studio:** Translucent `56px` topbar with inline 5-step progress pills, a unified **Library (84)** modal (**48** industry & education brand templates including **19** Education & Dyslexia-Friendly templates + **36** curated starter presets), an independently scrollable left inspector rail, and a dot-grid preview canvas with an auto-generated **50–950 tonal micro-strip**.
- **5 Grouped Preview Categories + Sub-Switcher:**
  - **Web & Brand:** `UI` · `Brand Kit`
  - **Video:** `Title` · `Thumbnail` · `Lower-3rd`
  - **Education:** `Lesson` · `Quiz` · `Flashcard`
  - **Gradients & Board:** `Gradients` (12 auto-generated linear/radial/mesh/conic gradients + customizer + `Apply to Previews` + `1920×1080` PNG download) · `Pills` · `WCAG Spec` · `Ratio`
  - **Audit:** `Readability` · `Analyze Image`
- **Image Analyzer & 2-Point Pixel Contrast Checker (`Audit → Analyze Image`):** Upload, drag-and-drop, or paste (`Ctrl+V`) any screenshot, slide, brand board, or photo to get a local, private 0–100 audit report covering **Color Harmony**, **Eye Comfort / Harshness**, **WCAG Contrast**, **60–30–10 Balance**, and **Colorblind Safety**. Click any 2 pixels on the uploaded image (Text/Icon → Background) to measure their exact WCAG 2.2 contrast ratio with live hover readout and crosshair pins.
- **Hybrid Live Preview Fonts:** When online, applying a brand template automatically lazy-loads its Google Fonts pairing into the live previews (falls back silently to system fonts when offline; toggleable in **Help → Preferences**).
- **Local Backup & Sync (`Saved` modal):** Export your saved palettes as a `.json` backup and import them on another browser or device (up to 100 palettes, deduplicated by ID).
- **Colorblind Assist & WCAG 2.2:** Click **Colorblind** in the top bar to pick a vision profile and toggle shape symbols (`■ ▲ ◆ ★`), hatch patterns, plain-English color-family labels, Okabe-Ito status colors, and **Safe Only** filtering. Uses the official WCAG 2.2 `0.04045` sRGB luminance threshold, dual-ring `:focus-visible`, `>= 3:1` UI control borders, and `24×24px` minimum targets.
- **Floating Bottom Palette Dock:** Keeps `Base`, `Secondary`, `Accent`, and `Text` swatches pinned with live contrast indicators and lock toggles (click to edit, double-click to copy HEX), plus **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`), **Swap**, **Shuffle** (`Spacebar`), and **Export**.

## Free Hosting (Static Site — Zero Backend)

Because HueFrame is 100% static HTML, CSS, and JavaScript, you can host it for free in minutes:

### 1. Netlify Drop (Fastest — No Git Required)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the entire `color-scheme-selector` folder onto the page.
3. Get an instant HTTPS URL (e.g., `https://your-site.netlify.app`). Sign in (free) to claim the site, rename the URL, or connect a custom domain.

### 2. GitHub Pages (Best for Version Control)
1. Create a public GitHub repository and upload the contents of `color-scheme-selector` (including `.nojekyll`).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick `main` and `/ (root)`, and click **Save**.
4. Your app will be live at `https://<username>.github.io/<repo-name>/` within ~1–2 minutes.

### 3. Cloudflare Pages (Unlimited Free Bandwidth)
1. Sign in to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Direct Upload**.
2. Upload the `color-scheme-selector` folder (or connect your GitHub repo with no build command and output directory `.`).

### 4. Vercel
1. Connect your GitHub repo at [vercel.com/new](https://vercel.com/new) (Framework Preset: **Other**, no build command) or run `npx vercel` inside `color-scheme-selector`.

## Project Structure

```
color-scheme-selector/
├── index.html          # App shell, stepper, grouped preview tabs, SVG vision filters
├── favicon.svg         # 60-30-10 Bento Frame vector favicon
├── .nojekyll           # Ensures GitHub Pages serves static files directly
├── css/styles.css      # Neutral studio styling, Simple/Pro mode & preview templates
└── js/
    ├── color-engine.js    # Conversions, WCAG 2.2 luminance/audit, CVD & recommendations
    ├── image-analyzer.js  # Client-side image pixel extractor & color-scheme audit report
    ├── brand-templates.js # 48 industry & educational templates (incl. 19 Education)
    ├── previews.js        # Multi-context preview renderers & 2-point pixel inspector
    ├── exporter.js        # CSS/Tailwind/JSON/Figma/AE/MD, binary .ASE & PNG exports
    └── app.js             # State, URL hash sync, localStorage backup, fonts & events
```
