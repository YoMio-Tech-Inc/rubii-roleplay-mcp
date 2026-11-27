import { auditCharacterCard } from '../tools/audit-character-card.js';
import { buildStatusBarLayout, type BuildStatusBarInput } from '../tools/build-status-bar.js';
import {
  compareStoryMemoryBudget,
  type CompareMemoryBudgetInput,
} from '../tools/compare-memory-budget.js';
import { craftStoryWorld, type CraftStoryWorldInput } from '../tools/craft-story-world.js';
import { exploreRubiiGuides, type ExploreRubiiGuidesInput } from '../tools/explore-guides.js';
import {
  readWidgetResource,
  STATUS_BAR_WIDGET_URI,
  STORY_WORLD_WIDGET_URI,
  WIDGET_RESOURCES,
} from '../widgets/templates.js';

export const SERVER_NAME = 'rubii-story-worldbuilder';
export const SERVER_VERSION = '1.0.0';
export const SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'] as const;

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export interface McpToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
  _meta: Record<string, unknown>;
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'craft_story_world',
    title: 'Craft Interactive Story World & Opening Scene',
    description:
      'Generate a structured interactive fiction story world from a genre, atmosphere, and character dynamic—complete with world rules, character profile, a cinematic Scene One opening using {{user}}, three narrative branches, and a Character Card V2 draft ready to play on Rubii AI.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['genre'],
      properties: {
        genre: {
          type: 'string',
          description:
            'Story genre or setting, e.g. "urban fantasy", "wuxia xianxia", "cyber noir", "mystery bookshop", or "historical intrigue".',
        },
        atmosphere: {
          type: 'string',
          description:
            'Desired mood or sensory atmosphere, e.g. "rain-lit lantern alleys, slow-burn mystery".',
        },
        relationshipDynamic: {
          type: 'string',
          description:
            'Core interpersonal tension with {{user}}, e.g. "guarded rivals forced into an alliance" or "old friends reuniting after five years".',
        },
        protagonistHook: {
          type: 'string',
          description: 'Optional shared secret, promise, or inciting object that anchors Scene One.',
        },
        language: {
          type: 'string',
          enum: ['en', 'zh-hant', 'zh', 'ja', 'th', 'vi', 'ko'],
          description: 'Preferred language for CTA notes and guidance (default: "en").',
        },
        includeStatusBar: {
          type: 'boolean',
          description: 'Whether to include an optional <status> scene-tracker instruction in the system prompt.',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      securitySchemes: [{ type: 'noauth' }],
      ui: {
        resourceUri: STORY_WORLD_WIDGET_URI,
        visibility: ['model', 'app'],
      },
      'openai/outputTemplate': STORY_WORLD_WIDGET_URI,
      'openai/toolInvocation/invoking': 'Crafting story world…',
      'openai/toolInvocation/invoked': 'Story world ready',
    },
  },
  {
    name: 'build_status_bar_layout',
    title: 'Build Safe HTML/CSS Status Bar & Regex Layout',
    description:
      'Generate a sandbox-safe static HTML + inline CSS layout (novel chapter header, RPG HUD, cyber telemetry, phone chat thread, or wax-sealed letter), a verified capture-group regex rule, and an LLM formatting instruction block compatible with Rubii AI Styles & Regex.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        theme: {
          type: 'string',
          enum: ['minimal-card', 'fantasy-rpg', 'cyber-hud', 'novel-chapter', 'phone-chat', 'sealed-letter'],
          description: 'Visual preset style (default: "minimal-card").',
        },
        tagName: {
          type: 'string',
          description: 'XML-style wrapper tag name (alphanumeric, hyphen, or underscore; default: "status").',
        },
        title: {
          type: 'string',
          description: 'Header label displayed at the top of the card.',
        },
        accentColor: {
          type: 'string',
          description: 'Optional 6-digit hex accent color such as "#7c9cff".',
        },
        fields: {
          type: 'array',
          maxItems: 8,
          description: 'Up to 8 custom key/label/exampleValue rows. Uses theme defaults when omitted.',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['key', 'label', 'exampleValue'],
            properties: {
              key: { type: 'string', description: 'Plain key emitted by the model, e.g. "Location".' },
              label: { type: 'string', description: 'Display label shown on the card.' },
              exampleValue: { type: 'string', description: 'Sample value for prompt instruction and preview.' },
              display: {
                type: 'string',
                enum: ['text', 'badge', 'meter'],
                description: 'Visual presentation for the field value.',
              },
            },
          },
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      securitySchemes: [{ type: 'noauth' }],
      ui: {
        resourceUri: STATUS_BAR_WIDGET_URI,
        visibility: ['model', 'app'],
      },
      'openai/outputTemplate': STATUS_BAR_WIDGET_URI,
      'openai/toolInvocation/invoking': 'Building Styles & Regex layout…',
      'openai/toolInvocation/invoked': 'Status bar layout ready',
    },
  },
  {
    name: 'audit_character_card',
    title: 'Audit Character Card JSON & Context Fit',
    description:
      'Validate Character Card V1, V2 (chara_card_v2), V3 (chara_card_v3), or exported character definitions (char_name / greeting / definition) for schema completeness, Lorebook integrity, regex syntax, {{char}}/{{user}} macro correctness, opening-scene pacing, and 8K/16K/24K/32K token fit.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['card'],
      properties: {
        card: {
          oneOf: [{ type: 'string' }, { type: 'object' }],
          description: 'Character Card JSON string or object (V1, V2, V3, or exported character definition).',
        },
        strict: {
          type: 'boolean',
          description: 'When true, treat warnings as validation failures (default: false).',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      securitySchemes: [{ type: 'noauth' }],
      'openai/toolInvocation/invoking': 'Auditing character card…',
      'openai/toolInvocation/invoked': 'Character card audit complete',
    },
  },
  {
    name: 'compare_story_memory_budget',
    title: 'Compare Long-Story Context & Memo Memory Budget',
    description:
      'Estimate multi-turn interactive fiction context consumption across 8K, 16K, 24K, and 32K windows by breaking down permanent character sheets, constant/triggered Lorebook entries, editable Story Memo notes, and projected turn history.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        description: { type: 'string', description: 'Character description text.' },
        personality: { type: 'string', description: 'Character personality traits text.' },
        scenario: { type: 'string', description: 'Scenario or world setup text.' },
        systemPrompt: { type: 'string', description: 'Custom system prompt instructions.' },
        postHistoryInstructions: { type: 'string', description: 'Post-history instructions.' },
        firstMessage: { type: 'string', description: 'Opening scene message.' },
        memoText: { type: 'string', description: 'Editable Story Memo / chapter summary text.' },
        lorebookEntries: {
          type: 'array',
          description: 'Lorebook / Worldbook entries with constant or triggered active state.',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['content'],
            properties: {
              name: { type: 'string' },
              content: { type: 'string' },
              constant: { type: 'boolean' },
              active: { type: 'boolean' },
            },
          },
        },
        historyTurns: {
          type: 'integer',
          minimum: 0,
          maximum: 500,
          description: 'Projected number of conversation turns (default: 24).',
        },
        avgTokensPerTurn: {
          type: 'integer',
          minimum: 20,
          maximum: 4000,
          description: 'Average tokens per turn (default: 240).',
        },
        reservedOutputTokens: {
          type: 'integer',
          minimum: 64,
          maximum: 8192,
          description: 'Tokens reserved for model output (default: 600).',
        },
        contextWindows: {
          type: 'array',
          items: { type: 'integer', minimum: 1024, maximum: 2000000 },
          description: 'Target context window sizes in tokens (default: [8192, 16384, 24576, 32768]).',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      securitySchemes: [{ type: 'noauth' }],
      'openai/toolInvocation/invoking': 'Calculating story memory budget…',
      'openai/toolInvocation/invoked': 'Memory budget ready',
    },
  },
  {
    name: 'explore_rubii_guides',
    title: 'Explore Rubii AI Official Guides by Language',
    description:
      'Return canonical Rubii AI documentation, localized interactive fiction guides, Styles & Regex tutorials, character card tools, and legal/support links aligned with https://rubii.ai/llms.txt.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        language: {
          type: 'string',
          description:
            'Preferred user locale such as "en", "zh-hant", "zh", "ja", "th", "vi", "ko", "es", "pt", "ru", or "id".',
        },
        intent: {
          type: 'string',
          enum: [
            'all',
            'getting_started',
            'interactive_fiction',
            'styles_and_regex',
            'memory',
            'creator_rewards',
            'migration_tools',
            'legal_and_support',
          ],
          description: 'Specific guide category to filter by (default: "all").',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      securitySchemes: [{ type: 'noauth' }],
      'openai/toolInvocation/invoking': 'Loading Rubii AI guides…',
      'openai/toolInvocation/invoked': 'Guides ready',
    },
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function makeToolResult(summaryText: string, structured: Record<string, unknown>) {
  return {
    content: [
      {
        type: 'text',
        text: `${summaryText}\n\n${JSON.stringify(structured, null, 2)}`,
      },
    ],
    structuredContent: structured,
  };
}

function makeToolError(message: string) {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
  };
}

function executeTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case 'craft_story_world': {
      if (typeof args.genre !== 'string' || !args.genre.trim()) {
        return makeToolError('Missing required parameter "genre" (non-empty string).');
      }
      const result = craftStoryWorld(args as unknown as CraftStoryWorldInput);
      const summary = `Crafted "${result.worldTitle}" featuring ${result.characterProfile.name} (${result.characterProfile.role}), a Scene One opening, 3 story branches, and a Character Card V2 draft (~${result.estimatedPermanentTokens} permanent tokens).`;
      return makeToolResult(summary, result as unknown as Record<string, unknown>);
    }

    case 'build_status_bar_layout': {
      const result = buildStatusBarLayout(args as unknown as BuildStatusBarInput);
      const summary = `Built a sandbox-safe "${result.theme}" Styles & Regex layout for <${result.tagName}> (regex verified: ${result.verifiedMatch}).`;
      return makeToolResult(summary, result as unknown as Record<string, unknown>);
    }

    case 'audit_character_card': {
      if (args.card === undefined || args.card === null) {
        return makeToolError('Missing required parameter "card" (JSON string or object).');
      }
      if (typeof args.card !== 'string' && !isRecord(args.card)) {
        return makeToolError('Parameter "card" must be a JSON string or JSON object.');
      }
      const strict = typeof args.strict === 'boolean' ? args.strict : false;
      const result = auditCharacterCard(args.card, strict);
      const summary = `Audited character card (${result.detectedFormat}): valid=${result.valid}, errors=${result.errors.length}, warnings=${result.warnings.length}, permanentTokens=${result.tokenSummary.permanentTokens}.`;
      return makeToolResult(summary, result as unknown as Record<string, unknown>);
    }

    case 'compare_story_memory_budget': {
      const result = compareStoryMemoryBudget(args as unknown as CompareMemoryBudgetInput);
      const w24 = result.windows.find((w) => w.windowTokens === 24576);
      const summary = w24
        ? `Estimated ${result.breakdown.totalProjectedTokens} total tokens (${w24.utilizationPercent}% of 24K window; up to ~${w24.maxHistoryTurnsBeforePruning} live turns before pruning).`
        : `Estimated ${result.breakdown.totalProjectedTokens} total tokens across ${result.windows.length} context window(s).`;
      return makeToolResult(summary, result as unknown as Record<string, unknown>);
    }

    case 'explore_rubii_guides': {
      const result = exploreRubiiGuides(args as unknown as ExploreRubiiGuidesInput);
      const summary = `Returned ${result.guides.length} canonical Rubii AI guide link(s) for locale "${result.resolvedLocale}" (intent: ${result.intent}).`;
      return makeToolResult(summary, result as unknown as Record<string, unknown>);
    }

    default:
      return null;
  }
}

export function handleJsonRpcMessage(message: unknown): JsonRpcResponse | null {
  if (!isRecord(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: null,
      error: {
        code: -32600,
        message: 'Invalid Request: expected JSON-RPC 2.0 object with string method.',
      },
    };
  }

  const hasId = 'id' in message && message.id !== undefined;
  const id = (hasId ? (message.id as string | number | null) : null);
  const method = message.method;
  const params = isRecord(message.params) ? message.params : {};

  // JSON-RPC notifications have no id and require no JSON response body (HTTP 202)
  if (!hasId || method.startsWith('notifications/')) {
    return null;
  }

  switch (method) {
    case 'initialize': {
      const requested = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
      const protocolVersion = (SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
        ? requested
        : SUPPORTED_PROTOCOL_VERSIONS[0];

      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION,
          },
          instructions:
            'Rubii Story Worldbuilder helps writers and roleplay creators craft living interactive fiction worlds, build sandbox-safe Styles & Regex status bars, audit Character Card V1/V2/V3 JSON files, plan 24K story memory budgets, and locate canonical Rubii AI guides by language.',
        },
      };
    }

    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };

    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS,
        },
      };

    case 'tools/call': {
      const toolName = typeof params.name === 'string' ? params.name : '';
      const toolArgs = isRecord(params.arguments) ? params.arguments : {};
      if (!toolName) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Invalid params: missing tool "name".' },
        };
      }
      const output = executeTool(toolName, toolArgs);
      if (output === null) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
      }
      return { jsonrpc: '2.0', id, result: output };
    }

    case 'resources/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: WIDGET_RESOURCES,
        },
      };

    case 'resources/read': {
      const uri = typeof params.uri === 'string' ? params.uri : '';
      if (!uri) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Invalid params: missing resource "uri".' },
        };
      }
      const resource = readWidgetResource(uri);
      if (!resource) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32002, message: `Resource not found: ${uri}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [resource],
        },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Method not found: ${method}`,
        },
      };
  }
}
