# Skill: Voiceover and Media Preparation

## Voiceover
- AI voiceover is the default production choice.
- Prepare clean narration text without stage directions being spoken.
- Keep pronunciation notes separate.
- Generate audio only after the user approves the narration text and explicitly requests generation.
- **User-approved default voice:** ElevenLabs **Brian** (`nPczCjzI2devNBz1zQrb`), model `eleven_turbo_v2_5`, `language_code: "hi"`, stability 0.5 / similarity 0.75 / style 0.0 / speaker boost on. Use it for every new video unless the user asks otherwise. Settings live in `GLOBAL/voice_defaults.json`; workflow in `GLOBAL/VOICE_DEFAULTS.md`; generate with `python3 scripts/elevenlabs_voice.py tts --text-file <script.txt> --out-dir <voice dir>` (writes WAV + MP3 + word timings `words.json` + `segments.json` + `meta.json`); SFX with `scripts/elevenlabs_voice.py sfx --prompt "..." --duration N --out cue.mp3`.
- After generation, record provider/model, date, file path and voice settings where available.
- User must listen and manually accept or request revision.

## Media assets
For every asset, record:
- File name and local path
- Asset type
- Related video project
- Source URL or origin
- Creator / attribution requirement
- License or permission status
- Notes on permitted use

## Rights
Do not assume that an image, video, music track or sound effect is free to use because it is online. Flag unknown rights. Prefer original, properly licensed or public-domain material and retain evidence of the license.
