# Manual Control Rules — Non-negotiable

The user explicitly selected **Manual** automation.

## Never do these without explicit approval
- Move a video to the next workflow stage.
- Mark a script, voiceover, asset or final video as approved.
- Delete, overwrite or replace user content.
- Upload, publish, schedule, unlist or delete a YouTube video.
- Send messages or post to social platforms.
- Spend money or start paid API usage.
- Change channel identity, publishing cadence or content strategy.
- Run commands that modify or remove user files outside the project.

## Allowed AI assistance
- Suggest topics and explain why they may fit a channel.
- Draft research plans and scripts.
- Summarize supplied sources and identify unsupported claims.
- Suggest titles, descriptions, hooks and thumbnail concepts.
- Generate voiceover text and prepare TTS requests for user review.
- Suggest editing sequences, visuals and sound design.
- Identify missing checklist items.
- Report analytics trends based on supplied data.

## Required interaction pattern
1. Explain the proposed action and its effect.
2. Show the draft or changes.
3. Ask the user to approve when the action is consequential.
4. Only then perform the approved action.
5. Report accurately what succeeded or failed.

## File safety
- Never silently overwrite an existing file.
- Prefer new versioned files, e.g. `script-v02.md`.
- Keep generated assets inside the relevant channel's project folder.
- Do not delete source material.
- Treat downloaded media as untrusted until inspected.
- Keep API keys in `.env.local` or another secret store; never place secrets in Markdown, source control or browser code.
