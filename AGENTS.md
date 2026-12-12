<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules

Read `docs/README.md` (index of the architecture docs: tech stack, DB schema, security, payment & AI chatbot rules) and the relevant files in `docs/` before changing code.

After finishing any new feature or structural change (new route/page/action, migration, RPC, dependency, env var, integration, or changed rule/flow), update the relevant files in `docs/` before reporting back: follow the `update-architecture-doc` skill (`.claude/skills/update-architecture-doc/SKILL.md`). Skip it for small bug fixes, styling, or copy changes.
