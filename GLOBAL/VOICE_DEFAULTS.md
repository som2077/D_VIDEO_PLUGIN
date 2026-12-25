# Voice defaults (user-approved)

Machine-readable settings: `GLOBAL/voice_defaults.json`.

## Default voice — Hindi ("hi")
- **Voice:** Brian — `nPczCjzI2devNBz1zQrb` (ElevenLabs stock voice; sample #11 in `voice_samples_hi/male/11_brian_turbo_v2_5_native_hindi.mp3`)
- **Model:** `eleven_turbo_v2_5` with `language_code: "hi"` (native Hindi; 60 characters billed for 119 characters of text)
- **Voice settings:** stability 0.5, similarity_boost 0.75, style 0.0, use_speaker_boost true
- **Output:** `mp3_44100_128` from the API, converted to 48 kHz mono WAV for editing/mixing
- **Status:** approved by the user on 2026-12-25. Use this voice for **every new video** unless the user explicitly asks for another one.

## How to generate narration

```bash
python3 scripts/elevenlabs_voice.py tts \
  --text-file path/to/narration.txt \
  --out-dir  path/to/voice \
  --name voice
```

- `narration.txt`: one segment per line (blank lines ignored), or a JSON list of strings / `{"text": "...", "gap": 0.45}` objects.
- Writes: `voice.wav` (48 kHz mono, trimmed, light broadcast polish, peak 0.92), `voice.mp3`, `words.json` (`[{w,s,e}]`), `segments.json` (`[{i,text,a,b}]`), `meta.json` (voice/model/settings/cost), parts in `_parts/`.
- Defaults: lead 0.30 s, gap 0.45 s (`--gap`, `--lead` to change).
- Word timings come from ElevenLabs `with-timestamps`, so shots, music hits and SFX cues can be locked to the voice exactly.
- **Write numbers as spoken Hindi words** (e.g. "एक दशमलव तीन") and avoid digits/abbreviations in the narration text, so the alignment words match the script.

## How to generate sound effects

```bash
python3 scripts/elevenlabs_voice.py sfx \
  --prompt "A massive ocean wave crashing against a stone harbour quay, deep low rumble, water roar and spray" \
  --duration 5 --out path/to/cue.mp3
```

- Endpoint `POST /v1/sound-generation` (`eleven_text_to_sound_v2`); the older `/v1/sound-effects` path returns 404.
- Duration 0.5–30 s; `--influence` (default 0.5), `--loop`, `--format`.

## API key
- Resolution order: `ELEVENLABS_API_KEY` env → `<project>/.env.local` → `~/.config/elevenlabs/api_key` → `/home/aw7som/water-doubling-short/.env`.
- The key is stored in `~/.config/elevenlabs/api_key` (chmod 600). Never put it in Markdown, source or browser code.
- The key was shared in chat and is on the ElevenLabs **Free** plan; rotate it in the ElevenLabs dashboard when the project ends.

## Plan limits / notes
- Free plan: 10,000 characters per month. Library voices (Indian-accented Hindi voices like Raghav, Ravi Bhushan, Viraj, Kanika, Diana…) are blocked via API with `paid_plan_required`; stock voices like Brian work.
- Free-plan audio requires attribution and is not licensed for commercial use; upgrade before monetised publishing.
- Per `GLOBAL/VOICEOVER_AND_MEDIA_SKILL.md`: generate paid API audio only after the narration text is approved and the user asks for generation. Record provider/model/date/path in the project's Voiceover record.
- Sample library for reference: `voice_samples_hi/` (review page `voice_samples_hi/index.html`).
