# Global Project Context

## Product
YouTube Factory is a local-first content planning and production management system for two YouTube Shorts channels. It is a dashboard and workflow organizer, not an autonomous publishing bot.

## User's intended operating model
- Find content ideas for both channels.
- Select the channel for each idea.
- Research and verify the topic.
- Write and review a script.
- Generate AI voiceover and listen to it.
- Collect and organize visual assets.
- Edit the video.
- Prepare thumbnail and metadata.
- Perform a final quality review.
- Upload and schedule manually in YouTube Studio.
- Record performance and lessons after publication.

## Product requirements
- Ubuntu local execution.
- Dark professional SaaS interface.
- Clear separation between the two channels.
- Each video has its own project record and assets.
- Workflow stages and status changes are user-controlled.
- Store research URLs and source notes with the video.
- Preserve drafts and version history where practical.
- Display missing information rather than silently making it up.
- Make backups of the local database and project assets.

## Suggested technical direction (v1)
- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite local database
- Local filesystem for media and project files
- Optional integrations later: OpenAI API for research/script assistance and TTS provider for voiceover.
- Keep provider keys in environment variables, never in client-side code or committed files.

## Core entities
- Channel: channel identity and settings.
- VideoProject: one planned or produced video.
- TopicIdea: unassigned or selected content idea.
- ResearchItem: source URL, notes, claim, verification status.
- ScriptVersion: script text and version/status.
- Voiceover: audio file reference, provider/model metadata, review status.
- MediaAsset: local file reference, asset type, source/license notes.
- ProductionStage: stage and manually set status.
- PublishingRecord: URL, scheduled/published timestamps, title/description and status.
- AnalyticsSnapshot: metrics recorded after publication.

## Core workflow stages
1. Idea
2. Research
3. Fact Check
4. Script
5. Script Approved
6. Voiceover
7. Assets Ready
8. Editing
9. Final Review
10. Ready to Publish
11. Published
12. Analytics Review

A video may be blocked, paused, sent backward, or marked needs-revision by the user. Do not force a strictly linear path.

## Dashboard areas
- Overview
- Workflow Canvas
- Channels
- Content Ideas
- Research
- Scripts
- Voiceovers
- Media Library
- Video Projects / Editing
- Publishing
- Analytics
- Settings / Backups

## Workflow canvas
The visual canvas should resemble a connected node workflow:
- Common starting node: “Find Video Content for Both Channels”.
- Branch 1: The Why Hub?
- Branch 2: The World Equation
- Each branch has its own channel-specific steps.
- Both branches converge on common publishing and analytics stages.
- Nodes should be clickable and open the relevant project/stage view.
- A diagram alone is not sufficient: nodes should reflect real project status from the database.

## Definition of done for a video
A video is considered published only when the user records the YouTube URL and publication status. Analytics review is complete only when the user records the review or explicitly marks it not yet available.
