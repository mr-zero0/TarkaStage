# TarkaLens Brand Guide

> **Copyright-Free & Open-Source Status:** Every logo SVG in `docs/brand/`, every color token, and the typography system are original geometric assets and license-free system font stacks created for this repository (dedicated under **CC0 1.0 Universal** / compatible with MIT). No stock icons, proprietary shapes, or licensed font files are used.

---

## 1. Brand Essence

* **Name:** **TarkaLens** (`Tarka` = reasoned inquiry, logic, and thought experiments; `Lens` = clear optical framing where complex ideas come into focus)
* **Primary Tagline:** *PHILOSOPHY EXPLAINED SIMPLY*
* **Hero Headline:** *See logic in plain motion.*
* **Voice & Tone:** Plain, warm, unhurried, and concrete. Explain hard thoughts with everyday examples—never academic jargon, marketing hype, or clutter.

---

## 2. Logo System

### Mark Anatomy
The emblem is built from pure geometric forms on a `240×240` optical grid, harmonized with TarkaLens's warm shadow-theatre palette:

1. **Magnifying Optical Rim (`#f6ebd5` / `#c9b79a`), Calibration Ring (`#f2c26b`), & Angled Collar (`#a63a2b`):** A clear optical magnifying lens framing philosophical inquiry, with a gentle orbital calibration ring.
2. **Living Insight Flame (`#ff9800` & `#f2c26b`):** A two-tone amber flame rising above the pages—representing illuminated reason and clarity.
3. **Open Book of Inquiry (`#a63a2b` covers, `#f6ebd5` pages, `#f2c26b` spine):** An open volume resting inside the lens—symbolizing accessible wisdom explained simply.

> **Sensory-Mode Rule:** The mark intentionally avoids speaker, waveform, or headphone imagery so the brand stays consistent across Interactive, Audio-only, and strict No-Audio reading modes.

### Asset Files

| File | Usage |
| --- | --- |
| `docs/brand/tarkalens-tile.svg` | App icon, favicon, social avatar, dark or light surfaces |
| `docs/brand/tarkalens-mark.svg` | Bare transparent mark for dark (`#24160f`) surfaces |
| `docs/brand/tarkalens-lockup-dark.svg` | README header, dark presentations, social banners |
| `docs/brand/tarkalens-lockup-light.svg` | Light-background documents, print, GitHub light theme |

### Usage Rules
* **Clear Space:** Keep at least `25%` of the mark's width clear around all four sides.
* **Minimum Size:** Do not render the tile below `16×16 px` (favicon) or the lockup below `180 px` wide.
* **Lesson Focus Rule:** Display the brand mark on the home lesson index (`App.tsx`) and external materials—keep it off active lesson stages and listening screens so the lesson remains the single focal point (`FR-3`).

---

## 3. Color Palette

All dark-UI colors align directly with `web/src/styles/tokens.css`:

| Role | Token | Hex | Usage |
| --- | --- | --- | --- |
| Primary Canvas | `--theatre` | `#24160f` | Page backdrop, icon tile fill, light-mode primary ink |
| Raised Surface | `--theatre-raised` | `#3b281c` | Tile hairline border, dividers, quiet button outlines |
| Primary Accent | `--lamp` | `#f2c26b` | Active actions, focus ring, progress dots, mark spark |
| Primary Text | `--cloth` | `#f6ebd5` | Headlines, story copy, mark `T` pillar, light-mode surface |
| Secondary Text | `--cloth-muted` | `#c9b79a` | Subtitles, metadata, dark-mode tagline |
| Stage Accent | `--dye-red` | `#a63a2b` | Stage horizon arc, warm visual accents |
| Light-Mode Muted Ink | — | `#5c4332` | Light-surface tagline and captions (on `#f6ebd5`) |

---

## 4. Typography (Zero Font Licensing)

Uses system-native font stacks so English and all 22 Scheduled Languages of India render cleanly without external font downloads or licensing fees:

* **Story & Wordmark Serif (`--font-story`):** `"Sitka Text", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`
* **Interface & Controls Sans (`--font-ui`):** `"Segoe UI Variable Text", "Segoe UI", "Noto Sans", "Helvetica Neue", sans-serif`
