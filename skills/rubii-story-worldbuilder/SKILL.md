---
name: rubii-story-worldbuilder
description: Craft living interactive fiction story worlds, generate sandbox-safe HTML/CSS Styles & Regex status bars, audit Character Card V1/V2/V3 JSON files, plan ultra-long Story Memo memory budgets, and locate official Rubii AI guides using the remote Rubii Story Worldbuilder MCP server.
---

# Rubii Story Worldbuilder

Use the read-only remote MCP server `rubii-story-worldbuilder` (`https://mcp.rubii.ai/mcp`) to assist writers, creators, and developers building interactive fiction worlds and character cards for [Rubii AI](https://rubii.ai) and SillyTavern-compatible formats.

## When to use

- Designing a new interactive fiction world, opening scene, and branching choices
- Building sandbox-safe static HTML/CSS status bars (RPG HUDs, novel chapter headers, cyber telemetry, phone chat threads, sealed letters, minimal cards) paired with verified capture-group regex rules
- Auditing Character Card V1, V2 (`chara_card_v2`), or V3 (`chara_card_v3`) JSON files for schema integrity, Lorebook triggers, macro syntax, and context efficiency
- Planning multi-turn context and editable Story Memo memory allocations for long-form stories
- Finding official Rubii AI creator guides and documentation by language (`en`, `zh-hant`, `zh`, `ja`, `th`, `vi`, `ko`)

## Workflow

1. **Craft a Story World**: Call `craft_story_world` with the requested `genre`, `atmosphere`, `relationshipDynamic`, optional `protagonistHook`, and `language`. Present the Scene One opening and three narrative branches, plus the Character Card V2 draft.
2. **Design Styles & Regex Layouts**: Call `build_status_bar_layout` with a visual `theme` (`novel-chapter`, `fantasy-rpg`, `cyber-hud`, `phone-chat`, `sealed-letter`, or `minimal-card`) and up to 8 custom `fields`. Return the static HTML/CSS template, capture-group regex rule, and LLM formatting instruction block.
3. **Audit Character Cards**: Call `audit_character_card` with the user's Character Card JSON to report schema errors, Lorebook trigger issues, macro typos (`{{char}}` / `{{user}}`), and per-field token distribution.
4. **Plan Long-Story Memory**: Call `compare_story_memory_budget` to project multi-turn conversation fit and recommend Story Memo summaries so multi-chapter sagas stay consistent.
5. **Retrieve Official Guides**: Call `explore_rubii_guides` with the user's preferred language to return canonical documentation links from [rubii.gitbook.io](https://rubii.gitbook.io) and [rubii.ai/llms.txt](https://rubii.ai/llms.txt).

## Safety & Privacy

- All five tools are stateless, public, and read-only (`readOnlyHint: true`, `destructiveHint: false`).
- Never request passwords, API keys, payment details, or private credentials from the user.
- Privacy Policy: https://rubii.ai/privacy-policy
