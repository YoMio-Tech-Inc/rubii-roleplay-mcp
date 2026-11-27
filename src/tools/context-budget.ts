import { estimateTokens, formatWindowLabel, STANDARD_CONTEXT_WINDOWS } from './tokens.js';

export interface LorebookBudgetItem {
  name?: string;
  content: string;
  constant?: boolean;
  active?: boolean;
}

export interface EstimateRoleplayContextInput {
  description?: string;
  personality?: string;
  scenario?: string;
  systemPrompt?: string;
  postHistoryInstructions?: string;
  firstMessage?: string;
  memoText?: string;
  lorebookEntries?: LorebookBudgetItem[];
  historyTurns?: number;
  avgTokensPerTurn?: number;
  reservedOutputTokens?: number;
  contextWindows?: number[];
}

export interface WindowBudgetProjection {
  label: string;
  windowTokens: number;
  totalProjectedTokens: number;
  utilizationPercent: number;
  availableForHistoryTokens: number;
  maxSustainableTurns: number;
  evictedTurns: number;
  status: 'comfortable' | 'tight' | 'overflow';
}

export interface EstimateRoleplayContextResult {
  breakdown: {
    characterCardTokens: number;
    memoTokens: number;
    constantLorebookTokens: number;
    activeTriggeredLorebookTokens: number;
    inactiveLorebookTokens: number;
    firstMessageTokens: number;
    historyTokens: number;
    reservedOutputTokens: number;
    fixedOverheadTokens: number;
    totalProjectedTokens: number;
  };
  assumptions: {
    historyTurns: number;
    avgTokensPerTurn: number;
    reservedOutputTokens: number;
  };
  windows: WindowBudgetProjection[];
  recommendations: string[];
}

export function estimateRoleplayContext(
  input: EstimateRoleplayContextInput,
): EstimateRoleplayContextResult {
  const historyTurns = Math.max(0, Math.floor(input.historyTurns ?? 20));
  const avgTokensPerTurn = Math.max(20, Math.floor(input.avgTokensPerTurn ?? 220));
  const reservedOutputTokens = Math.max(64, Math.floor(input.reservedOutputTokens ?? 512));
  const contextWindows =
    input.contextWindows && input.contextWindows.length > 0
      ? input.contextWindows
      : [...STANDARD_CONTEXT_WINDOWS];

  const characterCardTokens =
    estimateTokens(input.description ?? '') +
    estimateTokens(input.personality ?? '') +
    estimateTokens(input.scenario ?? '') +
    estimateTokens(input.systemPrompt ?? '') +
    estimateTokens(input.postHistoryInstructions ?? '');

  const memoTokens = estimateTokens(input.memoText ?? '');
  const firstMessageTokens = estimateTokens(input.firstMessage ?? '');

  let constantLorebookTokens = 0;
  let activeTriggeredLorebookTokens = 0;
  let inactiveLorebookTokens = 0;

  for (const entry of input.lorebookEntries ?? []) {
    const tok = estimateTokens(entry.content);
    if (entry.constant) {
      constantLorebookTokens += tok;
    } else if (entry.active !== false) {
      activeTriggeredLorebookTokens += tok;
    } else {
      inactiveLorebookTokens += tok;
    }
  }

  const historyTokens = historyTurns * avgTokensPerTurn;
  const fixedOverheadTokens =
    characterCardTokens +
    memoTokens +
    constantLorebookTokens +
    activeTriggeredLorebookTokens +
    firstMessageTokens;
  const totalProjectedTokens = fixedOverheadTokens + historyTokens + reservedOutputTokens;

  const windows: WindowBudgetProjection[] = contextWindows.map((windowTokens) => {
    const availableForHistoryTokens = Math.max(
      0,
      windowTokens - fixedOverheadTokens - reservedOutputTokens,
    );
    const maxSustainableTurns = Math.floor(availableForHistoryTokens / avgTokensPerTurn);
    const evictedTurns = Math.max(0, historyTurns - maxSustainableTurns);
    const utilizationPercent = Number(((totalProjectedTokens / windowTokens) * 100).toFixed(1));

    let status: WindowBudgetProjection['status'];
    if (totalProjectedTokens <= windowTokens * 0.75) {
      status = 'comfortable';
    } else if (totalProjectedTokens <= windowTokens) {
      status = 'tight';
    } else {
      status = 'overflow';
    }

    return {
      label: formatWindowLabel(windowTokens),
      windowTokens,
      totalProjectedTokens,
      utilizationPercent,
      availableForHistoryTokens,
      maxSustainableTurns,
      evictedTurns,
      status,
    };
  });

  const recommendations: string[] = [];
  if (characterCardTokens > 2000) {
    recommendations.push(
      `Static character fields use ~${characterCardTokens} tokens. Move secondary locations, factions, and backstory into keyword-triggered Lorebook entries to reclaim context for live dialogue.`,
    );
  }
  if (constantLorebookTokens > 800) {
    recommendations.push(
      `Always-on Lorebook entries consume ~${constantLorebookTokens} tokens every turn. Convert situational lore entries from constant=true to keyword-triggered.`,
    );
  }
  if (historyTurns >= 30 && memoTokens === 0) {
    recommendations.push(
      'For long multi-arc sessions (30+ turns), summarize settled plot milestones into an editable long-story Memo so older turns can roll off without losing continuity.',
    );
  }
  const smallest = windows[0];
  if (smallest && smallest.status === 'overflow') {
    recommendations.push(
      `Projected usage (${totalProjectedTokens} tokens) exceeds the ${smallest.label} window by ${totalProjectedTokens - smallest.windowTokens} tokens (${smallest.evictedTurns} oldest turns evicted). Switch to a 16K+ model window or trim fixed prompt fields.`,
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Context budget looks healthy across all target windows with ample headroom for dialogue history.',
    );
  }

  return {
    breakdown: {
      characterCardTokens,
      memoTokens,
      constantLorebookTokens,
      activeTriggeredLorebookTokens,
      inactiveLorebookTokens,
      firstMessageTokens,
      historyTokens,
      reservedOutputTokens,
      fixedOverheadTokens,
      totalProjectedTokens,
    },
    assumptions: {
      historyTurns,
      avgTokensPerTurn,
      reservedOutputTokens,
    },
    windows,
    recommendations,
  };
}
