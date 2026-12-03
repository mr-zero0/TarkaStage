# Master Specification: BRD / PRD / FRD

> Saved from the project owner's brief on 2026-11-26. Parts 4.1, 4.2, and 5 are reference copies; the live files are `CLAUDE.md`, `.claude/skills/philosophy-module/SKILL.md`, and `.gitignore`.

**Project:** Interactive Plain-Language Philosophy Web Application

**Primary Coding Agent:** Claude Code

**Cost & Licensing Model:** 100% Free to Build & Free to Use (Permissive Open-Source Stack: MIT / Apache-2.0 / BSD)

---

## Part 1: Business Requirements Document (BRD)

### 1.1 Executive Summary & Vision

Build a high-craft, zero-cost web application that explains **philosophers, philosophical thoughts, and schools of philosophy** in **plain, everyday language** using **cinema-grade motion graphics**, **interactive scenarios**, and **flexible sensory modes** (Interactive, Audio-Only, and strict No-Audio).

### 1.2 Brand Name Candidates (Distinctive / Non-Generic)

Avoid famous philosopher names or generic words (`StoicApp`, `PhilosophyHub`). Select one and verify against local trademark registries (e.g., IP India / USPTO) and domain/PyPI availability before public launch:

1. **Thoughtloom** — Weaving complex ideas into clear visual threads.
2. **KathaScope** — Narrative lens honoring both Indian and global traditions.
3. **Mindward** — Guided exploration toward clarity.
4. **Clarivoy** — Plain-language illumination through interactive journeys.
5. **Ideaforge** — Hands-on testing of philosophical arguments.

### 1.3 Business Objectives & Constraints

* **Zero-Cost Architecture:** No mandatory paid API keys, subscriptions, or usage fees to build, host locally, or use the platform.
* **Indian & Global Linguistic Reach:** Support **all 22 Scheduled Languages of India** (Assamese, Bengali, Bodo, Dogri, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri/Meitei, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu, Urdu) plus English and global languages using open-source models (such as **AI4Bharat Indic Parler-TTS**, released under Apache 2.0 covering 23 Indian languages and English) and pre-cached static audio assets.
* **Minimalist Visual Discipline ("Display Only What Is Needed"):** Zero visual clutter—no decorative sidebars, banners, pop-ups, or unrequested metrics.
* **Approval-Gated Incremental Delivery:** Claude Code must propose **one step at a time**, wait for explicit user approval, and commit in small, logical increments mapped inside `.gitignore`.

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
* **Frontend Motion & Graphics:** Lightweight vanilla HTML/CSS/JS or **Vite + TypeScript** served cleanly by FastAPI, utilizing open-source motion engines (**Motion / GSAP / anime.js** + custom **HTML5 Canvas / SVG** procedural graphics) with `prefers-reduced-motion` accessibility support.
* **Multilingual Audio Engine:**
* Pre-generated/cached `.ogg` / `.mp3` narration tracks stored locally in `static/audio/<lang>/<module_id>/` so runtime playback is instant and $0.
* Offline/local generation pipeline powered by open-source **AI4Bharat Indic Parler-TTS** (Apache 2.0) / **AI4Bharat Indic-TTS** (MIT) with automatic graceful fallback if a language voice pack is not yet generated on disk.



### 3.2 Core Functional Specifications

#### FR-1: Philosophy Content & Plain-Language Schema

Every module (`Philosopher`, `Thought`, or `Philosophy`) must enforce a structured schema:

* `id`, `slug`, `category` (`philosopher` | `thought` | `school`), `tradition` (e.g., *Indian*, *Greek*, *Modern*, *Existential*)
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

#### FR-4: `.gitignore` Incremental Commit Roadmap

* **FR-4.1:** `.gitignore` must contain standard Python/OS exclusions plus an ordered, numbered commit checklist in comments.
* **FR-4.2:** Claude Code must execute **only one checklist step per user approval** and create one clean, atomic Git commit per approved step.

---

## Part 4: Claude Code Skills & `CLAUDE.md` Integration

Claude Code automatically discovers installed skills from two locations—**user-level (`~/.claude/skills/`)** and **project-level (`.claude/skills/`)**—loading each skill's `SKILL.md` automatically when a task matches its description, alongside project-wide rules in `CLAUDE.md`.

### 4.1 Project `CLAUDE.md` Contract (Put in Repo Root)

Instruct Claude Code in `CLAUDE.md` to automatically leverage your installed skills and obey your governance rules:

```markdown
# CLAUDE.md — Project Rules & Skill Routing

## 1. Mandatory Approval-Gated Workflow
- NEVER create, modify, or delete files, run builds, or make commits without proposing ONE single step first and receiving explicit user approval.
- Follow the numbered commit sequence inside `.gitignore` strictly one step at a time.
- Never squash multiple steps into one commit.

## 2. Automatic Use of Installed Claude Skills
- Always check and apply relevant installed skills from `~/.claude/skills/` and `.claude/skills/` before planning or writing code (e.g., frontend/UI design skills, Python/FastAPI skills, animation/motion skills, testing/review skills).
- If a dedicated repo skill is needed for this project's domain (e.g., `.claude/skills/philosophy-scene-builder/SKILL.md`), propose creating it as an approved step.

## 3. Product & UI Guardrails
- 100% free & open-source dependencies only (MIT / Apache-2.0 / BSD).
- "Display only what is needed": zero decorative clutter, sidebars, or marketing fluff.
- Strict No-Audio Rule: When `mode == "no_audio"`, play zero sound and render ZERO audio captions/subtitles.
- Plain, simple language only—replace dense philosophical jargon with everyday analogies.

```

### 4.2 Optional Repo-Scoped Claude Skill (`.claude/skills/philosophy-module/SKILL.md`)

If you want Claude Code to maintain consistent quality every time it adds a new philosopher or interactive visual scene, include this project skill in Step 1:

```markdown
---
name: philosophy-module
description: Create or validate a plain-language philosophy module with high-craft motion graphics, Indian-language audio metadata, and strict no-audio/no-caption compliance. Use when adding or editing philosophers, thoughts, animations, or language tracks.
---

# Philosophy Module & Scene Builder

1. **Plain-Language Check:** Rewrite any academic jargon into clear, everyday language with a concrete real-life analogy.
2. **Minimal UI Check:** Ensure each scene renders only the active visual canvas, a concise caption/prompt (max 2 short sentences), and required interactive controls.
3. **Mode & No-Caption Guard:** Verify that `no_audio` mode strips all audio triggers and omits all audio caption/subtitle DOM elements.
4. **Multilingual Metadata:** Register keys for English and the 22 Scheduled Indian Languages with graceful fallback to text/visuals when audio is uncached.

```

---

## Part 5: Master Incremental Commit Roadmap (For `.gitignore`)

```gitignore
# Python & Environment
__pycache__/
*.py[cod]
*.egg-info/
.venv/
venv/
.env
.pytest_cache/
.DS_Store

# ==============================================================================
# CLAUDE CODE INCREMENTAL COMMIT ROADMAP (ONE STEP PER USER APPROVAL)
# ==============================================================================
# 01. chore(repo): add .gitignore roadmap, CLAUDE.md skill rules, and base layout
# 02. feat(backend): scaffold FastAPI app, settings, and health check endpoint
# 03. feat(models): add Pydantic schemas for philosophers, scenes, languages, and modes
# 04. feat(content): add starter plain-language philosophy modules & analogies
# 05. feat(modes): implement interactive, audio-only, and strict no-audio (no-caption) state guard
# 06. feat(audio): add 22-Indian-language & global audio resolver with open-source/local fallback
# 07. feat(motion-ui): build minimal high-tier canvas/SVG animation stage & interactive controls
# 08. feat(audio-mode): build distraction-free audio-only listening interface
# 09. test(suite): add automated tests for mode isolation, zero captions in no-audio, and API
# ==============================================================================

```
