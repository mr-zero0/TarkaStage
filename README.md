# TarkaLens

Interactive plain-language philosophy and logic web application explaining philosophers, thoughts, and schools through WebGL2 motion graphics, everyday analogies, and three strict sensory modes (**Interactive**, **Audio only**, and **No audio**).

> *Tarka* (reasoned inquiry & logic) + *Lens* (clear optical focus). Built on a 100% free, permissive open-source stack (`MIT` / `Apache-2.0` / `BSD`). Live at `tarkalens.vercel.app`.

## Features

- **26 Philosophy Lessons across 6 Traditions (14 Philosophers + Popular Schools & Thoughts):**
  - *Greek:* The Ship of Theseus, Stoic Control, Plato's Cave, The Golden Mean, Socrates' Honest Question, Diogenes & Cynicism, Epicurus & the Quiet Garden, Skepticism: The Quiet Pause
  - *Indian:* Karma and Duty, The Middle Way, The Rope and the Snake, Buddha's Flowing River, Shankara's Ocean and Waves
  - *Chinese:* Wu Wei: Effortless Flow, Confucius' Courtyard Chimes
  - *African:* Ubuntu: Shared Humanity
  - *Modern:* Kant's Moral Test, The Greatest Good, Making Your Own Meaning, Descartes' Certainty Check, Beauvoir's Shared Stage, Nietzsche's Creating Values, Locke's Consent of Citizens, Hume's Habit of Expectation
  - *Global:* Atheism: Reason Without Creed, Theism: Ground of Being
- **Interactive Shadow-Theatre, Philosophies/Philosophers Toggle & Motion UI:** Custom 60 FPS WebGL2 shadow-theatre puppet stages with 40 unique per-lesson WebGL2 backdrop shaders, interactive variable sliders, moral dilemma challenges, a WebGL2 `<Antigravity />` particle hero, and a Three.js `<AlbumRail />` with a smooth animated toggle switching cleanly between **Philosophies** (`40`) and **Philosophers** (`20`).
- **Three Strict Sensory Modes:**
  - `interactive` — full animated WebGL2 stages, plain-language cards, sliders, decision challenges, collapsible `"Go Deeper"` citations/timelines (`FR-3.3`), and opt-in `"Sound on"` voiceover + Web Audio cues
  - `audio_only` — distraction-free listening room pairing per-lesson animated WebGL2 backdrops and harmonic auras with **208 mastered `.ogg` narration tracks** (`104` English + `104` Hindi across all 26 lessons), live phrase- and word-synced highlighting under `"Show the words"`, `-10s` / `+10s` jumps, and `0.85×` / `1×` / `1.25×` playback speed
  - `no_audio` — strict silent visual reading with zero audio elements, triggers, captions, subtitles, or transcripts in the DOM
- **SEO & Crawlability:** Clean `/lessons/<slug>` SSR-enriched routes with per-lesson Open Graph / Twitter cards, `LearningResource` JSON-LD structured data, dynamic `/sitemap.xml`, `/robots.txt`, and fallback `<noscript>` content.
- **Multilingual Support:** Ships complete offline Hindi (`hi`) translations, localized Hindi notices/`Go Deeper` headings, and `static/audio/hi/` narration across all 26 lessons, alongside live page translation across all 22 Scheduled Languages of India and global languages via **Translate · Powered by Google**.

## Prerequisites

- **Python** `3.11+`
- **Node.js** `22+`

## Quick Start

From the project root:

```powershell
# 1. Create and populate Python virtual environment (or use requirements.lock for exact pins)
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# 2. Install frontend packages and build the SPA into web/dist
npm ci --prefix web
npm run build --prefix web

# 3. Start the FastAPI server
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000).

For frontend development with hot reload alongside the API:

```powershell
npm run dev --prefix web
```

Lessons are directly addressable via query parameters or clean SEO lesson URLs:

```
/?module=<slug>&scene=<scene_id>&mode=<interactive|audio_only|no_audio>&lang=<code>
/lessons/<slug>
```

## Running Tests & Type Checks

```powershell
# Backend API, schema, content, SEO, and cross-mode isolation tests
.venv\Scripts\pytest.exe -q

# Frontend TypeScript check + production Vite bundle
npm run build --prefix web

# Frontend Vitest + Testing Library unit & mode-guard suite
npm test --prefix web

# Real Chromium Playwright E2E, WebGL2 + 2D fallback, 4x CPU-throttled FPS telemetry, SEO, and a11y suite
npm run test:e2e --prefix web
```

## Project Layout

```text
app/                FastAPI backend, Pydantic v2 models, mode rules, audio & SEO routes
content/modules/    Hand-authored JSON lessons across 26 modules & 6 traditions (complete English + Hindi + synced audio cues)
docs/               Master specification (SPEC.md) and brand guide (BRAND.md)
scripts/            Offline Apache-2.0 narration generator (--lang en|hi|all, sherpa-onnx + FFmpeg)
static/audio/       Mastered .ogg narration packs per language (en/, hi/) and module
tests/              Pytest suites for content, models, API, audio, SEO, and mode isolation
web/src/            React + TypeScript SPA, WebGL2 stages, Motion.dev transitions, tests
web/e2e/            Playwright real-browser cross-mode, stage, FPS telemetry, SEO, and a11y specs
requirements.lock   Pinned transitive Python dependencies verified MIT / Apache-2.0 / BSD
```

## API & SEO Endpoints

- `GET /health` — Server health check
- `GET /robots.txt` & `GET /sitemap.xml` — Dynamic crawler instructions and lesson sitemap
- `GET /lessons/<slug>` — SEO-enriched lesson entry with JSON-LD & `<noscript>` content
- `GET /api/modules?lang=en` — Summary list of philosophy modules
- `GET /api/module?slug=<slug>&mode=<mode>&lang=<lang>` — Full lesson payload filtered by strict mode rules
- `GET /api/languages` — Languages with curated offline module translations registered
- `GET /api/audio?slug=<slug>&scene=<scene>&lang=<lang>` — Static audio asset resolver

## Documentation

- [Master Specification (BRD / PRD / FRD)](docs/SPEC.md)
- [Brand Identity & Visual Guide](docs/BRAND.md)
