# Master Specification: BRD / PRD / FRD

> Saved from the project owner's brief on 2026-11-26. The repository exclusions and incremental commit ledger are maintained in `.gitignore`.

**Project:** Interactive Plain-Language Philosophy Web Application

**Cost & Licensing Model:** 100% Free to Build & Free to Use (Permissive Open-Source Stack: MIT / Apache-2.0 / BSD)

---

## Part 1: Business Requirements Document (BRD)

### 1.1 Executive Summary & Vision

Build a high-craft, zero-cost web application that explains **philosophers, philosophical thoughts, and schools of philosophy** in **plain, everyday language** using **cinema-grade motion graphics**, **interactive scenarios**, and **flexible sensory modes** (Interactive, Audio-Only, and strict No-Audio).

### 1.2 Brand Direction

Selected brand identity: **TarkaLens** (*Tarka* = reasoned inquiry and logic; *Lens* = clear visual and audio focus; hosted at `tarkalens.vercel.app`). See `docs/BRAND.md` for brand guidelines and license-free vector marks.

### 1.3 Business Objectives & Constraints

* **Zero-Cost Architecture:** No mandatory paid API keys, subscriptions, or usage fees to build, host locally, or use the platform.
* **Indian & Global Linguistic Reach:** Support **all 22 Scheduled Languages of India** (Assamese, Bengali, Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri/Meitei, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu, Urdu) plus English and global languages using open-source models (such as **AI4Bharat Indic Parler-TTS**, released under Apache 2.0 covering 23 Indian languages and English) and pre-cached static audio assets.
* **Minimalist Visual Discipline ("Display Only What Is Needed"):** Zero visual clutter—no decorative sidebars, banners, pop-ups, or unrequested metrics.
* **Incremental Delivery:** Deliver changes in small, tested, logical increments recorded sequentially in `.gitignore`.

---

## Part 2: Product Requirements Document (PRD)

### 2.1 User Personas & Core Journeys

1. **The Curious Beginner:** Wants a 3-minute plain-language breakdown of an idea (e.g., *Karma & Duty*, *Stoic Control*, *The Ship of Theseus*) without academic jargon.
2. **The Visual / Hands-On Explorer:** Uses **Interactive Mode** to manipulate variables, test moral dilemmas, and watch real-time animated consequences.
3. **The Commuter / Listener:** Uses **Audio-Only Mode** to listen to structured philosophy lessons in Hindi, Tamil, Bengali, Marathi, English, or any supported language.
4. **The Quiet-Space Reader:** Uses **No-Audio Mode** to learn purely through crisp motion graphics and concise text—with **zero audio** and **zero audio captions**.

### 2.2 Playback & Sensory Mode Matrix

| Feature / Behavior | **Interactive Mode** | **Audio-Only Mode** | **No-Audio Mode** |
| --- | --- | --- | --- |
| **Visual Stage & Motion** | Full 60 FPS interactive canvas/SVG scenes + choice controls | Minimalist listening view (title, progress scrubber, play/pause, language selector) | Full 60 FPS visual scenes + concise plain-language text/controls |
| **Voiceover & Sound Effects** | Enabled when user permits audio; subtle semantic UI/scene cues | **Primary experience** (full spoken narration + chapter transitions) | **Hard Disabled** (no audio files loaded, no Web Audio API triggers) |
| **Audio Captions / Subtitles** | Optional (only when audio is active) | Optional (off by default for distraction-free listening) | **Strictly Forbidden** (never rendered in DOM or state) |
| **Screen Clutter Rule** | Only active scene + 1 prompt/control group visible | Only player controls + chapter title visible | Only visual stage + plain-language cards visible |

---

## Part 3: Functional Requirements Document (FRD)

### 3.1 System Architecture (Python-First & Free Stack)

* **Backend Core:** Python 3.11+, **FastAPI** (MIT), **Pydantic v2** (MIT), **Uvicorn**, static/local JSON or SQLite content store.
* **Frontend Motion & Graphics:** **React + Vite + TypeScript** served cleanly by FastAPI, utilizing permissive open-source motion engines (`motion` + custom WebGL2 / Canvas / SVG procedural graphics) with `prefers-reduced-motion` accessibility support.
* **Multilingual Audio Engine:**
  * Pre-generated/cached `.ogg` / `.mp3` narration tracks stored locally in `static/audio/<lang>/<module_id>/` so runtime playback is instant and zero-cost.
  * Offline/local generation pipeline powered by open-source **AI4Bharat Indic Parler-TTS** (Apache 2.0) / **AI4Bharat Indic-TTS** (MIT) with automatic graceful fallback if a language voice pack is not yet generated on disk.

### 3.2 Core Functional Specifications

#### FR-1: Philosophy Content & Plain-Language Schema

Every module (`Philosopher`, `Thought`, or `Philosophy`) must enforce a structured schema:

* `id`, `slug`, `category` (`philosopher` | `thought` | `school`), `tradition` (e.g., *Indian*, *Greek*, *Chinese*, *African*, *Modern*, *Existential*)
* `title` & `one_line_hook` (written at an accessible reading level—no unexplained jargon)
* `everyday_analogy` (concrete real-world comparison)
* `core_steps[]` (3–5 short animated scenes, each with visual config, concise plain text, and optional interactive parameter)
* `interactive_challenge` (a decision/slider/thought experiment with immediate visual feedback)
* `translations{}` (localized plain-language text and audio track references across the 22 Indian languages + English)

#### FR-2: Strict Mode Isolation & Hard No-Audio Guard

* **FR-2.1:** Switching to `no_audio` mode must immediately stop and unload any active HTML5 `<audio>` or Web Audio context.
* **FR-2.2:** In `no_audio` mode, the UI must **not** render any audio caption container, subtitle overlay, transcript badge, or speaker icon.
* **FR-2.3:** Audio caption components must be conditionally excluded at the state/template level whenever `mode === "no_audio"`.

#### FR-3: Minimalist "Display Only What Is Needed" UI Rules

* **FR-3.1:** Maximum **one primary focal element** per viewport state (the animated stage in Interactive/No-Audio mode; the clean audio player in Audio-Only mode).
* **FR-3.2:** Secondary controls (language picker, mode switcher) collapse into compact, unobtrusive top-bar pills.
* **FR-3.3:** Hide scholarly citations, biographical timelines, and extra notes unless the user explicitly clicks a subtle `"Go Deeper"` toggle.

#### FR-4: Incremental Commit Roadmap

* **FR-4.1:** `.gitignore` contains standard Python/OS exclusions plus an ordered, numbered commit checklist in comments.
* **FR-4.2:** Keep changes atomic, tested, and recorded in sequence.

---

## Part 4: Project Engineering Rules & Philosophy Module Checklist

### 4.1 Engineering Guardrails

- Follow incremental commits tracked cleanly in `.gitignore`.
- 100% free & open-source dependencies only (MIT / Apache-2.0 / BSD).
- "Display only what is needed": zero decorative clutter or marketing banners.
- Strict No-Audio Rule: when `mode === "no_audio"`, play zero sound and render zero audio captions/subtitles.
- Plain, simple language only—replace dense philosophical jargon with everyday analogies.

### 4.2 Philosophy Module & Scene Checklist

1. **Plain-Language Check:** Rewrite academic jargon into clear, everyday language with a concrete real-life analogy.
2. **Minimal UI Check:** Ensure each scene renders only the active visual canvas, a concise prompt, and required interactive controls.
3. **Mode & No-Caption Guard:** Verify that `no_audio` mode strips all audio triggers and omits all audio caption/subtitle DOM elements.
4. **Multilingual Metadata:** Register keys for English and the 22 Scheduled Indian Languages with graceful fallback to text/visuals when audio is uncached.
