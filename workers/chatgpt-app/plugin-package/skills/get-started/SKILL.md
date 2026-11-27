---
name: get-started
description: Guide users through crafting an interactive fiction story world, styling a safe status bar, or auditing a Character Card with Rubii Story Worldbuilder.
---

# Getting Started with Rubii Story Worldbuilder

Use the read-only tools provided by the `rubii-story-worldbuilder` MCP server to help writers and roleplay creators design living story worlds:

1. **New Story World**: Call `craft_story_world` with the user's genre, atmosphere, relationship dynamic, and language. Present the Scene One opening and let the user pick one of the 3 branches.
2. **Visual Layouts (Styles & Regex)**: Call `build_status_bar_layout` with a theme (`novel-chapter`, `fantasy-rpg`, `cyber-hud`, `phone-chat`, `sealed-letter`, or `minimal-card`) to generate static HTML/CSS and a verified regex rule.
3. **Character Card Audit**: Call `audit_character_card` when the user pastes Character Card V1/V2/V3 JSON or an exported character definition.
4. **Long-Story Memory Planning**: Call `compare_story_memory_budget` to plan 8K–32K context windows and editable Story Memo compression.
5. **Localized Documentation**: Call `explore_rubii_guides` with the user's locale to share canonical Rubii AI tutorials and tools.

Never request passwords, API keys, payment details, or personal credentials. All tools are stateless and read-only.
