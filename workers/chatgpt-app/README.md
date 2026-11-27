# Rubii Story Worldbuilder (ChatGPT Apps / OpenAI Plugins MCP Worker)

Zero-dependency TypeScript Remote **Streamable HTTP MCP Server** + **MCP Apps (`text/html;profile=mcp-app`) UI Widgets** built for Cloudflare Workers (`$0/mo` on Workers Free, `$5/mo` on Workers Paid).

## Endpoints

- `POST /mcp` — Stateless Streamable HTTP JSON-RPC 2.0 MCP endpoint (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`).
- `GET /.well-known/openai-apps-challenge` — Serves `OPENAI_APPS_CHALLENGE` secret as exact `text/plain` for OpenAI Platform domain verification.
- `GET /health` — Public health & capability status JSON.

## Tools (All Read-Only, Stateless, `noauth`)

1. `craft_story_world` — Crafts a living interactive story world, character profile, Scene One opening (`{{user}}`), 3 branches, Character Card V2 draft, and inline Story World widget (`ui://widget/story-world-card-v1.html`).
2. `build_status_bar_layout` — Generates sandbox-safe static HTML/CSS layouts (`minimal-card`, `fantasy-rpg`, `cyber-hud`, `novel-chapter`, `phone-chat`, `sealed-letter`), verified capture-group regex, prompt instruction, and inline preview widget (`ui://widget/status-bar-preview-v1.html`).
3. `audit_character_card` — Audits Character Card V1/V2/V3 JSON and exported character definitions for schema integrity, Lorebooks, regexes, macros, opening pacing, and 8K–32K token fit.
4. `compare_story_memory_budget` — Calculates fixed vs dynamic token overhead across 8K–32K context windows and recommends editable Story Memo strategies.
5. `explore_rubii_guides` — Returns localized canonical Rubii AI guides and Markdown mirrors aligned with `https://rubii.ai/llms.txt`.

## Local Verification & One-Click Deploy

```bash
npm install
npm run typecheck
npm test

# Deploy to Cloudflare Workers
wrangler deploy

# Set OpenAI Platform domain verification token (shown during portal setup)
wrangler secret put OPENAI_APPS_CHALLENGE

# Build Agent Plugin ZIP for OpenAI Platform Dashboard upload
npm run package:plugin
```
