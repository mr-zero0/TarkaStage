# TarkaStage

Interactive plain-language philosophy web application explaining philosophers, thoughts, and schools through WebGL2 motion graphics, everyday analogies, and three strict sensory modes (**Interactive**, **Audio only**, and **No audio**).

> *Tarka* (reasoned inquiry) + *Stage* (interactive visual presentation). Built on a 100% free, permissive open-source stack (`MIT` / `Apache-2.0` / `BSD`).

## Features

- **12 Philosophy Lessons across 6 Traditions:**
  - *Greek:* The Ship of Theseus, Stoic Control, Plato's Cave, The Golden Mean
  - *Indian:* Karma and Duty, The Middle Way, The Rope and the Snake
  - *Chinese:* Wu Wei: Effortless Flow
  - *African:* Ubuntu: Shared Humanity
  - *Modern:* Kant's Moral Test, The Greatest Good
  - *Existential:* Making Your Own Meaning
- **Interactive Shadow-Theatre & Motion UI:** Custom 60 FPS WebGL2 shadow-theatre puppet stages with interactive variable sliders, moral dilemma challenges, a WebGL2 `<Antigravity />` particle hero, and a full-bleed 3D `<CircularCarousel />`.
- **Three Strict Sensory Modes:**
  - `interactive` — full animated stages, plain-language cards, sliders, and decision challenges
  - `audio_only` — distraction-free listening interface (walks scenes gracefully in text until audio packs are added)
  - `no_audio` — strict silent visual reading with zero audio elements, triggers, captions, subtitles, or transcripts in the DOM
- **Multilingual Support:** Built for English plus all 22 Scheduled Languages of India and global languages via a top-right **Translate · Powered by Google** selector (with offline/server-side `translations{}` schema support ready in `app/models.py`).

## Prerequisites

- **Python** `3.11+`
- **Node.js** `22+`

## Quick Start

From the project root:

```powershell
# 1. Create and populate Python virtual environment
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

Lessons are directly addressable via query parameters:

```
/?module=<slug>&scene=<scene_id>&mode=<interactive|audio_only|no_audio>&lang=<code>
```

## Running Tests & Type Checks

```powershell
# Backend API, schema, content, and cross-mode isolation tests
.venv\Scripts\pytest.exe -q

# Frontend TypeScript check + production Vite bundle
npm run build --prefix web

# Frontend Vitest + Testing Library unit & mode-guard suite
npm test --prefix web
```

## Project Layout

```text
app/                FastAPI backend, Pydantic v2 models, mode rules, audio resolver
content/modules/    Hand-authored JSON lessons across 12 traditions & schools
docs/               Master specification (SPEC.md) and brand guide (BRAND.md)
tests/              Pytest suites for content, models, API, audio, and mode isolation
web/src/            React + TypeScript SPA, WebGL2 stages, Motion.dev transitions, tests
```

## API Endpoints

- `GET /health` — Server health check
- `GET /api/modules?lang=en` — Summary list of philosophy modules
- `GET /api/module?slug=<slug>&mode=<mode>&lang=<lang>` — Full lesson payload filtered by strict mode rules
- `GET /api/languages` — Languages with curated offline module translations registered
- `GET /api/audio?slug=<slug>&scene=<scene>&lang=<lang>` — Static audio asset resolver

## Documentation

- [Master Specification (BRD / PRD / FRD)](docs/SPEC.md)
- [Brand Identity & Visual Guide](docs/BRAND.md)
