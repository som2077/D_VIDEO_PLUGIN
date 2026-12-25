#!/usr/bin/env python3
"""ElevenLabs voiceover + SFX helper for YouTube Factory.

Default voice comes from GLOBAL/voice_defaults.json (user-approved: Brian, eleven_turbo_v2_5, Hindi).
API key is read from ELEVENLABS_API_KEY, <project>/.env.local, ~/.config/elevenlabs/api_key,
or /home/aw7som/water-doubling-short/.env (never printed).

Examples:
  python3 scripts/elevenlabs_voice.py tts --text-file narration.txt --out-dir my-video/voice
  python3 scripts/elevenlabs_voice.py tts --text-file narration.json --out-dir my-video/voice --gap 0.4
  python3 scripts/elevenlabs_voice.py sfx --prompt "huge wave crashing on a stone quay" --duration 5 --out cue.mp3
"""
import argparse, base64, json, os, subprocess, sys, tempfile, time, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "GLOBAL" / "voice_defaults.json"
API = "https://api.elevenlabs.io"
SR = 48000
PUNCT = ".,!?;:।॥\"'“”‘’()[]{}—–-…*_~`|/\\"


def find_key():
    if os.environ.get("ELEVENLABS_API_KEY"):
        return os.environ["ELEVENLABS_API_KEY"].strip()
    candidates = [ROOT / ".env.local", Path.home() / ".config" / "elevenlabs" / "api_key",
                  ROOT / ".env", Path("/home/aw7som/water-doubling-short/.env")]
    for p in candidates:
        if not p.exists():
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        if p.name == "api_key":
            k = txt.strip()
            if k:
                return k
        for line in txt.splitlines():
            line = line.strip()
            if line.startswith("ELEVENLABS_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("No ElevenLabs API key found (env ELEVENLABS_API_KEY, .env.local, ~/.config/elevenlabs/api_key).")


def load_voice(preset=None):
    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    key = preset or cfg.get("default", "hi")
    voices = cfg.get("voices", {})
    if key not in voices:
        raise SystemExit(f"Voice preset '{key}' not found in {CONFIG_PATH}. Available: {', '.join(voices)}")
    return voices[key], cfg


def post_json(url, key, body, timeout=300):
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), method="POST",
                                 headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read(), dict(r.headers)
    except urllib.error.HTTPError as e:
        msg = e.read()[:500].decode("utf-8", "replace")
        raise SystemExit(f"ElevenLabs HTTP {e.code} for {url.split('?')[0]}: {msg}")


def decode_audio(mp3_bytes, sr=SR):
    import numpy as np
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
        f.write(mp3_bytes)
        tmp = f.name
    try:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", tmp, "-ac", "1", "-ar", str(sr), "-f", "f32le", "pipe:1"],
                             capture_output=True, check=True).stdout
    finally:
        os.unlink(tmp)
    return np.frombuffer(raw, dtype="<f4").astype(np.float64)


def polish(y, sr=SR):
    try:
        from scipy import signal
    except Exception:
        return y
    sos_hp = signal.butter(2, 75.0, btype="highpass", fs=sr, output="sos")
    y = signal.sosfilt(sos_hp, y)
    sos_air = signal.butter(2, [3500.0, 9000.0], btype="bandpass", fs=sr, output="sos")
    return y + 0.08 * signal.sosfilt(sos_air, y)


def words_from_alignment(al, text, dur):
    """Turn ElevenLabs character alignment into [{w,s,e}] words. Falls back to proportional timing."""
    if not al or not al.get("characters"):
        toks = text.split()
        total = sum(len(t) for t in toks) or 1
        out, cur = [], 0.0
        for t in toks:
            d = dur * len(t) / total
            out.append({"w": t, "s": round(cur, 4), "e": round(cur + d, 4)})
            cur += d
        return out
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    out, tok, ts, te = [], [], None, None
    def flush():
        nonlocal tok, ts, te
        if not tok:
            return
        raw = "".join(tok).strip()
        stripped = raw.strip(PUNCT).strip()
        if stripped and ts is not None:
            # keep internal punctuation (e.g. hyphens) but drop edge punctuation
            out.append({"w": stripped, "s": round(max(0.0, ts), 4), "e": round(min(dur, max(ts + 0.04, te)), 4)})
        tok, ts, te = [], None, None
    for c, a, b in zip(chars, st, en):
        if c.isspace():
            flush()
        else:
            if ts is None:
                ts = a
            te = b
            tok.append(c)
    flush()
    return out


def load_segments(path, default_gap):
    raw = Path(path).read_text(encoding="utf-8")
    segs = []
    if path.lower().endswith(".json"):
        data = json.loads(raw)
        for it in data:
            if isinstance(it, str):
                segs.append((it.strip(), default_gap))
            else:
                segs.append((str(it["text"]).strip(), float(it.get("gap", default_gap))))
    else:
        for line in raw.splitlines():
            line = line.strip()
            if line:
                segs.append((line, default_gap))
    segs = [(t, g) for t, g in segs if t]
    if not segs:
        raise SystemExit(f"No narration text found in {path}")
    return segs


def cmd_tts(args, preset, cfg):
    import numpy as np
    key = find_key()
    v = preset
    outdir = Path(args.out_dir)
    parts = outdir / "_parts"
    parts.mkdir(parents=True, exist_ok=True)
    segs = load_segments(args.text_file, args.gap)
    vid, model = v["voice_id"], v["model_id"]
    fmt = args.format or v.get("output_format", "mp3_44100_128")
    url = f"{API}/v1/text-to-speech/{vid}/with-timestamps?output_format={fmt}"
    cur = float(args.lead)
    chunks = [np.zeros(int(cur * SR))]
    all_words, seg_meta = [], []
    credits = 0
    if args.dry_run:
        total = sum(len(t) for t, _ in segs)
        print(f"DRY RUN: {len(segs)} segments, {total} characters, voice={v['name']} ({vid}) model={model} lang={v.get('language_code')}")
        for i, (t, g) in enumerate(segs):
            print(f"  seg {i:02d} ({len(t):4d} ch, gap {g:.2f}s): {t[:70]}")
        return
    import hashlib
    for i, (text, gap) in enumerate(segs):
        body = {"text": text, "model_id": model, "voice_settings": v.get("voice_settings", {})}
        if v.get("language_code"):
            body["language_code"] = v["language_code"]
        if args.seed is not None:
            body["seed"] = args.seed
        # cache each segment (audio + alignment) keyed by a hash of the request: changing only gaps/lead/order
        # re-assembles the narration from cached parts without spending credits.
        h = hashlib.sha256(json.dumps({"body": body, "voice": vid, "fmt": fmt}, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16]
        part_mp3 = parts / f"s_{i:02d}.mp3"
        part_js = parts / f"s_{i:02d}.json"
        cached = None
        if part_js.exists() and part_mp3.exists():
            try:
                cj = json.loads(part_js.read_text(encoding="utf-8"))
                if cj.get("hash") == h:
                    cached = cj
            except Exception:
                cached = None
        if cached is not None:
            mp3 = part_mp3.read_bytes()
            al = cached.get("alignment")
            cost = 0
            tag = "cached"
        else:
            st, data, hdr = post_json(url, key, body)
            cost = int(hdr.get("character-cost") or 0)
            credits += cost
            js = json.loads(data.decode("utf-8"))
            mp3 = base64.b64decode(js["audio_base64"])
            part_mp3.write_bytes(mp3)
            al = js.get("alignment") or js.get("normalized_alignment")
            part_js.write_text(json.dumps({"hash": h, "text": text, "alignment": al}, ensure_ascii=False), encoding="utf-8")
            tag = "api"
        raw = decode_audio(mp3)
        thr = 10 ** (-50 / 20)
        nz = np.flatnonzero(np.abs(raw) > thr)
        a0 = max(0, int(nz[0]) - int(0.018 * SR)) if len(nz) else 0
        b0 = min(len(raw), int(nz[-1]) + int(0.06 * SR)) if len(nz) else len(raw)
        trim = raw[a0:b0].copy()
        f = int(0.008 * SR)
        if len(trim) > 2 * f:
            trim[:f] *= np.linspace(0, 1, f)
            trim[-f:] *= np.linspace(1, 0, f)
        shift = a0 / SR
        dur = len(trim) / SR
        wds = words_from_alignment(al, text, len(raw) / SR)
        seg_start = cur
        for wd in wds:
            s = max(0.0, wd["s"] - shift)
            e = min(dur, max(s + 0.04, wd["e"] - shift))
            all_words.append({"w": wd["w"], "s": round(seg_start + s, 4), "e": round(seg_start + e, 4)})
        chunks.append(trim)
        cur += dur
        seg_end = cur
        seg_meta.append({"i": i, "text": text, "a": round(seg_start, 3), "b": round(seg_end, 3)})
        chunks.append(np.zeros(int(gap * SR)))
        cur += gap
        print(f"seg {i:02d} {seg_start:6.2f} -> {seg_end:6.2f}  cost={cost:4d}  words={len(wds):3d} [{tag}]  {text[:56]}")
        if cached is None and i + 1 < len(segs):
            time.sleep(args.pause)
    full = np.concatenate(chunks)
    if not args.no_polish:
        full = polish(full)
    peak = float(np.max(np.abs(full))) or 1.0
    full = full / peak * 0.92
    import wave
    wav_path = outdir / f"{args.name}.wav"
    with wave.open(str(wav_path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(np.clip(full * 32767.0, -32768, 32767).astype("<i2").tobytes())
    mp3_path = outdir / f"{args.name}.mp3"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav_path), "-codec:a", "libmp3lame", "-b:a", "128k", str(mp3_path)], check=True)
    dur_total = len(full) / SR
    (outdir / "words.json").write_text(json.dumps(all_words, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (outdir / "segments.json").write_text(json.dumps(seg_meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    meta = {
        "provider": "elevenlabs", "voice_name": v.get("name"), "voice_id": vid, "model_id": model,
        "language_code": v.get("language_code"), "voice_settings": v.get("voice_settings", {}),
        "output_format": fmt, "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "duration_s": round(dur_total, 3), "frames_30fps": int(round(dur_total * 30)), "segments": len(segs),
        "words": len(all_words), "characters": sum(len(t) for t, _ in segs), "credits_charged": credits,
        "lead_s": args.lead, "gap_default_s": args.gap, "audio_wav": str(wav_path.name), "audio_mp3": str(mp3_path.name),
    }
    (outdir / "meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"WROTE {wav_path} ({dur_total:.3f}s = {meta['frames_30fps']} frames @30fps), {len(all_words)} words, {len(segs)} segments, credits charged {credits}")
    print(f"  files: {wav_path.name}, {mp3_path.name}, words.json, segments.json, meta.json in {outdir}")


def cmd_sfx(args, cfg):
    key = find_key()
    scfg = cfg.get("sfx", {})
    model = args.model or scfg.get("model_id", "eleven_text_to_sound_v2")
    fmt = args.format or scfg.get("output_format", "mp3_44100_128")
    body = {"text": args.prompt, "duration_seconds": args.duration, "prompt_influence": args.influence, "model_id": model}
    if args.loop:
        body["loop"] = True
    url = f"{API}/v1/sound-generation?output_format={fmt}"
    st, data, hdr = post_json(url, key, body)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    print(f"WROTE {out} ({len(data)} bytes), duration={args.duration}s, model={model}, characters charged={hdr.get('character-cost')}")


def main():
    ap = argparse.ArgumentParser(description="ElevenLabs narration + SFX helper (defaults from GLOBAL/voice_defaults.json)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("tts", help="Generate narration with word timestamps using the default voice")
    t.add_argument("--text-file", required=True, help="narration .txt (one segment per line) or .json list")
    t.add_argument("--out-dir", required=True)
    t.add_argument("--name", default="voice", help="output basename (default: voice)")
    t.add_argument("--preset", default=None, help="voice preset key from GLOBAL/voice_defaults.json (default: config default)")
    t.add_argument("--lead", type=float, default=0.30, help="leading silence seconds (default 0.30)")
    t.add_argument("--gap", type=float, default=0.45, help="default gap after each segment seconds (default 0.45)")
    t.add_argument("--format", default=None, help="override output_format")
    t.add_argument("--seed", type=int, default=None)
    t.add_argument("--pause", type=float, default=0.4, help="pause between API calls (seconds)")
    t.add_argument("--no-polish", action="store_true", help="skip the light 75 Hz HPF + presence polish")
    t.add_argument("--dry-run", action="store_true", help="print segments and characters without calling the API")
    s = sub.add_parser("sfx", help="Generate a sound effect with ElevenLabs")
    s.add_argument("--prompt", required=True)
    s.add_argument("--duration", type=float, default=5.0, help="seconds, 0.5-30")
    s.add_argument("--out", required=True, help="output audio path (e.g. cue.mp3)")
    s.add_argument("--influence", type=float, default=0.5)
    s.add_argument("--loop", action="store_true")
    s.add_argument("--format", default=None)
    s.add_argument("--model", default=None)
    args = ap.parse_args()
    preset, cfg = load_voice(getattr(args, "preset", None))
    if args.cmd == "tts":
        cmd_tts(args, preset, cfg)
    else:
        cmd_sfx(args, cfg)


if __name__ == "__main__":
    main()
