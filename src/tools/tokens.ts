/**
 * Deterministic multi-script token estimator for offline LLM context planning.
 * Supports Latin/Cyrillic, CJK (Chinese/Japanese/Korean), and Southeast Asian (Thai) text.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;

  let tokens = 0;

  const cjkMatches = trimmed.match(
    /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/g,
  );
  tokens += (cjkMatches ? cjkMatches.length : 0) * 1.25;

  const seaMatches = trimmed.match(/[\u0e00-\u0e7f\u0e80-\u0eff\u1000-\u109f\u1780-\u17ff]/g);
  tokens += (seaMatches ? seaMatches.length : 0) * 0.75;

  const remainder = trimmed.replace(
    /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff\u0e00-\u0e7f\u0e80-\u0eff\u1000-\u109f\u1780-\u17ff]/g,
    ' ',
  );

  const segments = remainder.match(/[A-Za-z0-9_'\u00c0-\u024f\u0400-\u04ff]+|[^\s]/g);
  if (segments) {
    for (const seg of segments) {
      if (/^[A-Za-z0-9_'\u00c0-\u024f\u0400-\u04ff]+$/.test(seg)) {
        tokens += seg.length <= 5 ? 1 : Math.ceil(seg.length / 4);
      } else {
        tokens += 0.7;
      }
    }
  }

  const newlineCount = (trimmed.match(/\n/g) ?? []).length;
  tokens += newlineCount * 0.35;

  return Math.max(1, Math.ceil(tokens));
}

export const STANDARD_CONTEXT_WINDOWS = [8192, 16384, 24576, 32768] as const;

export function formatWindowLabel(tokens: number): string {
  return tokens % 1024 === 0 ? `${tokens / 1024}K` : `${tokens}`;
}
