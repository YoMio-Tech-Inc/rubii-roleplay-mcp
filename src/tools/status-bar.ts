/**
 * Generates sandbox-safe HTML/CSS status bar templates + tested regex rules
 * for roleplay chat interfaces (Rubii AI Styles & Regex, SillyTavern regex scripts, etc.).
 *
 * Security guarantees:
 * - Static HTML + inline CSS only (no <script>, no event handlers, no external URLs).
 * - Strict sanitization of tag names, field labels, and hex accent colors.
 */

export type StatusBarTheme = 'minimal-card' | 'fantasy-rpg' | 'cyber-hud' | 'novel-chapter';

export interface StatusBarField {
  key: string;
  label: string;
  exampleValue: string;
  display?: 'text' | 'badge' | 'meter';
}

export interface GenerateStatusBarInput {
  theme?: StatusBarTheme;
  tagName?: string;
  title?: string;
  accentColor?: string;
  fields?: StatusBarField[];
}

export interface GenerateStatusBarResult {
  theme: StatusBarTheme;
  tagName: string;
  regexPattern: string;
  regexFlags: string;
  htmlTemplate: string;
  promptInstruction: string;
  sampleModelOutput: string;
  renderedPreviewHtml: string;
  verifiedMatch: boolean;
  securityNotes: string[];
}

const DEFAULT_FIELDS: Record<StatusBarTheme, StatusBarField[]> = {
  'minimal-card': [
    { key: 'Location', label: 'Location', exampleValue: 'Observatory Reading Hall', display: 'text' },
    { key: 'Time', label: 'Time', exampleValue: 'Late Evening, Rain', display: 'badge' },
    { key: 'Mood', label: 'Mood', exampleValue: 'Focused & Curious', display: 'text' },
  ],
  'fantasy-rpg': [
    { key: 'Region', label: 'Region', exampleValue: 'Heron Cliff Archive', display: 'text' },
    { key: 'Chapter', label: 'Quest', exampleValue: 'The Uncharted Astrolabe', display: 'badge' },
    { key: 'Stamina', label: 'Stamina', exampleValue: '85/100', display: 'meter' },
    { key: 'Inventory', label: 'Key Item', exampleValue: 'Brass Compass', display: 'text' },
  ],
  'cyber-hud': [
    { key: 'Sector', label: 'SECTOR', exampleValue: 'Orbital Ring 04', display: 'badge' },
    { key: 'Signal', label: 'SIGNAL', exampleValue: '94% Nominal', display: 'meter' },
    { key: 'Objective', label: 'OBJECTIVE', exampleValue: 'Decrypt Star-Map Fragment', display: 'text' },
  ],
  'novel-chapter': [
    { key: 'Scene', label: 'Scene', exampleValue: 'Act II — Lanterns at Dusk', display: 'text' },
    { key: 'Weather', label: 'Atmosphere', exampleValue: 'Salt Mist & Distant Thunder', display: 'badge' },
    { key: 'Note', label: 'Story Note', exampleValue: 'The harbor gate closes at midnight', display: 'text' },
  ],
};

const THEME_DEFAULTS: Record<
  StatusBarTheme,
  { bg: string; border: string; text: string; muted: string; accent: string; font: string; radius: string }
> = {
  'minimal-card': {
    bg: '#16181f',
    border: '#2c3140',
    text: '#eef1f6',
    muted: '#9aa3b2',
    accent: '#7c9cff',
    font: 'system-ui, -apple-system, sans-serif',
    radius: '12px',
  },
  'fantasy-rpg': {
    bg: '#1c1712',
    border: '#7d623b',
    text: '#f5ebd6',
    muted: '#c4b18f',
    accent: '#d4a657',
    font: 'Georgia, Cambria, serif',
    radius: '8px',
  },
  'cyber-hud': {
    bg: '#0b1017',
    border: '#1c4f66',
    text: '#d8f3ff',
    muted: '#7ab3cc',
    accent: '#32d2ff',
    font: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    radius: '6px',
  },
  'novel-chapter': {
    bg: '#faf6ef',
    border: '#dfd3c0',
    text: '#2d241c',
    muted: '#746455',
    accent: '#9b4d37',
    font: 'Georgia, "Times New Roman", serif',
    radius: '10px',
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegexLiteral(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeTagName(raw?: string): string {
  const candidate = (raw ?? 'status').trim();
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(candidate)) {
    throw new Error(
      `Invalid tagName "${candidate}". Use 1-32 ASCII letters, digits, underscores, or hyphens starting with a letter.`,
    );
  }
  const blocked = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'link', 'meta']);
  if (blocked.has(candidate.toLowerCase())) {
    throw new Error(`Tag name "${candidate}" is reserved and not allowed for status blocks.`);
  }
  return candidate;
}

function sanitizeAccentColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    throw new Error(`Invalid accentColor "${trimmed}". Expected 6-digit hex color like "#7c9cff".`);
  }
  return trimmed;
}

function sanitizeFieldKey(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9 _-]/g, '');
  if (!cleaned) {
    throw new Error(`Field key "${raw}" must contain at least one alphanumeric character.`);
  }
  return cleaned;
}

export function generateStatusBarRegex(input: GenerateStatusBarInput = {}): GenerateStatusBarResult {
  const theme: StatusBarTheme = input.theme ?? 'minimal-card';
  const palette = THEME_DEFAULTS[theme];
  const tagName = sanitizeTagName(input.tagName);
  const accent = sanitizeAccentColor(input.accentColor, palette.accent);
  const rawFields = input.fields && input.fields.length > 0 ? input.fields : DEFAULT_FIELDS[theme];

  if (rawFields.length > 8) {
    throw new Error('Status bar supports at most 8 fields to keep chat layouts clean and readable.');
  }

  const fields = rawFields.map((f) => ({
    key: sanitizeFieldKey(f.key),
    label: f.label.trim() || sanitizeFieldKey(f.key),
    exampleValue: (f.exampleValue || '—').replace(/[\r\n<>|]/g, ' ').trim(),
    display: f.display ?? 'text',
  }));

  const headerTitle = escapeHtml((input.title ?? 'Scene Status').trim() || 'Scene Status');

  // Build regex pattern matching:
  // <status>
  // Key1: value1
  // Key2: value2
  // </status>
  const linePatterns = fields.map(
    (f) => `${escapeRegexLiteral(f.key)}\\s*:\\s*([^\\n<]+?)`,
  );
  const regexPattern = `<${escapeRegexLiteral(tagName)}>\\s*${linePatterns.join('\\s*\\n\\s*')}\\s*</${escapeRegexLiteral(tagName)}>`;
  const regexFlags = 'gi';

  const rowHtmlParts = fields.map((f, index) => {
    const groupRef = `$${index + 1}`;
    const safeLabel = escapeHtml(f.label);

    if (f.display === 'badge') {
      return [
        `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;">`,
        `<span style="color:${palette.muted};font-size:12px;letter-spacing:0.04em;">${safeLabel}</span>`,
        `<span style="background:${accent}22;color:${accent};border:1px solid ${accent}66;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:600;">${groupRef}</span>`,
        `</div>`,
      ].join('');
    }

    if (f.display === 'meter') {
      return [
        `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;">`,
        `<span style="color:${palette.muted};font-size:12px;letter-spacing:0.04em;">${safeLabel}</span>`,
        `<span style="color:${accent};font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;">${groupRef}</span>`,
        `</div>`,
      ].join('');
    }

    return [
      `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:4px 0;">`,
      `<span style="color:${palette.muted};font-size:12px;letter-spacing:0.04em;">${safeLabel}</span>`,
      `<span style="color:${palette.text};font-size:13px;text-align:right;">${groupRef}</span>`,
      `</div>`,
    ].join('');
  });

  const htmlTemplate = [
    `<div style="margin:12px 0;padding:12px 14px;background:${palette.bg};border:1px solid ${palette.border};border-left:3px solid ${accent};border-radius:${palette.radius};font-family:${palette.font};color:${palette.text};max-width:440px;box-sizing:border-box;">`,
    `<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:${accent};margin-bottom:6px;padding-bottom:6px;border-bottom:1px solid ${palette.border};">${headerTitle}</div>`,
    ...rowHtmlParts,
    `</div>`,
  ].join('');

  const sampleBlock = [
    `<${tagName}>`,
    ...fields.map((f) => `${f.key}: ${f.exampleValue}`),
    `</${tagName}>`,
  ].join('\n');

  const promptInstruction = [
    `At the end of every reply, append a single status block using this exact structure (one field per line, plain text only):`,
    sampleBlock,
  ].join('\n\n');

  const sampleModelOutput = `The brass astrolabe clicks into alignment as the rain eases outside.\n\n${sampleBlock}`;
  const matcher = new RegExp(regexPattern, regexFlags);
  const verifiedMatch = matcher.test(sampleModelOutput);
  matcher.lastIndex = 0;
  const renderedPreviewHtml = sampleModelOutput.replace(matcher, htmlTemplate);

  return {
    theme,
    tagName,
    regexPattern,
    regexFlags,
    htmlTemplate,
    promptInstruction,
    sampleModelOutput,
    renderedPreviewHtml,
    verifiedMatch,
    securityNotes: [
      'Pure static HTML with inline CSS only (no <script>, no inline event handlers, no external image/font requests).',
      'Tag name, field keys, and hex accent color are strictly validated to prevent HTML/CSS injection.',
      'Compatible with Rubii AI Styles & Regex formatting and standard regex-based roleplay chat renderers.',
    ],
  };
}
