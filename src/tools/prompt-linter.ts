import { estimateTokens } from './tokens.js';

export interface PromptLintFinding {
  code: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  suggestion: string;
}

export interface LintCharacterPromptInput {
  prompt: string;
  characterName?: string;
  firstMessage?: string;
}

export interface LintCharacterPromptResult {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D';
  metrics: {
    characters: number;
    estimatedTokens: number;
    lineCount: number;
    negativeRuleCount: number;
    sectionHeadingCount: number;
  };
  findings: PromptLintFinding[];
}

export function lintCharacterPrompt(input: LintCharacterPromptInput): LintCharacterPromptResult {
  const prompt = input.prompt ?? '';
  const firstMessage = input.firstMessage ?? '';
  const findings: PromptLintFinding[] = [];

  const trimmed = prompt.trim();
  const estimatedTokens = estimateTokens(trimmed);
  const lines = trimmed ? trimmed.split(/\r?\n/) : [];
  const sectionHeadingCount = lines.filter((line) => /^\s*(?:#{1,4}\s+|\[[^\]]+\]|<[a-zA-Z0-9_-]+>)/.test(line)).length;
  const negativeRuleMatches = trimmed.match(/\b(?:never|do not|don't|must not|avoid|forbid|refuse to)\b/gi) ?? [];
  const negativeRuleCount = negativeRuleMatches.length;

  if (!trimmed) {
    findings.push({
      code: 'EMPTY_PROMPT',
      severity: 'error',
      message: 'Character prompt is empty.',
      suggestion: 'Provide core identity, voice, setting, and behavioral anchors.',
    });
  }

  // 1. Macro consistency
  if (/(?<!\{)\{(?:char|user)\}(?!\})/i.test(trimmed)) {
    findings.push({
      code: 'SINGLE_BRACE_MACRO',
      severity: 'warning',
      message: 'Found single-brace `{char}` or `{user}` macro.',
      suggestion: 'Use double-brace `{{char}}` and `{{user}}` so platforms substitute names cleanly.',
    });
  }

  if (/\{\{\s+(?:char|user)\s*\}\}|\{\{(?:char|user)\s+\}\}/i.test(trimmed)) {
    findings.push({
      code: 'WHITESPACE_IN_MACRO',
      severity: 'warning',
      message: 'Whitespace found inside `{{ char }}` or `{{ user }}`.',
      suggestion: 'Remove spaces inside braces: `{{char}}`, `{{user}}`.',
    });
  }

  const openBraces = (trimmed.match(/\{\{/g) ?? []).length;
  const closeBraces = (trimmed.match(/\}\}/g) ?? []).length;
  if (openBraces !== closeBraces) {
    findings.push({
      code: 'UNBALANCED_MACROS',
      severity: 'error',
      message: `Unbalanced macro delimiters (${openBraces} "{{" vs ${closeBraces} "}}").`,
      suggestion: 'Close every `{{...}}` placeholder cleanly.',
    });
  }

  // 2. Wall of text / structure
  if (trimmed.length > 1000 && sectionHeadingCount === 0 && lines.length < 4) {
    findings.push({
      code: 'UNSTRUCTURED_WALL_OF_TEXT',
      severity: 'warning',
      message: `Prompt is ${trimmed.length} characters with no clear sections or bullet points.`,
      suggestion: 'Break into clear headings (e.g., `## Identity`, `## Voice`, `## Setting`, `## Boundaries`) for sharper LLM adherence.',
    });
  }

  // 3. Negative-constraint overload
  if (negativeRuleCount >= 6) {
    findings.push({
      code: 'NEGATIVE_CONSTRAINT_OVERLOAD',
      severity: 'warning',
      message: `Detected ${negativeRuleCount} negative prohibitions ("never", "don't", "avoid").`,
      suggestion: 'LLMs follow positive behavioral anchors better than long "do not" lists. Rewrite key rules as what {{char}} actively does.',
    });
  }

  // 4. Conflicting POV instructions
  const asksFirstPerson = /\b(?:first[- ]person|write as "I"|use "I"\/"me")\b/i.test(trimmed);
  const asksThirdPerson = /\b(?:third[- ]person|use he\/she\/they|refer to \{\{char\}\} in third)\b/i.test(trimmed);
  if (asksFirstPerson && asksThirdPerson) {
    findings.push({
      code: 'CONFLICTING_POV',
      severity: 'error',
      message: 'Prompt mentions both first-person and third-person narration rules.',
      suggestion: 'Pick a single narrative perspective and match it in `first_mes` and `mes_example`.',
    });
  }

  // 5. Duplicate lines / redundant phrasing
  const normalizedLines = lines
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length >= 24);
  const seen = new Set<string>();
  let duplicateCount = 0;
  for (const line of normalizedLines) {
    if (seen.has(line)) duplicateCount++;
    seen.add(line);
  }
  if (duplicateCount > 0) {
    findings.push({
      code: 'DUPLICATE_INSTRUCTIONS',
      severity: 'warning',
      message: `Found ${duplicateCount} duplicated line(s) wasting permanent context tokens.`,
      suggestion: 'Consolidate repeated instructions into one concise statement.',
    });
  }

  // 6. Token bloat
  if (estimatedTokens > 1800) {
    findings.push({
      code: 'HEAVY_PERMANENT_PROMPT',
      severity: 'warning',
      message: `Prompt is ~${estimatedTokens} tokens, which can crowd out dialogue history in 8K windows.`,
      suggestion: 'Keep the core character sheet under ~1,200 tokens and offload world lore into keyword-triggered Lorebook entries.',
    });
  }

  // 7. Character name check
  if (
    input.characterName &&
    trimmed.length > 0 &&
    !trimmed.includes('{{char}}') &&
    !trimmed.toLowerCase().includes(input.characterName.trim().toLowerCase())
  ) {
    findings.push({
      code: 'MISSING_CHARACTER_REFERENCE',
      severity: 'info',
      message: `Prompt references neither "{{char}}" nor "${input.characterName}".`,
      suggestion: 'Anchor traits explicitly to `{{char}}` so models do not confuse character traits with `{{user}}`.',
    });
  }

  // 8. Opening message god-moding check
  if (
    firstMessage.trim().length > 0 &&
    (/\n\s*\{\{user\}\}\s*:/i.test(firstMessage) ||
      /(?:^|\n)\s*you\s+(?:say|reply|nod|walk|decide|tell)\b/i.test(firstMessage))
  ) {
    findings.push({
      code: 'FIRST_MESSAGE_GODMODING',
      severity: 'warning',
      message: 'First message appears to dictate dialogue or actions for `{{user}}`.',
      suggestion: 'Keep the opening focused on {{char}} and the environment, ending with an open hook for {{user}}.',
    });
  }

  let penalty = 0;
  for (const f of findings) {
    if (f.severity === 'error') penalty += 25;
    else if (f.severity === 'warning') penalty += 10;
    else penalty += 4;
  }

  const score = Math.max(0, 100 - penalty);
  const grade: LintCharacterPromptResult['grade'] =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'D';

  return {
    score,
    grade,
    metrics: {
      characters: trimmed.length,
      estimatedTokens,
      lineCount: lines.length,
      negativeRuleCount,
      sectionHeadingCount,
    },
    findings,
  };
}
