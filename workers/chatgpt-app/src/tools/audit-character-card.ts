import { estimateTokens, formatWindowLabel, STANDARD_CONTEXT_WINDOWS } from './tokens.js';

export interface AuditDiagnostic {
  code: string;
  severity: 'error' | 'warning' | 'info';
  field: string;
  message: string;
  suggestion?: string;
}

export interface AuditCharacterCardResult {
  valid: boolean;
  detectedFormat: 'v1' | 'v2' | 'v3' | 'cai_definition' | 'unknown';
  characterName: string | null;
  errors: AuditDiagnostic[];
  warnings: AuditDiagnostic[];
  tokenSummary: {
    permanentTokens: number;
    firstMessageTokens: number;
    exampleDialogueTokens: number;
    lorebookConstantTokens: number;
    lorebookTriggeredTokens: number;
    totalTokens: number;
    byField: Record<string, { characters: number; estimatedTokens: number }>;
    contextWindows: Array<{
      label: string;
      windowTokens: number;
      permanentSharePercent: number;
      status: 'optimal' | 'tight' | 'overloaded';
    }>;
  };
  normalizedV2Draft?: {
    spec: 'chara_card_v2';
    spec_version: '2.0';
    data: {
      name: string;
      description: string;
      personality: string;
      scenario: string;
      first_mes: string;
      mes_example: string;
      system_prompt: string;
      tags: string[];
    };
  };
  converterToolLink: {
    label: string;
    url: string;
  };
}

const CONVERTER_URL =
  'https://rubii.ai/tools/character-card-converter?utm_source=chatgpt_app&utm_medium=apps_sdk&utm_campaign=audit_card';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isCaiExportShape(raw: Record<string, unknown>): boolean {
  const hasName =
    typeof raw.char_name === 'string' ||
    typeof raw.participant__name === 'string' ||
    typeof raw.name === 'string';
  const hasCaiFields =
    typeof raw.char_persona === 'string' ||
    typeof raw.world_scenario === 'string' ||
    typeof raw.char_greeting === 'string' ||
    typeof raw.definition === 'string' ||
    typeof raw.greeting === 'string' ||
    typeof raw.example_dialogue === 'string';
  return hasName && hasCaiFields && !('spec' in raw);
}

function emptyFailure(errors: AuditDiagnostic[], warnings: AuditDiagnostic[]): AuditCharacterCardResult {
  return {
    valid: false,
    detectedFormat: 'unknown',
    characterName: null,
    errors,
    warnings,
    tokenSummary: {
      permanentTokens: 0,
      firstMessageTokens: 0,
      exampleDialogueTokens: 0,
      lorebookConstantTokens: 0,
      lorebookTriggeredTokens: 0,
      totalTokens: 0,
      byField: {},
      contextWindows: STANDARD_CONTEXT_WINDOWS.map((w) => ({
        label: formatWindowLabel(w),
        windowTokens: w,
        permanentSharePercent: 0,
        status: 'optimal',
      })),
    },
    converterToolLink: {
      label: 'Open Rubii Free Character Card Converter & Token Calculator',
      url: CONVERTER_URL,
    },
  };
}

export function auditCharacterCard(
  input: string | Record<string, unknown>,
  strict = false,
): AuditCharacterCardResult {
  const errors: AuditDiagnostic[] = [];
  const warnings: AuditDiagnostic[] = [];

  let raw: unknown = input;
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input);
    } catch (err) {
      errors.push({
        code: 'INVALID_JSON',
        severity: 'error',
        field: '$',
        message: `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
        suggestion: 'Ensure the payload is valid UTF-8 JSON with double-quoted keys and escaped line breaks.',
      });
      return emptyFailure(errors, warnings);
    }
  }

  if (!isRecord(raw)) {
    errors.push({
      code: 'ROOT_NOT_OBJECT',
      severity: 'error',
      field: '$',
      message: 'Character card payload must be a JSON object.',
    });
    return emptyFailure(errors, warnings);
  }

  let detectedFormat: AuditCharacterCardResult['detectedFormat'] = 'unknown';
  let data: Record<string, unknown> = {};
  let normalizedV2Draft: AuditCharacterCardResult['normalizedV2Draft'];

  if (raw.spec === 'chara_card_v3' && isRecord(raw.data)) {
    detectedFormat = 'v3';
    data = raw.data;
    if (raw.spec_version !== '3.0') {
      warnings.push({
        code: 'SPEC_VERSION_MISMATCH',
        severity: 'warning',
        field: 'spec_version',
        message: `Expected spec_version "3.0" for chara_card_v3, got ${JSON.stringify(raw.spec_version)}.`,
      });
    }
  } else if (raw.spec === 'chara_card_v2' && isRecord(raw.data)) {
    detectedFormat = 'v2';
    data = raw.data;
    if (raw.spec_version !== '2.0') {
      warnings.push({
        code: 'SPEC_VERSION_MISMATCH',
        severity: 'warning',
        field: 'spec_version',
        message: `Expected spec_version "2.0" for chara_card_v2, got ${JSON.stringify(raw.spec_version)}.`,
      });
    }
  } else if (isCaiExportShape(raw)) {
    detectedFormat = 'cai_definition';
    const caiName =
      asString(raw.char_name).trim() ||
      asString(raw.name).trim() ||
      asString(raw.participant__name).trim();
    const caiTitle = asString(raw.title).trim();
    const caiDesc = [caiTitle, asString(raw.description).trim(), asString(raw.char_persona).trim()]
      .filter(Boolean)
      .join('\n\n');
    const caiScenario = asString(raw.world_scenario).trim() || asString(raw.scenario).trim();
    const caiGreeting = asString(raw.char_greeting).trim() || asString(raw.greeting).trim();
    const caiExample =
      asString(raw.example_dialogue).trim() || asString(raw.definition).trim();

    data = {
      name: caiName,
      description: caiDesc,
      personality: asString(raw.char_persona).trim(),
      scenario: caiScenario,
      first_mes: caiGreeting,
      mes_example: caiExample,
      system_prompt: '',
      tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === 'string') : [],
    };

    warnings.push({
      code: 'CAI_DEFINITION_NORMALIZED',
      severity: 'warning',
      field: 'spec',
      message:
        'Detected a legacy character export format (char_name / greeting / definition). Mapped fields to a standard Character Card V2 draft.',
      suggestion:
        'Review the generated normalizedV2Draft and replace {{random_user_1}} placeholders with {{user}} if present.',
    });

    normalizedV2Draft = {
      spec: 'chara_card_v2',
      spec_version: '2.0',
      data: {
        name: caiName || 'Untitled Character',
        description: caiDesc,
        personality: asString(data.personality),
        scenario: caiScenario,
        first_mes: caiGreeting,
        mes_example: caiExample.replace(/\{\{random_user_\d+\}\}/gi, '{{user}}'),
        system_prompt: '',
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
      },
    };
  } else if (
    typeof raw.name === 'string' &&
    (typeof raw.description === 'string' || typeof raw.first_mes === 'string')
  ) {
    detectedFormat = 'v1';
    data = raw;
    warnings.push({
      code: 'LEGACY_V1_SCHEMA',
      severity: 'warning',
      field: 'spec',
      message: 'Legacy V1 schema detected. Upgrading to Character Card V2 or V3 is recommended.',
    });
    normalizedV2Draft = {
      spec: 'chara_card_v2',
      spec_version: '2.0',
      data: {
        name: asString(raw.name).trim(),
        description: asString(raw.description),
        personality: asString(raw.personality),
        scenario: asString(raw.scenario),
        first_mes: asString(raw.first_mes),
        mes_example: asString(raw.mes_example),
        system_prompt: '',
        tags: [],
      },
    };
  } else {
    errors.push({
      code: 'UNKNOWN_SPEC',
      severity: 'error',
      field: 'spec',
      message:
        'Unrecognized character format. Expected chara_card_v2, chara_card_v3, V1 root fields, or a character definition export (char_name / greeting / definition).',
    });
    return emptyFailure(errors, warnings);
  }

  const name = asString(data.name).trim();
  const description = asString(data.description);
  const personality = asString(data.personality);
  const scenario = asString(data.scenario);
  const firstMes = asString(data.first_mes);
  const mesExample = asString(data.mes_example);
  const systemPrompt = asString(data.system_prompt);
  const postHistory = asString(data.post_history_instructions);

  if (!name) {
    errors.push({
      code: 'MISSING_NAME',
      severity: 'error',
      field: 'data.name',
      message: 'Character name is required and must be a non-empty string.',
    });
  }

  if (!description.trim() && !personality.trim() && !mesExample.trim()) {
    errors.push({
      code: 'EMPTY_CHARACTER_DEFINITION',
      severity: 'error',
      field: 'data.description',
      message: 'At least one of description, personality, or example dialogue must be non-empty.',
    });
  }

  if (!firstMes.trim()) {
    warnings.push({
      code: 'MISSING_FIRST_MESSAGE',
      severity: 'warning',
      field: 'data.first_mes',
      message: 'Opening greeting (first_mes) is empty; opening scenes strongly anchor prose style and pacing.',
      suggestion: 'Add a 2–3 paragraph opening scene that sets atmosphere and ends with a clear cue for {{user}}.',
    });
  }

  // Macro & placeholder audit
  const allTextFields: Array<[string, string]> = [
    ['description', description],
    ['personality', personality],
    ['scenario', scenario],
    ['first_mes', firstMes],
    ['mes_example', mesExample],
    ['system_prompt', systemPrompt],
    ['post_history_instructions', postHistory],
  ];

  for (const [fieldName, text] of allTextFields) {
    if (!text) continue;
    if (/\{(?:char|user)\}(?!\})|\{(?!\{)(?:char|user)\}\}/i.test(text)) {
      warnings.push({
        code: 'MALFORMED_MACRO',
        severity: 'warning',
        field: `data.${fieldName}`,
        message: `Possible malformed macro in ${fieldName}. Use double curly braces: {{char}} and {{user}}.`,
      });
    }
    if (/\{\{random_user_\d+\}\}/i.test(text)) {
      warnings.push({
        code: 'LEGACY_RANDOM_USER_MACRO',
        severity: 'warning',
        field: `data.${fieldName}`,
        message: `Found legacy {{random_user_*}} placeholder in ${fieldName}.`,
        suggestion: 'Replace with {{user}} for clean portability across Rubii AI and V2/V3 readers.',
      });
    }
  }

  // Check for user god-moding in opening message
  if (firstMes && /(?:you\s+(?:say|reply|nod|walk|grab|decide|think|feel)|\{\{user\}\}\s+(?:says|replies|nods|decides))/i.test(firstMes)) {
    warnings.push({
      code: 'FIRST_MESSAGE_USER_GODMODING',
      severity: 'warning',
      field: 'data.first_mes',
      message: 'Opening scene appears to narrate actions, thoughts, or dialogue for {{user}}.',
      suggestion: 'Keep the opening focused on {{char}} and the world so the reader decides their own reaction.',
    });
  }

  // Lorebook / character_book audit
  let lorebookConstantTokens = 0;
  let lorebookTriggeredTokens = 0;
  const book = data.character_book;
  if (book !== undefined && book !== null) {
    if (!isRecord(book)) {
      errors.push({
        code: 'INVALID_CHARACTER_BOOK',
        severity: 'error',
        field: 'data.character_book',
        message: 'character_book must be an object containing an entries array.',
      });
    } else if (book.entries !== undefined) {
      const entries = Array.isArray(book.entries)
        ? book.entries
        : isRecord(book.entries)
          ? Object.values(book.entries)
          : null;

      if (!entries) {
        errors.push({
          code: 'INVALID_LOREBOOK_ENTRIES',
          severity: 'error',
          field: 'data.character_book.entries',
          message: 'character_book.entries must be an array or keyed object.',
        });
      } else {
        entries.forEach((entry, idx) => {
          if (!isRecord(entry)) {
            errors.push({
              code: 'INVALID_LOREBOOK_ENTRY',
              severity: 'error',
              field: `data.character_book.entries[${idx}]`,
              message: 'Lorebook entry must be an object.',
            });
            return;
          }
          const enabled = entry.enabled !== false;
          const content = asString(entry.content);
          const keys = Array.isArray(entry.keys)
            ? entry.keys.filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
            : [];
          const isConstant = entry.constant === true;

          if (!content.trim()) {
            warnings.push({
              code: 'EMPTY_LOREBOOK_CONTENT',
              severity: 'warning',
              field: `data.character_book.entries[${idx}].content`,
              message: 'Lorebook entry has empty content.',
            });
          }

          if (enabled && !isConstant && keys.length === 0) {
            warnings.push({
              code: 'UNREACHABLE_LOREBOOK_ENTRY',
              severity: 'warning',
              field: `data.character_book.entries[${idx}].keys`,
              message: 'Enabled non-constant Lorebook entry has no trigger keys and will never activate.',
            });
          }

          if (entry.use_regex === true) {
            for (const key of keys) {
              try {
                new RegExp(key);
              } catch (err) {
                errors.push({
                  code: 'INVALID_LOREBOOK_REGEX',
                  severity: 'error',
                  field: `data.character_book.entries[${idx}].keys`,
                  message: `Invalid regex trigger "${key}": ${err instanceof Error ? err.message : String(err)}`,
                });
              }
            }
          }

          if (enabled && content.trim()) {
            const entryTokens = estimateTokens(content);
            if (isConstant) {
              lorebookConstantTokens += entryTokens;
            } else {
              lorebookTriggeredTokens += entryTokens;
            }
          }
        });
      }
    }
  }

  // Regex scripts audit (extensions.regex_scripts)
  const extensions = isRecord(data.extensions) ? data.extensions : null;
  if (extensions && Array.isArray(extensions.regex_scripts)) {
    extensions.regex_scripts.forEach((script, idx) => {
      if (!isRecord(script)) return;
      const findRegex = asString(script.findRegex);
      if (!findRegex) return;
      try {
        const slashMatch = /^\/(.+)\/([gimsuy]*)$/.exec(findRegex);
        if (slashMatch) {
          new RegExp(slashMatch[1] ?? '', slashMatch[2] ?? '');
        } else {
          new RegExp(findRegex);
        }
      } catch (err) {
        errors.push({
          code: 'INVALID_REGEX_SCRIPT',
          severity: 'error',
          field: `data.extensions.regex_scripts[${idx}].findRegex`,
          message: `Regex syntax error: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    });
  }

  // Token accounting
  const byField: Record<string, { characters: number; estimatedTokens: number }> = {};
  for (const [fieldName, text] of allTextFields) {
    byField[fieldName] = {
      characters: text.length,
      estimatedTokens: estimateTokens(text),
    };
  }

  const permanentTokens =
    (byField.description?.estimatedTokens ?? 0) +
    (byField.personality?.estimatedTokens ?? 0) +
    (byField.scenario?.estimatedTokens ?? 0) +
    (byField.system_prompt?.estimatedTokens ?? 0) +
    (byField.post_history_instructions?.estimatedTokens ?? 0) +
    lorebookConstantTokens;

  const firstMessageTokens = byField.first_mes?.estimatedTokens ?? 0;
  const exampleDialogueTokens = byField.mes_example?.estimatedTokens ?? 0;
  const totalTokens =
    permanentTokens + firstMessageTokens + exampleDialogueTokens + lorebookTriggeredTokens;

  const contextWindows = STANDARD_CONTEXT_WINDOWS.map((windowTokens) => {
    const share = Number(((permanentTokens / windowTokens) * 100).toFixed(1));
    let status: 'optimal' | 'tight' | 'overloaded' = 'optimal';
    if (share >= 45) status = 'overloaded';
    else if (share >= 28) status = 'tight';
    return {
      label: formatWindowLabel(windowTokens),
      windowTokens,
      permanentSharePercent: share,
      status,
    };
  });

  if (permanentTokens > 6000) {
    warnings.push({
      code: 'HEAVY_PERMANENT_TOKENS',
      severity: 'warning',
      field: 'data.description',
      message: `Permanent prompt overhead is ~${permanentTokens} tokens, which consumes over 24% of a 24K context window before conversation history starts.`,
      suggestion:
        'Move secondary world lore into keyword-triggered Lorebook entries and keep active plot facts in an editable Story Memo.',
    });
  }

  const valid = errors.length === 0 && (!strict || warnings.length === 0);

  return {
    valid,
    detectedFormat,
    characterName: name || null,
    errors,
    warnings,
    tokenSummary: {
      permanentTokens,
      firstMessageTokens,
      exampleDialogueTokens,
      lorebookConstantTokens,
      lorebookTriggeredTokens,
      totalTokens,
      byField,
      contextWindows,
    },
    ...(normalizedV2Draft ? { normalizedV2Draft } : {}),
    converterToolLink: {
      label: 'Open Rubii Free Character Card Converter & Token Calculator',
      url: CONVERTER_URL,
    },
  };
}
