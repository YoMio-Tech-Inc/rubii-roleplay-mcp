# rubii-roleplay-mcp

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![npm version](https://img.shields.io/npm/v/rubii-roleplay-mcp.svg)](https://www.npmjs.com/package/rubii-roleplay-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-ai.rubii%2Frubii--roleplay--mcp-5B5BD6.svg)](https://registry.modelcontextprotocol.io/v0.1/servers/ai.rubii%2Frubii-roleplay-mcp/versions/latest)
[![YoMio-Tech-Inc/rubii-roleplay-mcp MCP server](https://glama.ai/mcp/servers/YoMio-Tech-Inc/rubii-roleplay-mcp/badges/score.svg)](https://glama.ai/mcp/servers/YoMio-Tech-Inc/rubii-roleplay-mcp)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org)

Official **Model Context Protocol (MCP) Server** for interactive fiction creators, worldbuilders, and AI roleplay prompt engineers—built and maintained by the team behind **[Rubii AI](https://rubii.ai)**.

Available in two zero-API-key modes:
- **Hosted Remote MCP Server (Zero Setup)**: Connect directly to `https://mcp.rubii.ai/mcp` over **Streamable HTTP** with no authentication required (listed on the Official MCP Registry as `ai.rubii/rubii-roleplay-mcp`).
- **Local Stdio MCP Server**: Build and run 100% locally over stdio with zero external network calls.

---

## Hosted Remote Endpoint (Zero Setup)

- **Endpoint**: `https://mcp.rubii.ai/mcp` (Streamable HTTP, stateless, no auth required)
- **Health Check**: `https://mcp.rubii.ai/health`
- **Official MCP Registry**: [`ai.rubii/rubii-roleplay-mcp`](https://registry.modelcontextprotocol.io/v0.1/servers/ai.rubii%2Frubii-roleplay-mcp/versions/latest)
- **Glama Directory**: [`YoMio-Tech-Inc/rubii-roleplay-mcp`](https://glama.ai/mcp/servers/YoMio-Tech-Inc/rubii-roleplay-mcp)

### Claude Code (CLI)

```bash
claude mcp add --transport http rubii-roleplay https://mcp.rubii.ai/mcp
```

### Cursor / VS Code / Generic `mcp.json`

```json
{
  "mcpServers": {
    "rubii-roleplay": {
      "url": "https://mcp.rubii.ai/mcp"
    }
  }
}
```

### Hosted Remote Tools (`https://mcp.rubii.ai/mcp`, 5 Tools)

| Tool | Purpose |
| --- | --- |
| `craft_story_world` | Generates a structured interactive fiction story world—world rules, character sheet, cinematic Scene One opening using `{{user}}`, three narrative branches, and a Character Card V2 draft. |
| `build_status_bar_layout` | Generates sandbox-safe static HTML + inline CSS layouts (`minimal-card`, `fantasy-rpg`, `cyber-hud`, `novel-chapter`, `phone-chat`, `sealed-letter`), a verified capture-group regex rule, and an LLM formatting instruction block compatible with Rubii AI Styles & Regex and SillyTavern regex rules. |
| `audit_character_card` | Validates Character Card V1, V2 (`chara_card_v2`), and V3 (`chara_card_v3`) JSON fields, Lorebook entries, regex triggers, macro syntax, and multi-script token usage across 8K / 16K / 24K / 32K windows. |
| `compare_story_memory_budget` | Projects context load for character sheets, editable long-story Memo notes, constant vs. keyword-triggered Lorebook entries, and multi-turn dialogue history across context windows. |
| `explore_rubii_guides` | Returns canonical, machine-readable Rubii AI guides and documentation URLs aligned with [rubii.ai/llms.txt](https://rubii.ai/llms.txt). |

---

## Local Stdio Server Tools (`src/`, 5 Tools)

| Tool | Purpose |
| --- | --- |
| `validate_character_card` | Validates Character Card V1, V2 (`chara_card_v2`), and V3 (`chara_card_v3`) JSON fields, Lorebook entries, regex triggers, macro syntax, and estimates token usage across 8K / 16K / 24K / 32K windows. |
| `estimate_roleplay_context` | Projects total token load for character sheets, editable long-story Memo notes, constant vs. keyword-triggered Lorebook entries, and conversation history turns—identifying turn eviction risks and trimming opportunities. |
| `generate_status_bar_regex` | Generates sandbox-safe HTML + inline CSS status bar templates (`minimal-card`, `fantasy-rpg`, `cyber-hud`, `novel-chapter`), tested capture-group regex patterns, LLM output instructions, and live verified previews compatible with Rubii AI Styles & Regex and SillyTavern regex rules. |
| `lint_character_prompt` | Audits character prompts for macro errors (`{char}`, `{{ user }}`, unclosed `{{`), conflicting POV instructions, negative-constraint overload, duplicated lines, token bloat, and opening messages that narrate `{{user}}` actions. |
| `get_rubii_platform_guide` | Returns accurate, machine-readable public platform documentation, supported languages, canonical URL patterns, and creator workflows aligned with [rubii.ai/llms.txt](https://rubii.ai/llms.txt). |

### Local Setup via `npx` (Recommended)

Run directly from [npm](https://www.npmjs.com/package/rubii-roleplay-mcp) with Node.js >= 20 (zero clone or build step required):

```json
{
  "mcpServers": {
    "rubii-roleplay": {
      "command": "npx",
      "args": ["-y", "rubii-roleplay-mcp"]
    }
  }
}
```

Or install globally:

```bash
npm install -g rubii-roleplay-mcp
```

### Local Setup (From Source)

```bash
git clone https://github.com/YoMio-Tech-Inc/rubii-roleplay-mcp.git
cd rubii-roleplay-mcp
npm install
npm run build
```

Then point Claude Desktop, Cursor, or Windsurf to `node /path/to/rubii-roleplay-mcp/dist/index.js`:

```json
{
  "mcpServers": {
    "rubii-roleplay": {
      "command": "node",
      "args": ["/path/to/rubii-roleplay-mcp/dist/index.js"]
    }
  }
}
```

---

## Example Prompts to Try in Your AI Assistant

1. *"Craft an urban fantasy interactive fiction world set in a rain-lit lantern alley with guarded rivals forced into an alliance."*
2. *"Validate this Character Card V2 JSON and tell me if it fits comfortably inside an 8K or 24K context window."*
3. *"Estimate how many dialogue turns I can sustain on 24K context with this character sheet, 3 Lorebook entries, and a 300-word editable Memo."*
4. *"Generate a fantasy-rpg status bar regex and sandbox-safe HTML/CSS template tracking Location, Quest, Stamina, and Key Item."*
5. *"Lint my character prompt and first message for macro typos, POV conflicts, or narrating `{{user}}` actions."*

---

## Privacy & Security

- **Stateless & No Auth Required**: Both the local stdio server and the hosted Cloudflare Workers endpoint (`https://mcp.rubii.ai/mcp`) are 100% stateless—no accounts, no API keys, and no stored prompts or user data.
- **Sandbox-Safe HTML/CSS Output**: Status bar tools strictly validate tag names, field keys, and 6-digit hex colors, emitting static HTML with inline CSS only (zero `<script>`, zero inline event handlers, zero external URLs).

---

## Development

```bash
npm install
npm run typecheck
npm test
```

---

## Related Open-Source Tool

Looking for a zero-dependency CLI, TypeScript library, and **100% offline Manifest V3 browser extension** to read/write PNG `tEXt` (`chara` / `ccv3`) metadata chunks and convert Character Card V1/V2/V3 files? Check out [`character-card-toolkit`](https://github.com/YoMio-Tech-Inc/character-card-toolkit):

- **Chrome Web Store**: [Character Card & Story Toolkit](https://chromewebstore.google.com/detail/character-card-story-tool/fgbjopkakhlhobkbaphpdepmkpndlngd)
- **npm Package**: [`character-card-toolkit`](https://www.npmjs.com/package/character-card-toolkit) (`npx character-card-toolkit`)
- **Web Converter**: [rubii.ai/tools/character-card-converter](https://rubii.ai/tools/character-card-converter)

---

## License & Maintainers

Released under the [MIT License](LICENSE).

Built & maintained by the team behind **[Rubii AI](https://rubii.ai)** — step inside a living novel world with frontier model choice, ultra-long memory that never forgets (up to 300K+ context & editable Story Memo), Styles & Regex custom layouts, and Character Card V2/V3 workflows.

- Website: <https://rubii.ai>
- Machine-readable platform documentation: <https://rubii.ai/llms.txt>
- Glama Server Listing: <https://glama.ai/mcp/servers/YoMio-Tech-Inc/rubii-roleplay-mcp>
