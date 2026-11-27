import { estimateTokens, formatWindowLabel, STANDARD_CONTEXT_WINDOWS } from './tokens.js';

export interface LorebookBudgetEntry {
  name?: string;
  content: string;
  constant?: boolean;
  active?: boolean;
}

export interface CompareMemoryBudgetInput {
  description?: string;
  personality?: string;
  scenario?: string;
  systemPrompt?: string;
  postHistoryInstructions?: string;
  firstMessage?: string;
  memoText?: string;
  lorebookEntries?: LorebookBudgetEntry[];
  historyTurns?: number;
  avgTokensPerTurn?: number;
  reservedOutputTokens?: number;
  contextWindows?: number[];
}

export interface WindowBudgetProjection {
  label: string;
  windowTokens: number;
  usedTokens: number;
  remainingTokens: number;
  utilizationPercent: number;
  maxHistoryTurnsBeforePruning: number;
  status: 'healthy' | 'tight' | 'overflow';
  memoStrategy: string;
}

export interface CompareMemoryBudgetResult {
  breakdown: {
    characterPermanentTokens: number;
    constantLorebookTokens: number;
    activeTriggeredLorebookTokens: number;
    editableMemoTokens: number;
    firstMessageTokens: number;
    projectedHistoryTokens: number;
    reservedOutputTokens: number;
    totalProjectedTokens: number;
  };
  assumptions: {
    historyTurns: number;
    avgTokensPerTurn: number;
    reservedOutputTokens: number;
  };
  windows: WindowBudgetProjection[];
  recommendations: string[];
  memoryGuideLink: {
    label: string;
    url: string;
  };
}

const MEMORY_GUIDE_URL =
  'https://rubii.ai/ai-chat-with-memory?utm_source=chatgpt_app&utm_medium=apps_sdk&utm_campaign=memory_budget';

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function compareStoryMemoryBudget(
  input: CompareMemoryBudgetInput = {},
): CompareMemoryBudgetResult {
  const historyTurns = clampInt(input.historyTurns, 24, 0, 500);
  const avgTokensPerTurn = clampInt(input.avgTokensPerTurn, 240, 20, 4000);
  const reservedOutputTokens = clampInt(input.reservedOutputTokens, 600, 64, 8192);

  const characterPermanentTokens =
    estimateTokens(input.description ?? '') +
    estimateTokens(input.personality ?? '') +
    estimateTokens(input.scenario ?? '') +
    estimateTokens(input.systemPrompt ?? '') +
    estimateTokens(input.postHistoryInstructions ?? '');

  let constantLorebookTokens = 0;
  let activeTriggeredLorebookTokens = 0;
  for (const entry of input.lorebookEntries ?? []) {
    if (!entry || typeof entry.content !== 'string') continue;
    const t = estimateTokens(entry.content);
    if (entry.constant) {
      constantLorebookTokens += t;
    } else if (entry.active !== false) {
      activeTriggeredLorebookTokens += t;
    }
  }

  const editableMemoTokens = estimateTokens(input.memoText ?? '');
  const firstMessageTokens = estimateTokens(input.firstMessage ?? '');
  const projectedHistoryTokens = historyTurns * avgTokensPerTurn;

  const fixedOverhead =
    characterPermanentTokens +
    constantLorebookTokens +
    activeTriggeredLorebookTokens +
    editableMemoTokens +
    firstMessageTokens +
    reservedOutputTokens;

  const totalProjectedTokens = fixedOverhead + projectedHistoryTokens;

  const targetWindows =
    Array.isArray(input.contextWindows) && input.contextWindows.length > 0
      ? input.contextWindows
          .filter((w) => typeof w === 'number' && Number.isFinite(w) && w >= 1024 && w <= 2_000_000)
          .map((w) => Math.round(w))
      : [...STANDARD_CONTEXT_WINDOWS];

  const windows: WindowBudgetProjection[] = targetWindows.map((windowTokens) => {
    const remainingTokens = windowTokens - totalProjectedTokens;
    const utilizationPercent = Number(((totalProjectedTokens / windowTokens) * 100).toFixed(1));
    const availableForHistory = Math.max(0, windowTokens - fixedOverhead);
    const maxHistoryTurnsBeforePruning = Math.floor(availableForHistory / avgTokensPerTurn);

    let status: WindowBudgetProjection['status'] = 'healthy';
    if (remainingTokens < 0) status = 'overflow';
    else if (utilizationPercent >= 80) status = 'tight';

    let memoStrategy = 'Keep active chapter beats and promises inside a 300–500 token editable Story Memo.';
    if (status === 'overflow') {
      memoStrategy =
        'History exceeds this window. Condense older chapters into concise bulleted Story Memo entries (facts, promises, locations, items) and shift static lore into keyword-triggered entries.';
    } else if (status === 'tight') {
      memoStrategy =
        'Approaching pruning threshold. Refresh your Story Memo every 12–15 turns so Chapter 1 plot threads survive when older turns roll off.';
    }

    return {
      label: formatWindowLabel(windowTokens),
      windowTokens,
      usedTokens: totalProjectedTokens,
      remainingTokens,
      utilizationPercent,
      maxHistoryTurnsBeforePruning,
      status,
      memoStrategy,
    };
  });

  const recommendations: string[] = [];

  if (characterPermanentTokens + constantLorebookTokens > 4500) {
    recommendations.push(
      `Fixed prompt overhead is ~${characterPermanentTokens + constantLorebookTokens} tokens. Convert rarely referenced worldbuilding paragraphs into keyword-triggered Lorebook entries to preserve long-arc turn history.`,
    );
  }

  if (editableMemoTokens === 0 && historyTurns >= 15) {
    recommendations.push(
      'You have 15+ turns with no editable Story Memo yet. Adding a compact 250–450 token Story Memo (promises made, relationship shifts, inventory, timeline) prevents long-story drift across chapters.',
    );
  } else if (editableMemoTokens > 1800) {
    recommendations.push(
      `Your Story Memo is ~${editableMemoTokens} tokens. Prune resolved minor scenes into 1-line milestones so the Memo stays sharp and leaves room for live dialogue.`,
    );
  }

  const w24k = windows.find((w) => w.windowTokens === 24576);
  if (w24k) {
    recommendations.push(
      `In a 24K context window, this setup holds up to ~${w24k.maxHistoryTurnsBeforePruning} live turns at ${avgTokensPerTurn} tokens/turn alongside your permanent character sheet and editable Story Memo.`,
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Context budget is well balanced. Continue updating your editable Story Memo at chapter boundaries to retain early plot hooks.',
    );
  }

  return {
    breakdown: {
      characterPermanentTokens,
      constantLorebookTokens,
      activeTriggeredLorebookTokens,
      editableMemoTokens,
      firstMessageTokens,
      projectedHistoryTokens,
      reservedOutputTokens,
      totalProjectedTokens,
    },
    assumptions: {
      historyTurns,
      avgTokensPerTurn,
      reservedOutputTokens,
    },
    windows,
    recommendations,
    memoryGuideLink: {
      label: 'Learn how Rubii AI 24K context + editable Story Memo works',
      url: MEMORY_GUIDE_URL,
    },
  };
}
