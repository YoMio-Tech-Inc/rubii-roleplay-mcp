import { estimateTokens, formatWindowLabel, STANDARD_CONTEXT_WINDOWS } from './tokens.js';

export interface CardDiagnostic {
  code: string;
  severity: 'error' | 'warning' | 'info';
  field: string;
  message: string;
  suggestion?: string;
}

export interface ValidateCharacterCardResult {
  valid: boolean;
  specVersion: 'v1' | 'v2' | 'v3' | 'unknown';
  characterName: string | null;
  errors: CardDiagnostic[];
  warnings: CardDiagnostic[];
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
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function validateCharacterCard(
  input: string | Record<string, unknown>,
  strict = false,
): ValidateCharacterCardResult {
  const errors: CardDiagnostic[] = [];
  const warnings: CardDiagnostic[] = [];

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

  let specVersion: 'v1' | 'v2' | 'v3' | 'unknown' = 'unknown';
  if (raw.spec === 'chara_card_v3' && isRecord(raw.data)) {
    specVersion = 'v3';
  } else if (raw.spec === 'chara_card_v2' && isRecord(raw.data)) {
    specVersion = 'v2';
  } else if (
    typeof raw.name === 'string' &&
    (typeof raw.description === 'string' || typeof raw.first_mes === 'string')
  ) {
    specVersion = 'v1';
    warnings.push({
      code: 'LEGACY_V1_SCHEMA',
      severity: 'warning',
      field: 'spec',
      message: 'Legacy V1 schema detected. Upgrading to Character Card V2 or V3 is recommended.',
    });
  } else {
    errors.push({
      code: 'UNKNOWN_SPEC',
      severity: 'error',
      field: 'spec',
      message:
        'Unrecognized schema. Expected spec "chara_card_v2" / "chara_card_v3" with a data object, or V1 root fields.',
    });
    return emptyFailure(errors, warnings);
  }

  if (specVersion === 'v2' && raw.spec_version !== '2.0') {
    warnings.push({
      code: 'SPEC_VERSION_MISMATCH',
      severity: 'warning',
      field: 'spec_version',
      message: `Expected spec_version "2.0" for chara_card_v2, got ${JSON.stringify(raw.spec_version)}.`,
    });
  }
  if (specVersion === 'v3' && raw.spec_version !== '3.0') {
    warnings.push({
      code: 'SPEC_VERSION_MISMATCH',
      severity: 'warning',
      field: 'spec_version',
      message: `Expected spec_version "3.0" for chara_card_v3, got ${JSON.stringify(raw.spec_version)}.`,
    });
  }

  const data = specVersion === 'v1' ? raw : (raw.data as Record<string, unknown>);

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
      message: 'Required field "name" is missing or empty.',
    });
  }
  if (!description.trim()) {
    errors.push({
      code: 'MISSING_DESCRIPTION',
      severity: 'error',
      field: 'data.description',
      message: 'Required field "description" is missing or empty.',
    });
  }
  if (!firstMes.trim()) {
    warnings.push({
      code: 'EMPTY_FIRST_MES',
      severity: 'warning',
      field: 'data.first_mes',
      message: 'Opening message "first_mes" is empty.',
      suggestion: 'Add an engaging opening scene so models match the intended tone from turn 1.',
    });
  }

  for (const arrKey of ['tags', 'alternate_greetings', 'group_only_greetings'] as const) {
    const val = data[arrKey];
    if (val !== undefined && (!Array.isArray(val) || !val.every((x) => typeof x === 'string'))) {
      errors.push({
        code: 'INVALID_ARRAY_FIELD',
        severity: 'error',
        field: `data.${arrKey}`,
        message: `Field "${arrKey}" must be an array of strings.`,
      });
    }
  }

  // Macro consistency checks across primary fields
  for (const [field, text] of [
    ['data.description', description],
    ['data.personality', personality],
    ['data.scenario', scenario],
    ['data.first_mes', firstMes],
    ['data.mes_example', mesExample],
  ] as const) {
    if (/(?<!\{)\{(?:char|user)\}(?!\})/i.test(text)) {
      warnings.push({
        code: 'SINGLE_BRACE_MACRO',
        severity: 'warning',
        field,
        message: 'Single-brace `{char}` or `{user}` macro found.',
        suggestion: 'Replace with standard `{{char}}` and `{{user}}`.',
      });
    }
    const openBraces = (text.match(/\{\{/g) ?? []).length;
    const closeBraces = (text.match(/\}\}/g) ?? []).length;
    if (openBraces !== closeBraces) {
      errors.push({
        code: 'UNBALANCED_MACROS',
        severity: 'error',
        field,
        message: `Unbalanced macro delimiters (${openBraces} "{{" vs ${closeBraces} "}}").`,
      });
    }
  }

  if (mesExample.trim().length > 0 && !mesExample.includes('<START>')) {
    warnings.push({
      code: 'MISSING_START_DELIMITER',
      severity: 'warning',
      field: 'data.mes_example',
      message: 'Example dialogue does not include `<START>` block delimiters.',
    });
  }

  // Validate Lorebook / character_book
  let lorebookConstantTokens = 0;
  let lorebookTriggeredTokens = 0;
  if (data.character_book !== undefined) {
    if (!isRecord(data.character_book) || !Array.isArray(data.character_book.entries)) {
      errors.push({
        code: 'INVALID_CHARACTER_BOOK',
        severity: 'error',
        field: 'data.character_book',
        message: '"character_book" must be an object containing an "entries" array.',
      });
    } else {
      data.character_book.entries.forEach((entry, idx) => {
        const prefix = `data.character_book.entries[${idx}]`;
        if (!isRecord(entry)) {
          errors.push({
            code: 'INVALID_LOREBOOK_ENTRY',
            severity: 'error',
            field: prefix,
            message: 'Lorebook entry must be an object.',
          });
          return;
        }
        const enabled = entry.enabled !== false;
        const constant = entry.constant === true;
        const content = asString(entry.content);
        if (!Array.isArray(entry.keys) || !entry.keys.every((k) => typeof k === 'string')) {
          errors.push({
            code: 'INVALID_LOREBOOK_KEYS',
            severity: 'error',
            field: `${prefix}.keys`,
            message: 'Lorebook "keys" must be an array of strings.',
          });
        } else if (enabled && !constant && entry.keys.filter((k) => k.trim().length > 0).length === 0) {
          warnings.push({
            code: 'LOREBOOK_NO_KEYS',
            severity: 'warning',
            field: `${prefix}.keys`,
            message: 'Enabled non-constant Lorebook entry has no trigger keys.',
          });
        }
        if (entry.use_regex === true && Array.isArray(entry.keys)) {
          for (const key of entry.keys) {
            if (typeof key !== 'string') continue;
            try {
              const m = key.match(/^\/(.+)\/([gimsuy]*)$/);
              if (m) new RegExp(m[1]!, m[2]);
              else new RegExp(key);
            } catch (err) {
              errors.push({
                code: 'INVALID_LOREBOOK_REGEX',
                severity: 'error',
                field: `${prefix}.keys`,
                message: `Invalid regex trigger "${key}": ${err instanceof Error ? err.message : String(err)}`,
              });
            }
          }
        }
        if (enabled && content.trim()) {
          const tok = estimateTokens(content);
          if (constant) lorebookConstantTokens += tok;
          else lorebookTriggeredTokens += tok;
        }
      });
    }
  }

  const byField: Record<string, { characters: number; estimatedTokens: number }> = {
    name: { characters: name.length, estimatedTokens: estimateTokens(name) },
    description: { characters: description.length, estimatedTokens: estimateTokens(description) },
    personality: { characters: personality.length, estimatedTokens: estimateTokens(personality) },
    scenario: { characters: scenario.length, estimatedTokens: estimateTokens(scenario) },
    system_prompt: { characters: systemPrompt.length, estimatedTokens: estimateTokens(systemPrompt) },
    post_history_instructions: {
      characters: postHistory.length,
      estimatedTokens: estimateTokens(postHistory),
    },
    first_mes: { characters: firstMes.length, estimatedTokens: estimateTokens(firstMes) },
    mes_example: { characters: mesExample.length, estimatedTokens: estimateTokens(mesExample) },
  };

  const permanentTokens =
    byField.name!.estimatedTokens +
    byField.description!.estimatedTokens +
    byField.personality!.estimatedTokens +
    byField.scenario!.estimatedTokens +
    byField.system_prompt!.estimatedTokens +
    byField.post_history_instructions!.estimatedTokens +
    lorebookConstantTokens;

  const firstMessageTokens = byField.first_mes!.estimatedTokens;
  const exampleDialogueTokens = byField.mes_example!.estimatedTokens;
  const totalTokens =
    permanentTokens + firstMessageTokens + exampleDialogueTokens + lorebookTriggeredTokens;

  const contextWindows = STANDARD_CONTEXT_WINDOWS.map((windowTokens) => {
    const share = Number(((permanentTokens / windowTokens) * 100).toFixed(1));
    const status: 'optimal' | 'tight' | 'overloaded' =
      share <= 25 ? 'optimal' : share <= 45 ? 'tight' : 'overloaded';
    return {
      label: formatWindowLabel(windowTokens),
      windowTokens,
      permanentSharePercent: share,
      status,
    };
  });

  const valid = errors.length === 0 && (!strict || warnings.length === 0);

  return {
    valid,
    specVersion,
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
  };
}

function emptyFailure(
  errors: CardDiagnostic[],
  warnings: CardDiagnostic[],
): ValidateCharacterCardResult {
  return {
    valid: false,
    specVersion: 'unknown',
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
      contextWindows: [],
    },
  };
}
