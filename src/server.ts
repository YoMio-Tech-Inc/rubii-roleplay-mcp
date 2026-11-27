import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { estimateRoleplayContext } from './tools/context-budget.js';
import { getRubiiPlatformGuide } from './tools/platform-guide.js';
import { lintCharacterPrompt } from './tools/prompt-linter.js';
import { generateStatusBarRegex } from './tools/status-bar.js';
import { validateCharacterCard } from './tools/validate-card.js';

export const SERVER_NAME = 'rubii-roleplay-mcp';
export const SERVER_VERSION = '1.0.0';

function jsonTextResult(payload: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

/**
 * Create a configured Rubii Roleplay MCP Server instance with 5 local, zero-API-key tools.
 */
export function createRubiiRoleplayMcpServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // 1. validate_character_card
  server.registerTool(
    'validate_character_card',
    {
      title: 'Validate Character Card (V1/V2/V3)',
      description:
        'Validate a Character Card V1, V2 (chara_card_v2), or V3 (chara_card_v3) JSON payload for field completeness, Lorebook integrity, regex syntax, macro correctness, and estimated token usage across 8K/16K/24K/32K windows.',
      inputSchema: {
        card: z
          .union([z.string(), z.record(z.string(), z.unknown())])
          .describe('Character Card JSON string or object (V1, V2, or V3).'),
        strict: z
          .boolean()
          .optional()
          .default(false)
          .describe('When true, treat warnings as validation failures.'),
      },
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ card, strict }) => {
      const result = validateCharacterCard(card, strict);
      return jsonTextResult(result);
    },
  );

  // 2. estimate_roleplay_context
  server.registerTool(
    'estimate_roleplay_context',
    {
      title: 'Estimate Roleplay Context Window Budget',
      description:
        'Estimate total context window usage for a character setting, editable long-story Memo, constant/triggered Lorebook entries, and multi-turn conversation history across 8K/16K/24K/32K (or custom) context windows.',
      inputSchema: {
        description: z.string().optional().describe('Character description text.'),
        personality: z.string().optional().describe('Character personality traits text.'),
        scenario: z.string().optional().describe('Scene or scenario setup text.'),
        systemPrompt: z.string().optional().describe('Custom system prompt text.'),
        postHistoryInstructions: z
          .string()
          .optional()
          .describe('Post-history instruction text.'),
        firstMessage: z.string().optional().describe('Opening greeting message.'),
        memoText: z
          .string()
          .optional()
          .describe('Editable long-story Memo / summary notes text.'),
        lorebookEntries: z
          .array(
            z.object({
              name: z.string().optional(),
              content: z.string(),
              constant: z.boolean().optional(),
              active: z.boolean().optional(),
            }),
          )
          .optional()
          .describe('Lorebook / Worldbook entries with constant or triggered active state.'),
        historyTurns: z
          .number()
          .int()
          .min(0)
          .max(500)
          .optional()
          .default(20)
          .describe('Number of conversation turns in history (default: 20).'),
        avgTokensPerTurn: z
          .number()
          .int()
          .min(20)
          .max(4000)
          .optional()
          .default(220)
          .describe('Average tokens per turn (default: 220).'),
        reservedOutputTokens: z
          .number()
          .int()
          .min(64)
          .max(8192)
          .optional()
          .default(512)
          .describe('Tokens reserved for model output (default: 512).'),
        contextWindows: z
          .array(z.number().int().min(1024).max(2000000))
          .optional()
          .describe('Target context window sizes in tokens (default: [8192, 16384, 24576, 32768]).'),
      },
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const result = estimateRoleplayContext(args);
      return jsonTextResult(result);
    },
  );

  // 3. generate_status_bar_regex
  server.registerTool(
    'generate_status_bar_regex',
    {
      title: 'Generate Safe HTML/CSS Status Bar & Regex Template',
      description:
        'Generate a sandbox-safe HTML + inline CSS status bar template, tested capture-group regex rule, and LLM output instruction block for roleplay chat UIs (compatible with Rubii AI Styles & Regex and SillyTavern regex scripts).',
      inputSchema: {
        theme: z
          .enum(['minimal-card', 'fantasy-rpg', 'cyber-hud', 'novel-chapter'])
          .optional()
          .default('minimal-card')
          .describe('Visual preset theme.'),
        tagName: z
          .string()
          .optional()
          .default('status')
          .describe('XML-style wrapper tag name (alphanumeric/underscore/hyphen, default: "status").'),
        title: z
          .string()
          .optional()
          .default('Scene Status')
          .describe('Header title shown at the top of the status card.'),
        accentColor: z
          .string()
          .optional()
          .describe('Optional 6-digit hex accent color such as "#7c9cff".'),
        fields: z
          .array(
            z.object({
              key: z.string().describe('Plain key emitted by the model, e.g. "Location".'),
              label: z.string().describe('Display label shown in the rendered HTML card.'),
              exampleValue: z.string().describe('Sample value used for prompt instruction and live preview.'),
              display: z.enum(['text', 'badge', 'meter']).optional().default('text'),
            }),
          )
          .max(8)
          .optional()
          .describe('Up to 8 status fields. Defaults to theme-appropriate fields when omitted.'),
      },
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const result = generateStatusBarRegex(args);
      return jsonTextResult(result);
    },
  );

  // 4. lint_character_prompt
  server.registerTool(
    'lint_character_prompt',
    {
      title: 'Lint Character Prompt',
      description:
        'Analyze a character description or roleplay system prompt for clarity, macro formatting, POV conflicts, negative-constraint overload, duplicate rules, token bloat, and opening-message user god-moding.',
      inputSchema: {
        prompt: z.string().describe('Character description or system prompt to lint.'),
        characterName: z.string().optional().describe('Optional character name to verify references.'),
        firstMessage: z
          .string()
          .optional()
          .describe('Optional opening message to check for writing actions/dialogue for {{user}}.'),
      },
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const result = lintCharacterPrompt(args);
      return jsonTextResult(result);
    },
  );

  // 5. get_rubii_platform_guide
  server.registerTool(
    'get_rubii_platform_guide',
    {
      title: 'Get Rubii AI Platform Guide',
      description:
        'Return accurate public Rubii AI platform capabilities, supported languages, canonical URL patterns, creator workflow guidance, and machine-readable documentation links aligned with https://rubii.ai/llms.txt.',
      inputSchema: {
        topic: z
          .enum(['all', 'overview', 'capabilities', 'urls', 'citations', 'creator_workflows'])
          .optional()
          .default('all')
          .describe('Section of the Rubii AI platform guide to return.'),
      },
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ topic }) => {
      const result = getRubiiPlatformGuide(topic);
      return jsonTextResult(result);
    },
  );

  return server;
}

export {
  estimateRoleplayContext,
  generateStatusBarRegex,
  getRubiiPlatformGuide,
  lintCharacterPrompt,
  validateCharacterCard,
};
