"""Generate studio-normalized English .ogg narration tracks for all TarkaStage modules.

Uses the Apache-2.0 sherpa-onnx + kokoro-en-v0_19 model cached under .narration/models/
and masters each clip with FFmpeg EBU R128 loudness normalization (-16 LUFS) into
static/audio/en/<module_id>/<scene_id>.ogg.

Run using the narration virtualenv:
    .narration\\.venv\\Scripts\\python.exe scripts/generate_narration.py
"""

from __future__ import annotations

import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content" / "modules"
AUDIO_OUT = ROOT / "static" / "audio" / "en"
MODEL_DIR = ROOT / ".narration" / "models" / "kokoro-en-v0_19"
BASE_LEXICON = MODEL_DIR / "lexicon-us-en.txt"
MERGED_LEXICON = MODEL_DIR / "lexicon-tarkastage.txt"

# Explicit Misaki IPA pronunciations for proper names and non-dictionary philosophy terms.
CUSTOM_IPA: dict[str, str] = {
    "aristotle's": "ˈ ɛ ɹ ə s t ɑ ɾ ə l z",
    "bentham": "b ˈ ɛ n θ ə m",
    "bhagavad": "b ˈ ʌ ɡ ə v ə d",
    "centuries": "s ˈ ɛ n ʧ ə ɹ i z",
    "cities": "s ˈ ɪ ɾ i z",
    "daoist": "d ˈ W ɪ s t",
    "daoists": "d ˈ W ɪ s t s",
    "desmond": "d ˈ ɛ z m ə n d",
    "families": "f ˈ æ m ə l i z",
    "gautama": "ɡ ˈ W t ə m ə",
    "hierapolis": "h ˌ I ə ɹ ˈ æ p ə l ɪ s",
    "hobbes": "h ˈ ɑ b z",
    "immanuel": "ɪ m ˈ æ n j u ə l",
    "india's": "ˈ ɪ n d i ə z",
    "jeremy": "ʤ ˈ ɛ ɹ ə m i",
    "laozi": "l ˈ W d z ˌ ʌ",
    "neighbor's": "n ˈ A b ə ɹ z",
    "ngabantu": "ŋ ɡ ɑ b ˈ ɑ n t u",
    "ngumuntu": "ŋ ɡ u m ˈ u n t u",
    "nicomachean": "n ˌ ɪ k ə m ə k ˈ i ə n",
    "non": "n ˈ ɑ n",
    "one's": "w ˈ ʌ n z",
    "paul": "p ˈ ɔ l",
    "people's": "p ˈ i p ə l z",
    "person's": "p ˈ ɜ ɹ s ə n z",
    "philippa": "f ə l ˈ ɪ p ə",
    "pried": "p ɹ ˈ I d",
    "root": "ɹ ˈ u t",
    "rooted": "ɹ ˈ u ɾ ɪ d",
    "sartre": "s ˈ ɑ ɹ t ɹ ə",
    "siddhartha": "s ɪ d ˈ ɑ ɹ θ ə",
    "tighter": "t ˈ I ɾ ə ɹ",
    "umuntu": "u m ˈ u n t u",
    "un": "ˈ ʌ n",
    "zhuangzi": "ʤ w ˈ ɑ ŋ d z ˌ ʌ",
    "zhuangzi's": "ʤ w ˈ ɑ ŋ d z ˌ ʌ z",
}

VOICED_ENDS = set("bdgjlmnŋɹvwzʒʤaeiouɑɒæɔəɛɜɝɪʊʌyAOIWQ")
SIBILANT_ENDS = set("szʃʒʧʤ")


def _clean_text(text: str) -> str:
    """Normalize punctuation so every spoken word maps cleanly to the lexicon."""
    cleaned = text.replace("’", "'").replace("—", ", ").replace("–", ", ")
    # Remove single quotes used for quoting phrases ('faith') while keeping apostrophes (India's).
    cleaned = re.sub(r"(?<!\w)'|'(?!\w)", "", cleaned)
    return cleaned


def _derive_inflection(word: str, base_lex: dict[str, str]) -> str | None:
    low = word.lower()
    if low in CUSTOM_IPA:
        return CUSTOM_IPA[low]
    if low in base_lex:
        return base_lex[low]
    if low.endswith("'s") and low[:-2] in base_lex:
        stem = base_lex[low[:-2]]
        last = stem[-1]
        suffix = "ɪ z" if last in SIBILANT_ENDS else ("z" if last in VOICED_ENDS else "s")
        return f"{stem} {suffix}"
    if low.endswith("es") and low[:-1] in base_lex:
        stem = base_lex[low[:-1]]
        last = stem[-1]
        suffix = "ɪ z" if last in SIBILANT_ENDS else ("z" if last in VOICED_ENDS else "s")
        return f"{stem} {suffix}"
    if low.endswith("es") and low[:-2] in base_lex:
        stem = base_lex[low[:-2]]
        return f"{stem} ɪ z"
    if low.endswith("s") and low[:-1] in base_lex:
        stem = base_lex[low[:-1]]
        last = stem[-1]
        suffix = "ɪ z" if last in SIBILANT_ENDS else ("z" if last in VOICED_ENDS else "s")
        return f"{stem} {suffix}"
    if low.endswith("ed") and low[:-1] in base_lex:
        stem = base_lex[low[:-1]]
        last = stem[-1]
        suffix = "ɪ d" if last in ("t", "d") else ("d" if last in VOICED_ENDS else "t")
        return f"{stem} {suffix}"
    if low.endswith("ed") and low[:-2] in base_lex:
        stem = base_lex[low[:-2]]
        last = stem[-1]
        suffix = "ɪ d" if last in ("t", "d") else ("d" if last in VOICED_ENDS else "t")
        return f"{stem} {suffix}"
    if low.endswith("ing") and low[:-3] in base_lex:
        stem = base_lex[low[:-3]]
        return f"{stem} ɪ ŋ"
    return None


def build_lexicon(texts: list[str]) -> Path:
    base_lex: dict[str, str] = {}
    lines_out: list[str] = []
    for raw_line in BASE_LEXICON.read_text(encoding="utf-8").splitlines():
        clean_line = raw_line.replace("ᵊ", "ə")
        lines_out.append(clean_line)
        if " " in clean_line:
            word, phones = clean_line.split(" ", 1)
            base_lex.setdefault(word.lower(), phones)

    words_needed: set[str] = set()
    for text in texts:
        for token in re.findall(r"[A-Za-z][A-Za-z'-]*", _clean_text(text)):
            for part in token.split("-"):
                if part:
                    words_needed.add(part.lower())

    missing: list[str] = []
    for word in sorted(words_needed):
        if word in base_lex and word not in CUSTOM_IPA:
            continue
        derived = _derive_inflection(word, base_lex)
        if derived is None:
            missing.append(word)
        else:
            lines_out.append(f"{word} {derived}")
            lines_out.append(f"{word.capitalize()} {derived}")

    if missing:
        raise RuntimeError(f"Unmapped words missing phonemes: {missing}")

    MERGED_LEXICON.write_text("\n".join(lines_out) + "\n", encoding="utf-8")
    return MERGED_LEXICON


def _write_wav(path: Path, samples: list[float], sample_rate: int) -> None:
    import numpy as np

    arr = np.asarray(samples, dtype=np.float32)
    arr = np.clip(arr, -1.0, 1.0)
    pcm = (arr * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm.tobytes())


def main() -> None:
    import sherpa_onnx

    module_paths = sorted(CONTENT_DIR.glob("*.json"))
    modules = [(p, json.loads(p.read_text(encoding="utf-8"))) for p in module_paths]
    all_texts = [scene["text"] for _, mod in modules for scene in mod["core_steps"]]

    lexicon_path = build_lexicon(all_texts)
    cfg = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(MODEL_DIR / "model.onnx"),
                voices=str(MODEL_DIR / "voices.bin"),
                tokens=str(MODEL_DIR / "tokens.txt"),
                lexicon=str(lexicon_path),
            ),
            num_threads=4,
        )
    )
    tts = sherpa_onnx.OfflineTts(cfg)

    count = 0
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        for json_path, mod in modules:
            mod_dir = AUDIO_OUT / mod["id"]
            mod_dir.mkdir(parents=True, exist_ok=True)
            changed = False

            for scene in mod["core_steps"]:
                filename = f"{scene['id']}.ogg"
                out_ogg = mod_dir / filename
                spoken = _clean_text(scene["text"])
                audio = tts.generate(spoken, sid=3, speed=0.94)
                if not audio.samples:
                    raise RuntimeError(f"Empty synthesis for {mod['id']}/{scene['id']}")

                wav_path = tmp / f"{mod['id']}_{scene['id']}.wav"
                _write_wav(wav_path, audio.samples, audio.sample_rate)

                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(wav_path),
                        "-af",
                        "highpass=f=75,aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.04,areverse,afade=t=in:d=0.06,areverse",
                        "-c:a",
                        "libopus",
                        "-b:a",
                        "64k",
                        str(out_ogg),
                    ],
                    check=True,
                )
                if out_ogg.stat().st_size < 10_000:
                    raise RuntimeError(f"Generated audio too small ({out_ogg.stat().st_size} bytes): {out_ogg}")

                if scene.get("audio") != filename:
                    scene["audio"] = filename
                    changed = True
                count += 1
                print(f"[{count:02d}] {out_ogg.relative_to(ROOT)} ({out_ogg.stat().st_size // 1024} KB)")

            if changed:
                json_path.write_text(json.dumps(mod, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Generated {count} mastered OGG narration files cleanly.")


if __name__ == "__main__":
    main()
