"""Generate studio-normalized English and Hindi .ogg narration tracks for TarkaStage.

Uses Apache-2.0 sherpa-onnx + Kokoro models cached under .narration/models/
(kokoro-en-v0_19 for English, kokoro-multi-lang-v1_0 for Hindi) and masters each
clip with FFmpeg EBU R128 loudness normalization (-16 LUFS) into
static/audio/<lang>/<module_id>/<scene_id>.ogg.

Run using the narration virtualenv:
    .narration\\.venv\\Scripts\\python.exe scripts/generate_narration.py --lang hi
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import tempfile
import unicodedata
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content" / "modules"
AUDIO_ROOT = ROOT / "static" / "audio"
EN_MODEL_DIR = ROOT / ".narration" / "models" / "kokoro-en-v0_19"
HI_MODEL_DIR = ROOT / ".narration" / "models" / "kokoro-multi-lang-v1_0"
BASE_LEXICON = EN_MODEL_DIR / "lexicon-us-en.txt"
MERGED_EN_LEXICON = EN_MODEL_DIR / "lexicon-tarkastage.txt"
HI_LEXICON = HI_MODEL_DIR / "lexicon-tarkastage-hi.txt"

# Explicit Misaki IPA pronunciations for proper names and non-dictionary philosophy terms.
CUSTOM_IPA: dict[str, str] = {
    "adi": "ˈ ɑ d i",
    "amor": "ɑ m ˈ ɔ ɹ",
    "anicca": "ʌ n ˈ i ʧ ə",
    "apelles": "ə p ˈ ɛ l i z",
    "aquinas": "ə k w ˈ I n ə s",
    "aristotle's": "ˈ ɛ ɹ ə s t ɑ ɾ ə l z",
    "ataraxia": "ˌ æ ɾ ə ɹ ˈ æ k s i ə",
    "beauvoir": "b O v w ˈ ɑ ɹ",
    "bentham": "b ˈ ɛ n θ ə m",
    "bertrand": "b ˈ ɜ ɹ t ɹ ə n d",
    "bhagavad": "b ˈ ʌ ɡ ə v ə d",
    "billiard": "b ˈ ɪ l j ə ɹ d",
    "carries": "k ˈ ɛ ɹ i z",
    "centuries": "s ˈ ɛ n ʧ ə ɹ i z",
    "charvaka": "ʧ ɑ ɹ v ˈ ɑ k ə",
    "cities": "s ˈ ɪ ɾ i z",
    "daoist": "d ˈ W ɪ s t",
    "daoists": "d ˈ W ɪ s t s",
    "de": "d ə",
    "desmond": "d ˈ ɛ z m ə n d",
    "empiricus": "ɛ m p ˈ ɪ ɹ ɪ k ə s",
    "epoche": "ɛ p ə k ˈ A",
    "families": "f ˈ æ m ə l i z",
    "fati": "f ˈ ɑ ɾ i",
    "friedrich": "f ɹ ˈ i d ɹ ɪ k",
    "galaxies": "ɡ ˈ æ l ə k s i z",
    "anekantavada": "ʌ n ˌ A k ɑ n t ə v ˈ ɑ d ə",
    "carvaka": "ʧ ɑ ɹ v ˈ ɑ k ə",
    "gautama": "ɡ ˈ W t ə m ə",
    "ghazali": "ɡ ə z ˈ ɑ l i",
    "hatata": "h ˈ ʌ t ɑ t ə",
    "hierapolis": "h ˌ I ə ɹ ˈ æ p ə l ɪ s",
    "hobbes": "h ˈ ɑ b z",
    "hume": "h j ˈ u m",
    "husserl": "h ˈ ʊ s ɜ ɹ l",
    "huxley": "h ˈ ʌ k s l i",
    "ibn": "ˈ ɪ b ə n",
    "immanuel": "ɪ m ˈ æ n j u ə l",
    "india's": "ˈ ɪ n d i ə z",
    "isostheneia": "ˌ I s ɑ s θ ə n ˈ A ə",
    "jeremy": "ʤ ˈ ɛ ɹ ə m i",
    "laozi": "l ˈ W d z ˌ ʌ",
    "liberties": "l ˈ ɪ b ə ɹ ɾ i z",
    "locke": "l ˈ ɑ k",
    "luxuries": "l ˈ ʌ ɡ ʒ ə ɹ i z",
    "mahavira": "m ˌ ʌ h ɑ v ˈ i ɹ ə",
    "nagarjuna": "n ˌ ɑ ɡ ɑ ɹ ʤ ˈ u n ə",
    "necessities": "n ə s ˈ ɛ s ə ɾ i z",
    "neighbor's": "n ˈ A b ə ɹ z",
    "ngabantu": "ŋ ɡ ɑ b ˈ ɑ n t u",
    "ngumuntu": "ŋ ɡ u m ˈ u n t u",
    "nicomachean": "n ˌ ɪ k ə m ə k ˈ i ə n",
    "non": "n ˈ ɑ n",
    "one's": "w ˈ ʌ n z",
    "paul": "p ˈ ɔ l",
    "peirce": "p ˈ ɜ ɹ s",
    "people's": "p ˈ i p ə l z",
    "person's": "p ˈ ɜ ɹ s ə n z",
    "philippa": "f ə l ˈ ɪ p ə",
    "pried": "p ɹ ˈ I d",
    "ramanuja": "ɹ ˈ ɑ m ɑ n ʊ ʤ ə",
    "rawls": "ɹ ˈ ɔ l z",
    "rene": "ɹ ə n ˈ A",
    "root": "ɹ ˈ u t",
    "rooted": "ɹ ˈ u ɾ ɪ d",
    "russell": "ɹ ˈ ʌ s ə l",
    "sartre": "s ˈ ɑ ɹ t ɹ ə",
    "shankara": "ʃ ˈ ʌ ŋ k ə ɹ ə",
    "siddhartha": "s ɪ d ˈ ɑ ɹ θ ə",
    "simone": "s ɪ m ˈ O n",
    "sina": "s ˈ i n ɑ",
    "skeptikos": "s k ˈ ɛ p t ɪ k O s",
    "spinoza": "s p ɪ n ˈ O z ə",
    "theories": "θ ˈ i ə ɹ i z",
    "tighter": "t ˈ I ɾ ə ɹ",
    "trophies": "t ɹ ˈ O f i z",
    "umuntu": "u m ˈ u n t u",
    "un": "ˈ ʌ n",
    "unborrowed": "ʌ n b ˈ ɑ ɹ O d",
    "vedantin": "v A d ˈ ɑ n t ɪ n",
    "yacob": "j ɑ k ˈ O b",
    "zera": "z ˈ ɛ ɹ ə",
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

    MERGED_EN_LEXICON.write_text("\n".join(lines_out) + "\n", encoding="utf-8")
    return MERGED_EN_LEXICON


HI_CONSONANTS: dict[str, str] = {
    "क": "k",
    "ख": "kʰ",
    "ग": "ɡ",
    "घ": "ɡʰ",
    "ङ": "ŋ",
    "च": "ʧ",
    "छ": "ʧʰ",
    "ज": "ʤ",
    "झ": "ʤʰ",
    "ञ": "ɲ",
    "ट": "ʈ",
    "ठ": "ʈʰ",
    "ड": "ɖ",
    "ढ": "ɖʰ",
    "ण": "ɳ",
    "त": "t",
    "थ": "tʰ",
    "द": "d",
    "ध": "dʰ",
    "न": "n",
    "प": "p",
    "फ": "pʰ",
    "ब": "b",
    "भ": "bʰ",
    "म": "m",
    "य": "j",
    "र": "ɾ",
    "ल": "l",
    "व": "ʋ",
    "श": "ʃ",
    "ष": "ʂ",
    "स": "s",
    "ह": "h",
    "\u0958": "q",
    "\u0959": "x",
    "\u095a": "ɣ",
    "\u095b": "z",
    "\u095c": "ɽ",
    "\u095d": "ɽʰ",
    "\u095e": "f",
    "\u095f": "j",
}
HI_NUKTA_MAP: dict[str, str] = {
    "क": "q",
    "ख": "x",
    "ग": "ɣ",
    "ज": "z",
    "ड": "ɽ",
    "ढ": "ɽʰ",
    "फ": "f",
    "य": "j",
}
HI_INDEP_VOWELS: dict[str, str] = {
    "अ": "ə",
    "आ": "ɑː",
    "इ": "ɪ",
    "ई": "iː",
    "उ": "ʊ",
    "ऊ": "uː",
    "ऋ": "ɾɪ",
    "ए": "eː",
    "ऐ": "ɛː",
    "ओ": "oː",
    "औ": "ɔː",
    "ऑ": "ɔː",
    "ऍ": "ɛː",
}
HI_MATRAS: dict[str, str] = {
    "ा": "ɑː",
    "ि": "ɪ",
    "ी": "iː",
    "ु": "ʊ",
    "ू": "uː",
    "ृ": "ɾɪ",
    "े": "eː",
    "ै": "ɛː",
    "ो": "oː",
    "ौ": "ɔː",
    "ॉ": "ɔː",
    "ॅ": "ɛː",
}
HI_NASAL_BY_PLACE: dict[str, str] = {
    "क": "ŋ",
    "ख": "ŋ",
    "ग": "ŋ",
    "घ": "ŋ",
    "च": "ɲ",
    "छ": "ɲ",
    "ज": "ɲ",
    "झ": "ɲ",
    "ट": "ɳ",
    "ठ": "ɳ",
    "ड": "ɳ",
    "ढ": "ɳ",
    "ण": "ɳ",
    "त": "n",
    "थ": "n",
    "द": "n",
    "ध": "n",
    "न": "n",
    "प": "m",
    "फ": "m",
    "ब": "m",
    "भ": "m",
    "म": "m",
}
HI_HALANT = "्"
HI_NUKTA = "़"
HI_ANUSVARA = "ं"
HI_CHANDRA = "ँ"
HI_VISARGA = "ः"
DEVANAGARI_WORD_RE = re.compile(r"[\u0900-\u0963\u0966-\u097F]+")


def _clean_hindi_text(text: str) -> str:
    """Normalize Hindi punctuation so words match the Devanagari lexicon cleanly."""
    cleaned = text.replace("’", "").replace("‘", "").replace("—", ", ").replace("–", ", ")
    cleaned = cleaned.replace("-", " ").replace("।", ".").replace("॥", ".")
    cleaned = re.sub(r"(?<!\w)'|'(?!\w)", "", cleaned)
    return cleaned


def _hindi_word_to_ipa(word: str) -> str:
    """Convert a normalized Hindi Devanagari word to space-separated Kokoro IPA tokens."""
    w = unicodedata.normalize("NFC", word)
    # Tokenize into (kind, value, base_char) entries: C=consonant, V=vowel, M=matra, H=halant, N=nasal, S=visarga.
    tokens: list[tuple[str, str, str]] = []
    i = 0
    while i < len(w):
        ch = w[i]
        if i + 1 < len(w) and w[i + 1] == HI_NUKTA and ch in HI_NUKTA_MAP:
            tokens.append(("C", HI_NUKTA_MAP[ch], ch))
            i += 2
        elif ch in HI_CONSONANTS:
            tokens.append(("C", HI_CONSONANTS[ch], ch))
            i += 1
        elif ch in HI_INDEP_VOWELS:
            tokens.append(("V", HI_INDEP_VOWELS[ch], ch))
            i += 1
        elif ch in HI_MATRAS:
            tokens.append(("M", HI_MATRAS[ch], ch))
            i += 1
        elif ch == HI_HALANT:
            tokens.append(("H", "", ch))
            i += 1
        elif ch in (HI_ANUSVARA, HI_CHANDRA):
            tokens.append(("N", "", ch))
            i += 1
        elif ch == HI_VISARGA:
            tokens.append(("S", "h", ch))
            i += 1
        else:
            i += 1

    # Expand common conjuncts (क्ष, त्र, ज्ञ, श्र) after halant tokenization.
    expanded: list[tuple[str, str, str]] = []
    idx = 0
    while idx < len(tokens):
        if (
            idx + 2 < len(tokens)
            and tokens[idx][0] == "C"
            and tokens[idx + 1][0] == "H"
            and tokens[idx + 2][0] == "C"
        ):
            c1, c2 = tokens[idx][2], tokens[idx + 2][2]
            if (c1, c2) == ("ज", "ञ"):
                expanded.extend([("C", "ɡ", c1), ("H", "", HI_HALANT), ("C", "j", c2)])
                idx += 3
                continue
            if (c1, c2) == ("क", "ष"):
                expanded.extend([("C", "k", c1), ("H", "", HI_HALANT), ("C", "ʂ", c2)])
                idx += 3
                continue
        expanded.append(tokens[idx])
        idx += 1

    out: list[str] = []
    n = len(expanded)
    for j, (kind, val, _base) in enumerate(expanded):
        nxt = expanded[j + 1] if j + 1 < n else None
        if kind == "V":
            out.append(val)
        elif kind == "C":
            out.append(val)
            if nxt and nxt[0] in ("H", "M"):
                continue
            is_final = (j == n - 1) or (j == n - 2 and nxt is not None and nxt[0] == "N")
            prev_halant = j >= 2 and expanded[j - 1][0] == "H"
            # Medial schwa deletion: drop inherent schwa before an open syllable carrying a full vowel,
            # except before retroflex flap ड़/ढ़ where keeping light schwa preserves clarity.
            medial_drop = (
                not is_final
                and not prev_halant
                and j >= 1
                and expanded[j - 1][0] in ("C", "V", "M")
                and j + 2 < n
                and expanded[j + 1][0] == "C"
                and expanded[j + 1][2] not in ("ड", "ढ", "\u095c", "\u095d")
                and expanded[j + 2][0] == "M"
            )
            if not is_final and not medial_drop:
                out.append("ə")
            elif is_final and prev_halant and j >= 3 and expanded[j - 2][2] != "र":
                # Keep light final schwa only after non-rhotic clusters; drop for र्क etc.
                out.append("ə")
        elif kind == "M":
            out.append(val)
        elif kind == "N":
            if nxt and nxt[0] == "C" and nxt[2] in HI_NASAL_BY_PLACE and _base == HI_ANUSVARA:
                out.append(HI_NASAL_BY_PLACE[nxt[2]])
            else:
                out.append("̃")
        elif kind == "S":
            out.append(val)

    return " ".join(list("".join(out)))


def build_hindi_lexicon(texts: list[str]) -> Path:
    words_needed: set[str] = set()
    for text in texts:
        for word in DEVANAGARI_WORD_RE.findall(_clean_hindi_text(text)):
            words_needed.add(word)
    lines = [f"{word} {_hindi_word_to_ipa(word)}" for word in sorted(words_needed)]
    HI_LEXICON.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return HI_LEXICON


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


def _probe_duration(audio_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        text=True,
    ).strip()
    return float(out)


def _split_keeping_ws(text: str, boundary_re: re.Pattern[str]) -> list[str]:
    parts: list[str] = []
    start = 0
    for match in boundary_re.finditer(text):
        end = match.end()
        parts.append(text[start:end])
        start = end
    if start < len(text):
        parts.append(text[start:])
    return [p for p in parts if p]


def split_spoken_cues(text: str) -> list[str]:
    """Split scene prose into natural spoken phrases while preserving exact text join."""
    sentence_break = re.compile(r"[.!?।]+[\"'”’)]*\s+")
    clause_break = re.compile(r"[,:;—–]+\s+|\s+[—–]\s+")

    phrases: list[str] = []
    for full_sent in _split_keeping_ws(text, sentence_break):
        if len(full_sent) < 48:
            phrases.append(full_sent)
            continue

        clauses = _split_keeping_ws(full_sent, clause_break)
        if len(clauses) <= 1:
            phrases.append(full_sent)
            continue

        merged: list[str] = []
        for piece in clauses:
            word_count = len(piece.strip().split())
            if merged and (word_count < 3 or len(merged[-1].strip().split()) < 3):
                merged[-1] += piece
            else:
                merged.append(piece)

        if len(merged) > 1 and len(merged[-1].strip().split()) < 3:
            merged[-2] += merged[-1]
            merged.pop()
        phrases.extend(merged)

    return phrases if "".join(phrases) == text and phrases else [text]


def _trim_speech_edges(samples: list[float], sample_rate: int):
    import numpy as np

    arr = np.asarray(samples, dtype=np.float32)
    mask = np.abs(arr) > 0.008
    if not np.any(mask):
        return arr
    pad = int(0.02 * sample_rate)
    first = max(0, int(np.argmax(mask)) - pad)
    last = min(len(arr), int(len(arr) - 1 - np.argmax(mask[::-1])) + pad)
    return arr[first:last]


def _synthesize_cued_scene(
    tts,
    raw_text: str,
    cleaner,
    sid: int,
    wav_path: Path,
    out_ogg: Path,
    label: str,
) -> list[dict[str, object]]:
    import numpy as np

    cues_text = split_spoken_cues(raw_text)
    chunks: list[tuple[str, np.ndarray, float]] = []
    sample_rate = 24000

    for cue_text in cues_text:
        spoken = cleaner(cue_text.strip())
        audio = tts.generate(spoken, sid=sid, speed=0.94)
        if not audio.samples:
            raise RuntimeError(f"Empty synthesis for {label} cue: {cue_text!r}")
        sample_rate = audio.sample_rate
        trimmed = _trim_speech_edges(audio.samples, sample_rate)
        stripped = cue_text.rstrip()
        ends_sentence = bool(stripped) and stripped[-1] in ".!?।"
        pause_sec = 0.22 if ends_sentence else 0.11
        chunks.append((cue_text, trimmed, pause_sec))

    stitched: list[np.ndarray] = []
    spans: list[tuple[str, float, float]] = []
    cursor_sec = 0.0
    for idx, (cue_text, arr, pause_sec) in enumerate(chunks):
        dur_sec = len(arr) / float(sample_rate)
        start_sec = cursor_sec
        end_sec = cursor_sec + dur_sec
        stitched.append(arr)
        spans.append((cue_text, start_sec, end_sec))
        cursor_sec = end_sec
        if idx < len(chunks) - 1:
            gap_samples = int(round(pause_sec * sample_rate))
            stitched.append(np.zeros(gap_samples, dtype=np.float32))
            cursor_sec += gap_samples / float(sample_rate)

    combined = np.concatenate(stitched) if stitched else np.zeros(sample_rate, dtype=np.float32)
    _write_wav(wav_path, combined, sample_rate)
    _master_ogg(wav_path, out_ogg)

    wav_total = max(0.05, len(combined) / float(sample_rate))
    ogg_total = _probe_duration(out_ogg)
    scale = ogg_total / wav_total

    cues_out: list[dict[str, object]] = []
    for idx, (cue_text, start_s, end_s) in enumerate(spans):
        scaled_start = round(start_s * scale, 3)
        # Keep the last cue extending cleanly through the end of speech.
        scaled_end = round((end_s * scale) if idx < len(spans) - 1 else ogg_total, 3)
        if scaled_end <= scaled_start:
            scaled_end = round(scaled_start + 0.05, 3)
        cues_out.append({"text": cue_text, "start": scaled_start, "end": scaled_end})
    return cues_out


def _master_ogg(wav_path: Path, out_ogg: Path) -> None:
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


def generate_english(modules: list[tuple[Path, dict]], skip_existing: bool = False) -> int:
    import sherpa_onnx

    all_texts = [scene["text"] for _, mod in modules for scene in mod["core_steps"]]
    lexicon_path = build_lexicon(all_texts)
    cfg = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(EN_MODEL_DIR / "model.onnx"),
                voices=str(EN_MODEL_DIR / "voices.bin"),
                tokens=str(EN_MODEL_DIR / "tokens.txt"),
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
            mod_dir = AUDIO_ROOT / "en" / mod["id"]
            mod_dir.mkdir(parents=True, exist_ok=True)
            changed = False

            for scene in mod["core_steps"]:
                filename = f"{scene['id']}.ogg"
                out_ogg = mod_dir / filename
                if (
                    skip_existing
                    and out_ogg.is_file()
                    and out_ogg.stat().st_size >= 10_000
                    and scene.get("cues")
                ):
                    if scene.get("audio") != filename:
                        scene["audio"] = filename
                        changed = True
                    continue
                wav_path = tmp / f"en_{mod['id']}_{scene['id']}.wav"
                cues = _synthesize_cued_scene(
                    tts,
                    scene["text"],
                    _clean_text,
                    sid=3,
                    wav_path=wav_path,
                    out_ogg=out_ogg,
                    label=f"en/{mod['id']}/{scene['id']}",
                )

                if scene.get("audio") != filename or scene.get("cues") != cues:
                    scene["audio"] = filename
                    scene["cues"] = cues
                    changed = True
                count += 1
                print(
                    f"[en {count:02d}] {out_ogg.relative_to(ROOT)} "
                    f"({out_ogg.stat().st_size // 1024} KB, {len(cues)} cues)"
                )

            if changed:
                json_path.write_text(json.dumps(mod, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return count


def generate_hindi(modules: list[tuple[Path, dict]], sid: int = 33, skip_existing: bool = False) -> int:
    import sherpa_onnx

    hindi_modules = [
        (p, mod) for p, mod in modules if "hi" in mod.get("translations", {})
    ]
    all_texts = [
        scene["text"]
        for _, mod in hindi_modules
        for scene in mod["translations"]["hi"]["core_steps"].values()
    ]
    lexicon_path = build_hindi_lexicon(all_texts)
    cfg = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(HI_MODEL_DIR / "model.onnx"),
                voices=str(HI_MODEL_DIR / "voices.bin"),
                tokens=str(HI_MODEL_DIR / "tokens.txt"),
                lexicon=str(lexicon_path),
                data_dir=str(HI_MODEL_DIR / "espeak-ng-data"),
                lang="hi",
            ),
            num_threads=4,
        )
    )
    tts = sherpa_onnx.OfflineTts(cfg)

    count = 0
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        for json_path, mod in hindi_modules:
            mod_dir = AUDIO_ROOT / "hi" / mod["id"]
            mod_dir.mkdir(parents=True, exist_ok=True)
            changed = False
            hi_steps = mod["translations"]["hi"]["core_steps"]

            for scene in mod["core_steps"]:
                scene_id = scene["id"]
                hi_scene = hi_steps[scene_id]
                filename = f"{scene_id}.ogg"
                out_ogg = mod_dir / filename
                if (
                    skip_existing
                    and out_ogg.is_file()
                    and out_ogg.stat().st_size >= 10_000
                    and hi_scene.get("cues")
                ):
                    if hi_scene.get("audio") != filename:
                        hi_scene["audio"] = filename
                        changed = True
                    continue

                wav_path = tmp / f"hi_{mod['id']}_{scene_id}.wav"
                cues = _synthesize_cued_scene(
                    tts,
                    hi_scene["text"],
                    _clean_hindi_text,
                    sid=sid,
                    wav_path=wav_path,
                    out_ogg=out_ogg,
                    label=f"hi/{mod['id']}/{scene_id}",
                )

                if hi_scene.get("audio") != filename or hi_scene.get("cues") != cues:
                    hi_scene["audio"] = filename
                    hi_scene["cues"] = cues
                    changed = True
                count += 1
                print(
                    f"[hi {count:02d}] {out_ogg.relative_to(ROOT)} "
                    f"({out_ogg.stat().st_size // 1024} KB, {len(cues)} cues)"
                )

            if changed:
                json_path.write_text(json.dumps(mod, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return count


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate mastered narration tracks.")
    parser.add_argument("--lang", choices=["en", "hi", "all"], default="en")
    parser.add_argument("--hi-sid", type=int, default=33, help="Kokoro speaker ID for Hindi (31=hf_alpha, 33=hm_omega)")
    parser.add_argument("--skip-existing", action="store_true", help="Skip clips that already exist on disk")
    args = parser.parse_args()

    module_paths = sorted(CONTENT_DIR.glob("*.json"))
    modules = [(p, json.loads(p.read_text(encoding="utf-8"))) for p in module_paths]

    total = 0
    if args.lang in ("en", "all"):
        total += generate_english(modules, skip_existing=args.skip_existing)
    if args.lang in ("hi", "all"):
        total += generate_hindi(modules, sid=args.hi_sid, skip_existing=args.skip_existing)
    print(f"Generated {total} mastered OGG narration files cleanly.")


if __name__ == "__main__":
    main()
