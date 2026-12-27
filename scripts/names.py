#!/usr/bin/env python3
"""Name pronunciation tools for cartoon-3d-short narration.

Mythic names are the words a voice model is most likely to say wrongly, and the
words viewers notice first. This script keeps every name on one researched
pronunciation from script to final audio.

Subcommands (run from the project root):

  prep <voice/script.json>
      Finds every name in the narration, stops on names missing from the
      lexicon, and writes each segment's `say` so that a name is spelled the
      same way every time it is spoken. No models needed.

  respell <Name> [candidate ...]
      Ranks spoken forms for a name by how an English text reader (espeak-ng)
      would say them, against the lexicon IPA. A quick filter before calibrate.
      Needs espeak-ng on PATH.

  calibrate <voice/script.json> <reference-audio> [--takes 4]
      For each name in the script, generates short takes of each spoken form
      with the reference voice (Chatterbox-Turbo) and keeps the form the voice
      says correctly most often. Writes voice/names.json and the takes to
      voice/name_takes/ for listening. Needs chatterbox-tts and transformers.

  check <voice/script.json> [--fix]
      After `node scripts/voice.mjs`, cuts every spoken name out of voice.wav
      using words.json, recognises its phonemes and compares them with the
      lexicon IPA and with the other takes of the same name. Writes
      voice/names_report.md with a listening list. --fix gives every failing
      segment a new seed so the next voice.mjs run regenerates only those
      segments. Exits 1 while any name fails. Needs transformers.

The lexicon is <skill>/references/pronunciations.json. It is found by walking
up from the script folder to .agents/skills/cartoon-3d-short/, or pass
--lexicon PATH.
"""
from __future__ import annotations

import argparse
import difflib
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

SKILL_LEXICON = Path(".agents/skills/cartoon-3d-short/references/pronunciations.json")
PHONEME_MODEL = "facebook/wav2vec2-lv-60-espeak-cv-ft"
CARRIER = "This is the story of {form}."

# --------------------------------------------------------------------------
# Lexicon
# --------------------------------------------------------------------------


@dataclass
class Entry:
    name: str
    ipa: str
    accept: list[str] = field(default_factory=list)
    say: list[str] = field(default_factory=list)
    source: str = ""

    @property
    def targets(self) -> list[str]:
        return [self.ipa, *self.accept]


@dataclass
class Lexicon:
    entries: dict[str, Entry]
    known_ok: set[str]

    @classmethod
    def load(cls, path: Path) -> "Lexicon":
        data = json.loads(path.read_text(encoding="utf-8"))
        entries = {}
        for name, raw in data["names"].items():
            if not raw.get("ipa") or not raw.get("source"):
                raise ValueError(f"Lexicon entry {name!r} needs both 'ipa' and 'source'.")
            say = raw.get("say") or [name]
            if say[0] != name:
                say = [name, *[s for s in say if s != name]]
            entries[name] = Entry(name, raw["ipa"], list(raw.get("accept", [])), say, raw["source"])
        return cls(entries, {w.lower() for w in data.get("known_ok", [])})

    def lookup(self, word: str) -> Entry | None:
        base = strip_possessive(word)
        if base in self.entries:
            return self.entries[base]
        lowered = {k.lower(): v for k, v in self.entries.items()}
        return lowered.get(base.lower())


def find_lexicon(script_path: Path, explicit: str | None) -> Path:
    if explicit:
        return Path(explicit)
    for folder in [script_path.resolve().parent, *script_path.resolve().parents]:
        candidate = folder / SKILL_LEXICON
        if candidate.is_file():
            return candidate
    here = Path(__file__).resolve().parent
    for candidate in (here.parent.parent / "references/pronunciations.json",
                      here.parent / "references/pronunciations.json"):
        if candidate.is_file():
            return candidate
    raise FileNotFoundError("pronunciations.json not found; pass --lexicon PATH.")


def read_project(voice_dir: Path) -> dict:
    """voice/names.json: spoken forms chosen by `calibrate`, plus an optional
    "_known_ok" list of capitalised ordinary words for this one script."""
    path = voice_dir / "names.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def load_choices(voice_dir: Path) -> dict[str, str]:
    data = read_project(voice_dir)
    return {name: info["say"] for name, info in data.items()
            if not name.startswith("_") and isinstance(info, dict) and info.get("say")}


def load_lexicon(script_path: Path, explicit: str | None) -> Lexicon:
    lexicon = Lexicon.load(find_lexicon(script_path, explicit))
    lexicon.known_ok |= {w.lower() for w in read_project(script_path.parent).get("_known_ok", [])}
    return lexicon


# --------------------------------------------------------------------------
# Finding names in text
# --------------------------------------------------------------------------

# Ordinary words that often start a sentence; anything else capitalised at a
# sentence start is reported as a possible name.
COMMON_STARTERS = set("""
a an the and but or so yet then now when while once after before because if as
he she it they we you i his her its their our your my this that these those
there here what who why how where which one two three no not all every each some
in on at by for from with without into over under up down out of to until
first next soon finally meanwhile still just even only also later instead
""".split())

WORD_RE = re.compile(r"[A-Za-zÀ-ɏ]+(?:['’][A-Za-z]+)?(?:-[A-Za-zÀ-ɏ]+)*")
SENTENCE_END = re.compile(r"[.!?]\s*$")


def strip_possessive(word: str) -> str:
    return re.sub(r"['’]s?$", "", word)


@dataclass
class Mention:
    segment: int
    word: str
    entry: Entry | None
    sentence_start: bool


def scan_segment(text: str, segment: int, lexicon: Lexicon) -> list[Mention]:
    mentions = []
    lowercase_words = {m.group(0) for m in WORD_RE.finditer(text) if m.group(0).islower()}
    for match in WORD_RE.finditer(text):
        word = match.group(0)
        prefix = text[: match.start()]
        sentence_start = not prefix.strip() or bool(SENTENCE_END.search(prefix))
        entry = lexicon.lookup(word)
        plain = strip_possessive(word).lower()
        ordinary = plain in lexicon.known_ok or (
            sentence_start and (plain in COMMON_STARTERS or word.lower() in lowercase_words))
        if entry or (word[0].isupper() and not ordinary):
            mentions.append(Mention(segment, word, entry, sentence_start))
    return mentions


def scan_script(segments: list[dict], lexicon: Lexicon) -> tuple[list[Mention], list[str], list[str]]:
    """Returns (known mentions, errors for unknown names, warnings)."""
    known, errors, starters = [], [], []
    for index, segment in enumerate(segments):
        for mention in scan_segment(segment["text"], index, lexicon):
            if mention.entry:
                known.append(mention)
            elif mention.sentence_start:
                if mention.word not in starters:
                    starters.append(mention.word)
            else:
                errors.append(
                    f"segment {index + 1}: unknown name '{mention.word}'. Look up its English pronunciation "
                    "(dictionary or Wikipedia IPA), add it to pronunciations.json with the source URL, "
                    "or add the word to \"_known_ok\" in voice/names.json if any English reader says it right.")
    warnings = []
    if starters:
        warnings.append("not checked because they start a sentence (make sure none is a name): " + ", ".join(starters))
    return known, errors, warnings


# --------------------------------------------------------------------------
# Building `say`
# --------------------------------------------------------------------------


def form_pattern(entry: Entry) -> re.Pattern:
    forms = sorted({entry.name, *entry.say}, key=len, reverse=True)
    alternation = "|".join(re.escape(f) for f in forms)
    return re.compile(rf"(?<![\w-])({alternation})(['’]s?)?(?![\w-])", re.IGNORECASE)


def build_say(segment: dict, entries: list[Entry], choices: dict[str, str],
              from_text: bool = False) -> tuple[str, list[str]]:
    """Rewrites every form of each name in the segment to its one chosen form."""
    base = segment["text"] if from_text else (segment.get("say") or segment["text"])
    problems = []
    for entry in entries:
        chosen = choices.get(entry.name, entry.say[0])
        pattern = form_pattern(entry)
        if not pattern.search(base):
            problems.append(f"'say' does not contain {entry.name} or any known spoken form of it")
            continue
        base = pattern.sub(lambda m: chosen + (m.group(2) or ""), base)
    return base, problems


def effective_seed(segment: dict) -> int:
    """Same rule as voice_reference.py: an explicit seed, else one derived from the text."""
    if isinstance(segment.get("seed"), int):
        return segment["seed"]
    digest = hashlib.sha256(segment["text"].strip().encode("utf-8")).hexdigest()
    return int(digest[:8], 16)


def cmd_prep(args: argparse.Namespace) -> int:
    script_path = Path(args.script)
    script = json.loads(script_path.read_text(encoding="utf-8"))
    segments = script["segments"]
    lexicon = load_lexicon(script_path, args.lexicon)
    choices = load_choices(script_path.parent)
    known, errors, warnings = scan_script(segments, lexicon)
    for warning in warnings:
        print("warning:", warning)
    if errors:
        for error in errors:
            print("error:", error)
        print("\nNo changes written. Research the names above first; never guess a pronunciation.")
        return 1

    by_segment: dict[int, list[Entry]] = {}
    for mention in known:
        by_segment.setdefault(mention.segment, [])
        if mention.entry and mention.entry not in by_segment[mention.segment]:
            by_segment[mention.segment].append(mention.entry)

    problems, dropped = [], []
    new_segments = []
    for index, segment in enumerate(segments):
        segment = dict(segment)
        entries = by_segment.get(index, [])
        if entries:
            say, issues = build_say(segment, entries, choices, args.from_text)
            if args.from_text and segment.get("say"):
                dropped.append(f"segment {index + 1}: old say \"{segment['say']}\"")
            problems += [f"segment {index + 1}: {issue}" for issue in issues]
            if say.strip() == segment["text"].strip():
                segment.pop("say", None)
            else:
                segment["say"] = say
        new_segments.append(segment)
    if problems:
        for problem in problems:
            print("error:", problem)
        print("\nNo changes written. Fix or delete those hand-written 'say' lines, or run prep "
              "--from-text to rebuild every 'say' from 'text', and run prep again.")
        return 1
    if dropped:
        print("Rebuilt from text; check that these old lines held no other respelling (numbers, rare words):")
        print("\n".join("  " + d for d in dropped))

    script["segments"] = new_segments
    backup = script_path.with_suffix(".json.bak")
    if not backup.exists():
        shutil.copyfile(script_path, backup)
    script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"{'Name':<16}{'Spoken as':<24}{'IPA':<18}Segments")
    names: dict[str, list[int]] = {}
    for mention in known:
        if mention.entry:
            names.setdefault(mention.entry.name, []).append(mention.segment + 1)
    for name, segs in names.items():
        entry = lexicon.entries[name]
        spoken = choices.get(name, entry.say[0])
        print(f"{name:<16}{spoken:<24}{'/' + entry.ipa + '/':<18}{', '.join(map(str, segs))}")
    print(f"\nWrote {script_path}. Every name now has one spoken form.")
    return 0


# --------------------------------------------------------------------------
# Phonemes and scoring
# --------------------------------------------------------------------------

STRIP_CHARS = "/[]ˑ.‿͡ -̩̯"
MULTI = ["tʃ", "dʒ", "aɪ", "aʊ", "eɪ", "oʊ", "əʊ", "ɔɪ", "ɪə", "ɛə", "ʊə", "ɚ", "ɝ"]
NORMALISE = {
    "ɹ": "r", "ɾ": "t", "ɫ": "l", "ʌ": "ə", "ɐ": "ə", "ᵻ": "ɪ", "ɵ": "oʊ",
    "əʊ": "oʊ", "ɒ": "ɑ", "ɪə": "ɪ", "ɛə": "ɛ", "ʊə": "ʊ", "e": "ɛ", "o": "oʊ",
    "a": "æ", "ɜ": "ə", "ɚ": "ə", "ɝ": "ə", "g": "ɡ", "x": "k",
}
VOWELS = {"i", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "oʊ", "ʊ", "u", "ə", "aɪ", "aʊ", "ɔɪ"}
# Vowels that sound alike enough to pass in the stressed syllable.
STRESSED_CLOSE = [{"ɑ", "ɔ"}, {"ɛ", "æ"}, {"ʊ", "u"}]
# Wider families used for unstressed vowels, which English reduces freely.
UNSTRESSED_CLASS = [{"i", "ɪ", "eɪ"}, {"ɛ", "æ", "eɪ"}, {"ɑ", "ɔ", "æ"}, {"oʊ", "ʊ", "u", "ɔ"}]
VOICING = [{"θ", "ð"}, {"s", "z"}, {"f", "v"}, {"t", "d"}, {"p", "b"}, {"k", "ɡ"}, {"ʃ", "ʒ"}, {"tʃ", "dʒ"}]


@dataclass
class Phone:
    p: str
    stressed: bool = False


def tokenize_ipa(ipa: str) -> list[Phone]:
    """Splits an IPA string into phones; marks the first vowel after ˈ as stressed."""
    text = ipa.strip()
    for ch in STRIP_CHARS:
        text = text.replace(ch, "")
    text = text.replace("ː", "")
    # The NEAR vowel before r (Hera, Eros) is written ɪə, iə or i; treat all as ɪ.
    text = re.sub(r"[iɪ]ə(?=[rɹ])", "ɪ", text)
    phones: list[Phone] = []
    pending_stress = False
    i = 0
    while i < len(text):
        if text[i] == "ˈ":
            pending_stress = True
            i += 1
            continue
        if text[i] == "ˌ":
            i += 1
            continue
        for unit in MULTI:
            if text.startswith(unit, i):
                token, i = unit, i + len(unit)
                break
        else:
            token, i = text[i], i + 1
        if token in ("ɚ", "ɝ"):
            phones.append(Phone("ə", pending_stress))
            phones.append(Phone("r"))
            pending_stress = False
            continue
        token = NORMALISE.get(token, token)
        if token.isspace() or not token:
            continue
        stressed = pending_stress and token in VOWELS
        if stressed:
            pending_stress = False
        phones.append(Phone(token, stressed))
    return phones


def tokens_to_phones(tokens: list[str]) -> list[Phone]:
    return tokenize_ipa("".join(tokens))


def _same_class(a: str, b: str, classes: list[set]) -> bool:
    return any(a in c and b in c for c in classes)


def sub_cost(expected: Phone, heard: str) -> float:
    e = expected.p
    if e == heard:
        return 0.0
    e_vowel, h_vowel = e in VOWELS, heard in VOWELS
    if e_vowel and h_vowel:
        if expected.stressed:
            return 0.3 if _same_class(e, heard, STRESSED_CLOSE) else 1.5
        if "ə" in (e, heard) or _same_class(e, heard, UNSTRESSED_CLASS):
            return 0.3
        return 0.7
    if not e_vowel and not h_vowel:
        return 0.5 if _same_class(e, heard, VOICING) else 1.0
    return 1.2


def del_cost(expected: Phone) -> float:
    if expected.p in VOWELS:
        return 1.5 if expected.stressed else (0.4 if expected.p == "ə" else 0.8)
    return 0.4 if expected.p == "r" else 1.0


def ins_cost(heard: str) -> float:
    if heard in ("ə", "r"):
        return 0.4
    return 0.8 if heard in VOWELS else 1.0


@dataclass
class Score:
    target: str
    cost: float
    norm: float
    stressed_ok: bool
    heard: str
    dropped_vowel: bool = False

    @property
    def passed(self) -> bool:
        return self.stressed_ok and not self.dropped_vowel and self.norm <= PASS_NORM


PASS_NORM = 0.30


def align(expected: list[Phone], heard: list[str]) -> tuple[float, bool, bool, tuple[int, int]]:
    """Semi-global alignment: the whole name must match some stretch of the heard phones.

    Returns (cost, stressed vowel ok, a full vowel was dropped, (start, end) of the
    matched stretch in heard). Dropping a schwa is normal English; dropping any
    other vowel loses a syllable ("Herms" for Hermes).
    """
    n, m = len(expected), len(heard)
    inf = float("inf")
    cost = [[inf] * (m + 1) for _ in range(n + 1)]
    back: list[list[Any]] = [[None] * (m + 1) for _ in range(n + 1)]
    for j in range(m + 1):
        cost[0][j] = 0.0  # free leading heard phones
        back[0][j] = ("start", j)
    for i in range(1, n + 1):
        cost[i][0] = cost[i - 1][0] + del_cost(expected[i - 1])
        back[i][0] = ("del", None)
        for j in range(1, m + 1):
            options = (
                (cost[i - 1][j - 1] + sub_cost(expected[i - 1], heard[j - 1]), "sub"),
                (cost[i - 1][j] + del_cost(expected[i - 1]), "del"),
                (cost[i][j - 1] + ins_cost(heard[j - 1]), "ins"),
            )
            cost[i][j], back[i][j] = min(options, key=lambda o: o[0])
    end = min(range(m + 1), key=lambda j: cost[n][j])  # free trailing heard phones
    total = cost[n][end]
    stressed_ok = not any(p.stressed for p in expected)
    dropped = False
    i, j = n, end
    while i > 0:
        step = back[i][j] if isinstance(back[i][j], str) else back[i][j][0]
        if step == "sub":
            if expected[i - 1].stressed:
                stressed_ok = sub_cost(expected[i - 1], heard[j - 1]) < 1.0
            i, j = i - 1, j - 1
        elif step == "del":
            if expected[i - 1].p in VOWELS and expected[i - 1].p != "ə":
                dropped = True
            i -= 1
        elif step == "ins":
            j -= 1
        else:
            break
    return total, stressed_ok, dropped, (j, end)


def score_name(entry: Entry, heard_tokens: list[str]) -> Score:
    heard = [p.p for p in tokens_to_phones(heard_tokens)]
    best = None
    for target in entry.targets:
        expected = tokenize_ipa(target)
        total, stressed_ok, dropped, (start, end) = align(expected, heard)
        score = Score(target, total, total / max(1, len(expected)), stressed_ok,
                      " ".join(heard[start:end]), dropped)
        if best is None or (score.passed, -score.norm) > (best.passed, -best.norm):
            best = score
    if best is None:
        raise ValueError(f"{entry.name} has no pronunciation in the lexicon")
    return best


def phone_distance(a: list[str], b: list[str]) -> float:
    """Symmetric distance between two heard renditions of the same name."""
    ratio = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
    return 1.0 - ratio


# --------------------------------------------------------------------------
# espeak-ng (respell)
# --------------------------------------------------------------------------


def espeak_ipa(text: str, voice: str = "en-us") -> str:
    exe = shutil.which("espeak-ng") or shutil.which("espeak")
    if not exe:
        raise SystemExit("respell needs espeak-ng on PATH (Windows: winget install espeak-ng).")
    out = subprocess.run([exe, "-q", "--ipa", "-v", voice, text], capture_output=True, text=True, check=True)
    return out.stdout.strip()


def cmd_respell(args: argparse.Namespace) -> int:
    lexicon = Lexicon.load(find_lexicon(Path.cwd() / "x", args.lexicon))
    entry = lexicon.lookup(args.name)
    if not entry:
        print(f"'{args.name}' is not in the lexicon. Add it with its IPA and source first.")
        return 1
    forms = args.candidates or entry.say
    print(f"{entry.name}: target /{entry.ipa}/" + (f" (also {', '.join(entry.accept)})" if entry.accept else ""))
    rows = []
    for form in forms:
        ipa = espeak_ipa(form)
        score = score_name(entry, [ipa])
        flag = ""
        if re.search(r"[A-Z]{2,}", form):
            flag = "  (capitals: readers may spell these out letter by letter)"
        rows.append((score.passed, score.norm, form, ipa, score, flag))
    for passed, norm, form, ipa, score, flag in sorted(rows, key=lambda r: (not r[0], r[1])):
        verdict = "ok  " if passed else "FAIL"
        print(f"  {verdict} {norm:4.2f}  {form:<26} espeak /{ipa}/{flag}")
    print("espeak is only a stand-in for an English reader; calibrate decides with the real voice.")
    return 0


# --------------------------------------------------------------------------
# Audio helpers and models (calibrate, check)
# --------------------------------------------------------------------------


def read_audio_16k(path: Path):
    import numpy as np

    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


class PhonemeRecognizer:
    """wav2vec2 phoneme recogniser; outputs espeak-style IPA phones (no stress marks).

    Decodes with the model's vocab.json directly, so phonemizer/espeak are not needed.
    """

    def __init__(self, device: str | None = None):
        import torch
        from huggingface_hub import hf_hub_download
        from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2ForCTC

        self.torch = torch
        self.device = device or ("cuda" if torch.cuda.is_available() else "cpu")
        self.extractor = Wav2Vec2FeatureExtractor.from_pretrained(PHONEME_MODEL)
        model: Any = Wav2Vec2ForCTC.from_pretrained(PHONEME_MODEL)
        self.model: Any = model.to(self.device).eval()
        vocab = json.loads(Path(hf_hub_download(PHONEME_MODEL, "vocab.json")).read_text(encoding="utf-8"))
        if vocab and all(isinstance(v, dict) for v in vocab.values()):  # per-language vocab
            vocab = next(iter(vocab.values()))
        self.id_to_token = {index: token for token, index in vocab.items()}
        self.blank = self.model.config.pad_token_id

    def __call__(self, samples: Any) -> list[str]:
        inputs = self.extractor(samples, sampling_rate=16000, return_tensors="pt")
        with self.torch.no_grad():
            logits = self.model(inputs.input_values.to(self.device)).logits[0]
        return ctc_collapse(logits.argmax(-1).tolist(), self.id_to_token, self.blank)


def ctc_collapse(ids: list[int], id_to_token: dict[int, str], blank: int) -> list[str]:
    out, previous = [], None
    for index in ids:
        if index != previous and index != blank:
            token = id_to_token.get(index, "")
            if token and not token.startswith("<") and token not in ("|", " "):
                out.append(token)
        previous = index
    return out


def cmd_calibrate(args: argparse.Namespace) -> int:
    import torch
    import torchaudio
    from chatterbox.tts_turbo import ChatterboxTurboTTS

    script_path = Path(args.script)
    voice_dir = script_path.parent
    script = json.loads(script_path.read_text(encoding="utf-8"))
    lexicon = load_lexicon(script_path, args.lexicon)
    known, errors, _ = scan_script(script["segments"], lexicon)
    if errors:
        print("\n".join("error: " + e for e in errors))
        return 1
    names = list(dict.fromkeys(m.entry.name for m in known if m.entry))
    if args.only:
        names = [n for n in names if n in set(args.only)]
    tts = script.get("tts", {})
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTurboTTS.from_pretrained(device=device)
    recognizer = PhonemeRecognizer(device)
    prompt_path = voice_dir / ".calibrate-reference.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(Path(args.reference).resolve()),
                    "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(prompt_path)], check=True)
    model.prepare_conditionals(str(prompt_path), exaggeration=0.0)

    choices_path = voice_dir / "names.json"
    choices = read_project(voice_dir)
    takes_dir = voice_dir / "name_takes"
    lines = ["# Name calibration", "", f"Takes per spoken form: {args.takes}", ""]
    need = args.takes - 1 if args.takes > 1 else 1
    for name in names:
        entry = lexicon.entries[name]
        best = (entry.say[0], -1)
        lines += [f"## {name} /{entry.ipa}/", "", "| Spoken form | Passed | Heard (best take) |", "|---|---|---|"]
        for form in entry.say:
            passes, heard_best = 0, Score("", 0.0, float("inf"), False, "")
            for take in range(args.takes):
                torch.manual_seed(take + 1)
                wav = model.generate(CARRIER.format(form=form),
                                     temperature=tts.get("temperature", 0.8),
                                     top_p=tts.get("top_p", 0.95)).detach().cpu()
                if wav.ndim == 1:
                    wav = wav.unsqueeze(0)
                out = takes_dir / name / f"{entry.say.index(form)}_{take + 1}.wav"
                out.parent.mkdir(parents=True, exist_ok=True)
                torchaudio.save(str(out), wav, model.sr)
                score = score_name(entry, recognizer(read_audio_16k(out)))
                passes += score.passed
                if score.norm < heard_best.norm:
                    heard_best = score
            lines.append(f"| {form} | {passes}/{args.takes} | {heard_best.heard} |")
            print(f"{name}: '{form}' passed {passes}/{args.takes}")
            if passes > best[1]:
                best = (form, passes)
            if passes >= need:
                break
        choices[name] = {"say": best[0], "passes": best[1], "takes": args.takes}
        if best[1] < need:
            lines.append(f"\n**{name} never passed {need}/{args.takes}.** Listen to name_takes/{name}/ "
                         "and add a better spoken form to the lexicon.")
        lines.append("")
    prompt_path.unlink(missing_ok=True)
    choices_path.write_text(json.dumps(choices, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (voice_dir / "names_calibration.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {choices_path}. Run prep again so the script uses these forms.")
    return 0 if all(choices[n]["passes"] >= need for n in names) else 1


# --------------------------------------------------------------------------
# check
# --------------------------------------------------------------------------

NORM_WORD = re.compile(r"[^a-z0-9]+")


def norm_word(word: str) -> str:
    return NORM_WORD.sub("", strip_possessive(word).lower())


@dataclass
class Occurrence:
    name: str
    segment: int
    start: float | None
    end: float | None
    heard_text: str


def _letters(text: str) -> str:
    return re.sub(r"[^a-z]", "", text.lower())


def _split_region(expected: list[tuple], heard: list[str]) -> list[tuple[int, int]]:
    """Splits heard words into one contiguous (maybe empty) group per expected word,
    maximising letter similarity. A name is compared with all its spoken forms, so
    'Pro' '-Me' 'the' 'East' is grouped as one word for Prometheus."""
    def similarity(item: tuple[Any, ...], a: int, b: int):
        group = _letters("".join(heard[a:b]))
        if not group:
            return 0.0
        word, _, entry = item
        forms = {word} | ({_letters(f) for f in [entry.name, *entry.say]} if entry else set())
        return max(difflib.SequenceMatcher(None, f, group, autojunk=False).ratio() for f in forms)

    n, m = len(expected), len(heard)
    best = [[-1.0] * (m + 1) for _ in range(n + 1)]
    cut = [[0] * (m + 1) for _ in range(n + 1)]
    best[0][0] = 0.0
    for i in range(1, n + 1):
        for b in range(m + 1):
            for a in range(b + 1):
                if best[i - 1][a] < 0:
                    continue
                value = best[i - 1][a] + similarity(expected[i - 1], a, b)
                if value > best[i][b]:
                    best[i][b], cut[i][b] = value, a
    spans, b = [], m
    for i in range(n, 0, -1):
        a = cut[i][b]
        spans.append((a, b))
        b = a
    return spans[::-1]


def locate_names(segments: list[dict], words: list[dict], lexicon: Lexicon) -> list[Occurrence]:
    """Maps each name in the script text onto Whisper's timed words."""
    expected = []  # (normalised word, segment, entry or None)
    for index, segment in enumerate(segments):
        for match in WORD_RE.finditer(segment["text"]):
            expected.append((norm_word(match.group(0)), index, lexicon.lookup(match.group(0))))
    heard = [norm_word(w["w"]) for w in words]
    matcher = difflib.SequenceMatcher(None, [e[0] for e in expected], heard, autojunk=False)
    occurrences = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if not any(expected[i][2] for i in range(i1, i2)):
            continue
        if tag == "equal":
            spans = [(j1 + k, j1 + k + 1) for k in range(i2 - i1)]
        elif tag == "replace":
            spans = [(j1 + a, j1 + b) for a, b in _split_region(expected[i1:i2], heard[j1:j2])]
        else:
            spans = [(j1, j1)] * (i2 - i1)
        for i, (a, b) in zip(range(i1, i2), spans):
            _, segment, entry = expected[i]
            if not entry:
                continue
            if b > a:
                chunk = words[a:b]
                occurrences.append(Occurrence(entry.name, segment, chunk[0]["s"], chunk[-1]["e"],
                                              " ".join(w["w"] for w in chunk)))
            else:
                before = words[a - 1]["e"] if a > 0 else 0.0
                after = words[a]["s"] if a < len(words) else before + 1.0
                occurrences.append(Occurrence(entry.name, segment, before, after, "(not heard)"))
    return occurrences


def fmt_time(seconds: float) -> str:
    return f"{int(seconds // 60)}:{seconds % 60:04.1f}"


def cmd_check(args: argparse.Namespace, recognizer: Callable[[Any], list[str]] | None = None) -> int:
    script_path = Path(args.script)
    voice_dir = script_path.parent
    script = json.loads(script_path.read_text(encoding="utf-8"))
    segments = script["segments"]
    lexicon = load_lexicon(script_path, args.lexicon)
    words = json.loads((voice_dir / "words.json").read_text(encoding="utf-8"))
    occurrences = locate_names(segments, words, lexicon)
    if not occurrences:
        print("No lexicon names found in the narration.")
        return 0
    audio = read_audio_16k(voice_dir / "voice.wav")
    recognizer = recognizer or PhonemeRecognizer()
    pad = 0.12
    rows = []
    for occ in occurrences:
        a = max(0, int(((occ.start or 0.0) - pad) * 16000))
        b = min(len(audio), int(((occ.end or 0.0) + pad) * 16000))
        tokens = recognizer(audio[a:b]) if b - a > 1600 else []
        score = score_name(lexicon.entries[occ.name], tokens)
        rows.append([occ, score, score.heard.split(), score.passed])

    # Consistency: a take that sounds unlike the other takes of the same name fails too.
    by_name: dict[str, list[list]] = {}
    for row in rows:
        by_name.setdefault(row[0].name, []).append(row)
    odd = set()
    for group in by_name.values():
        if len(group) < 3:
            continue
        for row in group:
            others = [phone_distance(row[2], other[2]) for other in group if other is not row]
            others.sort()
            if others[len(others) // 2] > 0.5:
                odd.add(id(row))
                row[3] = False

    lines = ["# Name check", "",
             "Each name was cut from voice.wav and its phonemes compared with the lexicon IPA. "
             "Stress cannot be measured this way, so listen to every line below once.", "",
             "| Time | Seg | Name | Expected | Heard | Score | Result |", "|---|---|---|---|---|---|---|"]
    failing_segments = set()
    for occ, score, _, passed in rows:
        row_odd = any(id(r) in odd for r in rows if r[0] is occ)
        reason = "" if passed else (" (unlike its other takes)" if row_odd and score.passed else
                                    " (stressed vowel)" if not score.stressed_ok else
                                    " (lost a syllable)" if score.dropped_vowel else "")
        result = "pass" if passed else "FAIL" + reason
        if not passed:
            failing_segments.add(occ.segment)
        lines.append(f"| {fmt_time(occ.start)} | {occ.segment + 1} | {occ.name} | /{score.target}/ | "
                     f"{score.heard or '-'} | {score.norm:.2f} | {result} |")
    lines += ["", "## Listening list", ""]
    lines += [f"- {fmt_time(occ.start)} {occ.name} (\"{occ.heard_text}\")" for occ, *_ in rows]
    report = voice_dir / "names_report.md"
    report.write_text("\n".join(lines) + "\n", encoding="utf-8")

    failed = sum(1 for r in rows if not r[3])
    print(f"{len(rows) - failed}/{len(rows)} name takes passed. Report: {report}")
    if failed and args.fix:
        for index in sorted(failing_segments):
            segments[index]["seed"] = effective_seed(segments[index]) + 1
        script_path.write_text(json.dumps(script, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print("New seeds for segments " + ", ".join(str(i + 1) for i in sorted(failing_segments)) +
              ". Re-run voice.mjs; the other segments come from the cache unchanged.")
    return 1 if failed else 0


# --------------------------------------------------------------------------


def main(argv: list[str] | None = None) -> int:
    # IPA does not fit Windows' default console code page.
    for stream in (sys.stdout, sys.stderr):
        if isinstance(stream, io.TextIOWrapper):
            stream.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--lexicon", help="Path to pronunciations.json")
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("prep")
    p.add_argument("script")
    p.add_argument("--from-text", action="store_true",
                   help="Ignore existing 'say' lines and rebuild them from 'text'")
    p = sub.add_parser("respell")
    p.add_argument("name")
    p.add_argument("candidates", nargs="*")
    p = sub.add_parser("calibrate")
    p.add_argument("script")
    p.add_argument("reference")
    p.add_argument("--takes", type=int, default=4)
    p.add_argument("--only", nargs="*", help="Calibrate only these names")
    p = sub.add_parser("check")
    p.add_argument("script")
    p.add_argument("--fix", action="store_true")
    args = parser.parse_args(argv)
    return {"prep": cmd_prep, "respell": cmd_respell, "calibrate": cmd_calibrate, "check": cmd_check}[args.command](args)


if __name__ == "__main__":
    sys.exit(main())
