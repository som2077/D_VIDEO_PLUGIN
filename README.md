# YouTube Factory — AI Context & Skills Pack

This folder is the canonical context pack for AI agents working on the YouTube Factory project.

## Purpose
Build and operate a **local-first, manually controlled YouTube production workspace** on Ubuntu. It manages two distinct YouTube Shorts channels, each with its own editorial identity and production workflow.

## Selected product decisions
- Deployment: Local-first on Ubuntu.
- UI: Professional modern dark SaaS dashboard.
- Automation: Manual. The system may organize information and provide AI assistance, but must never advance a production stage, publish, schedule, overwrite, or approve content without explicit user action.
- Initial stack direction: Next.js + TypeScript + Tailwind CSS, with a local database (SQLite via Prisma is a suitable v1 default).
- Video editing: OpenShot is the preferred simple editor in the current plan.
- Voiceover: AI voiceover is the default. The user reviews audio manually before acceptance.
- Publishing: Manual upload and scheduling through YouTube Studio for v1.

## Folder map
- `GLOBAL/` — shared project rules, architecture, workflow, safety and data conventions.
- `CHANNEL_1_THE_WHY_HUB/` — channel-specific identity, topics, script style, workflow and AI skill.
- `CHANNEL_2_THE_WORLD_EQUATION/` — channel-specific identity, topics, script style, workflow and AI skill.
- `TEMPLATES/` — reusable content templates and checklists.

## How an AI agent should use this pack
1. Read `GLOBAL/PROJECT_CONTEXT.md` first.
2. Read `GLOBAL/MANUAL_CONTROL_RULES.md` before proposing or executing actions.
3. For a channel task, read that channel's `CHANNEL_CONTEXT.md` and `SKILL.md`.
4. Use templates in `TEMPLATES/` where applicable.
5. If information is not defined, label it as an assumption and ask the user when it affects channel identity, factual accuracy, budget, publishing or irreversible actions.
6. Do not invent research sources, quotes, statistics, footage rights, or completed work.
7. For voiceover work, use the user-approved default voice in `GLOBAL/voice_defaults.json` (ElevenLabs, Brian, `eleven_turbo_v2_5`, Hindi) unless the user overrides it — details and helper script in `GLOBAL/VOICE_DEFAULTS.md`. Reference audio samples: `voice_samples_hi/`.

## Naming
Use stable, filesystem-safe project IDs such as `whyhub-2026-001` and `worldeq-2026-001`. Keep channel names exactly as written unless the user changes them.
