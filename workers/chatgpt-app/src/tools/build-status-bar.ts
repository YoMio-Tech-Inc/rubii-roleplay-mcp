/**
 * Sandbox-safe HTML/CSS status bar, RPG HUD, phone chat thread, and sealed-letter
 * layout generator with tested capture-group regex rules for Rubii AI Styles & Regex.
 *
 * Security guarantees:
 * - Static HTML + inline CSS only (no <script>, no event handlers, no external URLs).
 * - Strict sanitization of tag names, field labels, and hex accent colors.
 */

export type StatusBarTheme =
  | 'minimal-card'
  | 'fantasy-rpg'
  | 'cyber-hud'
  | 'novel-chapter'
  | 'phone-chat'
  | 'sealed-letter';

export interface StatusBarField {
  key: string;
  label: string;
  exampleValue: string;
  display?: 'text' | 'badge' | 'meter';
}

export interface BuildStatusBarInput {
  theme?: StatusBarTheme;
  tagName?: string;
  title?: string;
  accentColor?: string;
  fields?: StatusBarField[];
}

export interface BuildStatusBarResult {
  theme: StatusBarTheme;
  tagName: string;
  title: string;
  regexPattern: string;
  regexFlags: string;
  htmlTemplate: string;
  promptInstruction: string;
  sampleModelOutput: string;
  renderedPreviewHtml: string;
  verifiedMatch: boolean;
  securityNotes: string[];
  cookbookLink: {
    label: string;
    url: string;
  };
}

const STYLES_COOKBOOK_URL =
  'https://rubii.ai/blog/styles-cookbook?utm_source=chatgpt_app&utm_medium=apps_sdk&utm_campaign=status_bar';

const DEFAULT_FIELDS: Record<StatusBarTheme, StatusBarField[]> = {
  'minimal-card': [
    { key: 'Location', label: 'Location', exampleValue: 'Observatory Reading Hall', display: 'text' },
    { key: 'Time', label: 'Time', exampleValue: 'Late Evening, Rain', display: 'badge' },
    { key: 'Mood', label: 'Atmosphere', exampleValue: 'Focused & Curious', display: 'text' },
  ],
  'fantasy-rpg': [
    { key: 'Region', label: 'Region', exampleValue: 'Heron Cliff Conservatory', display: 'text' },
    { key: 'Quest', label: 'Active Quest', exampleValue: 'The Uncharted Astrolabe', display: 'badge' },
    { key: 'Stamina', label: 'Stamina', exampleValue: '85/100', display: 'meter' },
    { key: 'KeyItem', label: 'Key Item', exampleValue: 'Brass Compass', display: 'text' },
  ],
  'cyber-hud': [
    { key: 'Sector', label: 'SECTOR', exampleValue: 'Orbital Ring 09', display: 'badge' },
    { key: 'Signal', label: 'SIGNAL', exampleValue: '94% Nominal', display: 'meter' },
    { key: 'Objective', label: 'OBJECTIVE', exampleValue: 'Decrypt Star-Map Slate', display: 'text' },
  ],
  'novel-chapter': [
    { key: 'Scene', label: 'Scene', exampleValue: 'Act II — Lanterns at Dusk', display: 'text' },
    { key: 'Weather', label: 'Weather', exampleValue: 'Salt Mist & Distant Thunder', display: 'badge' },
    { key: 'Note', label: 'Story Note', exampleValue: 'The harbor gate closes at midnight', display: 'text' },
  ],
  'phone-chat': [
    { key: 'Contact', label: 'Sender', exampleValue: 'Linnea (Meridian Books)', display: 'badge' },
    { key: 'Time', label: 'Timestamp', exampleValue: '23:42 · Read', display: 'text' },
    { key: 'Message', label: 'Text', exampleValue: 'Check page 42 before the last train leaves.', display: 'text' },
  ],
  'sealed-letter': [
    { key: 'From', label: 'Sender', exampleValue: 'Shen Qinghe, Broken Seal Pavilion', display: 'text' },
    { key: 'Seal', label: 'Wax Seal', exampleValue: 'Intact · Autumn Cypress Crest', display: 'badge' },
    { key: 'Postscript', label: 'Postscript', exampleValue: 'Meet at the bamboo wharf before dawn.', display: 'text' },
  ],
};

const THEME_DEFAULTS: Record<
  StatusBarTheme,
  {
    bg: string;
    border: string;
    text: string;
    muted: string;
    accent: string;
    font: string;
    radius: string;
    defaultTitle: string;
  }
> = {
  'minimal-card': {
    bg: '#16181f',
    border: '#2c3140',
    text: '#eef1f6',
    muted: '#9aa3b2',
    accent: '#7c9cff',
    font: 'system-ui, -apple-system, sans-serif',
    radius: '12px',
    defaultTitle: 'Scene Status',
  },
  'fantasy-rpg': {
    bg: '#1c1712',
    border: '#7d623b',
    text: '#f5ebd6',
    muted: '#bfa989',
    accent: '#d8a657',
    font: 'Georgia, "Times New Roman", serif',
    radius: '10px',
    defaultTitle: 'Quest & Field Log',
  },
  'cyber-hud': {
    bg: '#0c1118',
    border: '#1c4d5c',
    text: '#d9f4ff',
    muted: '#7eb2c4',
    accent: '#2ce0c8',
    font: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    radius: '6px',
    defaultTitle: 'TELEMETRY // HUD',
  },
  'novel-chapter': {
    bg: '#faf6ef',
    border: '#dcd2c0',
    text: '#2d261f',
    muted: '#736658',
    accent: '#8a5a3c',
    font: 'Georgia, "Palatino Linotype", serif',
    radius: '8px',
    defaultTitle: 'Chapter Header',
  },
  'phone-chat': {
    bg: '#12151c',
    border: '#2b3344',
    text: '#f2f5fb',
    muted: '#8f9bb3',
    accent: '#4da3ff',
    font: 'system-ui, -apple-system, sans-serif',
    radius: '16px',
    defaultTitle: 'Direct Message',
  },
  'sealed-letter': {
    bg: '#f7efe1',
    border: '#c7b08e',
    text: '#322519',
    muted: '#786049',
    accent: '#9c2f2f',
    font: 'Georgia, "Palatino Linotype", serif',
    radius: '6px',
    defaultTitle: 'Wax-Sealed Dispatch',
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeIdentifier(value: string, fallback: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeAccentColor(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  return /^#[0-9a-fA-F]{6}$/.test(color.trim()) ? color.trim() : fallback;
}

const VALID_THEMES = new Set<StatusBarTheme>([
  'minimal-card',
  'fantasy-rpg',
  'cyber-hud',
  'novel-chapter',
  'phone-chat',
  'sealed-letter',
]);

export function buildStatusBarLayout(input: BuildStatusBarInput = {}): BuildStatusBarResult {
  const theme: StatusBarTheme =
    input.theme && VALID_THEMES.has(input.theme) ? input.theme : 'minimal-card';
  const palette = THEME_DEFAULTS[theme];
  const tagName = sanitizeIdentifier(input.tagName ?? 'status', 'status');
  const title = escapeHtml((input.title ?? palette.defaultTitle).trim().slice(0, 48) || palette.defaultTitle);
  const accent = sanitizeAccentColor(input.accentColor, palette.accent);

  const rawFields = input.fields && input.fields.length > 0 ? input.fields : DEFAULT_FIELDS[theme];
  const fields: StatusBarField[] = rawFields.slice(0, 8).map((f, idx) => ({
    key: sanitizeIdentifier(f.key, `Field${idx + 1}`),
    label: (f.label || f.key || `Field ${idx + 1}`).trim().slice(0, 32),
    exampleValue: (f.exampleValue || '—').replace(/[\r\n]/g, ' ').trim().slice(0, 96),
    display: f.display ?? 'text',
  }));

  const regexLines = fields.map((f) => `${escapeRegex(f.key)}:\\s*([^\\n<]+)`);
  const regexPattern = `<${tagName}>\\s*${regexLines.join('\\s*\\n\\s*')}\\s*</${tagName}>`;
  const regexFlags = 'gi';

  const rowTemplates = fields.map((f, index) => {
    const groupRef = `$${index + 1}`;
    const safeLabel = escapeHtml(f.label);

    if (f.display === 'badge') {
      return [
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid ${palette.border};">`,
        `<span style="font-size:12px;color:${palette.muted};letter-spacing:0.04em;">${safeLabel}</span>`,
        `<span style="font-size:12px;font-weight:600;color:${accent};border:1px solid ${accent};border-radius:999px;padding:2px 10px;">${groupRef}</span>`,
        `</div>`,
      ].join('');
    }

    if (f.display === 'meter') {
      return [
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid ${palette.border};">`,
        `<span style="font-size:12px;color:${palette.muted};letter-spacing:0.04em;">${safeLabel}</span>`,
        `<span style="font-size:12px;font-weight:700;color:${palette.text};background:${accent}26;border-left:3px solid ${accent};padding:2px 8px;border-radius:4px;">${groupRef}</span>`,
        `</div>`,
      ].join('');
    }

    if (theme === 'phone-chat' && index === fields.length - 1) {
      return [
        `<div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:${accent}22;border:1px solid ${accent}55;color:${palette.text};font-size:13px;line-height:1.5;">`,
        `<div style="font-size:11px;color:${palette.muted};margin-bottom:4px;">${safeLabel}</div>`,
        `<div>${groupRef}</div>`,
        `</div>`,
      ].join('');
    }

    return [
      `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid ${palette.border};">`,
      `<span style="font-size:12px;color:${palette.muted};letter-spacing:0.04em;">${safeLabel}</span>`,
      `<span style="font-size:13px;font-weight:500;color:${palette.text};text-align:right;">${groupRef}</span>`,
      `</div>`,
    ].join('');
  });

  const htmlTemplate = [
    `<div style="max-width:440px;margin:12px 0;padding:14px 16px;background:${palette.bg};border:1px solid ${palette.border};border-radius:${palette.radius};font-family:${palette.font};color:${palette.text};box-sizing:border-box;">`,
    `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">`,
    `<span style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accent};">${title}</span>`,
    `<span style="width:8px;height:8px;border-radius:50%;background:${accent};display:inline-block;"></span>`,
    `</div>`,
    ...rowTemplates,
    `</div>`,
  ].join('');

  const sampleBody = fields.map((f) => `${f.key}: ${f.exampleValue}`).join('\n');
  const sampleModelOutput = `<${tagName}>\n${sampleBody}\n</${tagName}>`;

  const promptInstruction = [
    `At the end of every scene reply, output a single <${tagName}> block using these exact keys (one per line, plain text only, no extra markdown):`,
    `<${tagName}>`,
    ...fields.map((f) => `${f.key}: <${f.exampleValue}>`),
    `</${tagName}>`,
  ].join('\n');

  const regex = new RegExp(regexPattern, regexFlags);
  const match = regex.exec(sampleModelOutput);
  const verifiedMatch = match !== null && match.length === fields.length + 1;

  let renderedPreviewHtml = htmlTemplate;
  if (verifiedMatch && match) {
    fields.forEach((_, idx) => {
      const captured = escapeHtml((match[idx + 1] ?? '').trim());
      renderedPreviewHtml = renderedPreviewHtml.replace(`$${idx + 1}`, captured);
    });
  }

  return {
    theme,
    tagName,
    title: input.title?.trim() || palette.defaultTitle,
    regexPattern,
    regexFlags,
    htmlTemplate,
    promptInstruction,
    sampleModelOutput,
    renderedPreviewHtml,
    verifiedMatch,
    securityNotes: [
      'Static HTML + inline CSS only: zero <script> tags, zero inline event handlers, and zero external URLs.',
      'Compatible with Rubii AI Styles & Regex (Moments) and standard regex-based roleplay UIs.',
      'All captured text values should be HTML-escaped by the host renderer before DOM insertion.',
    ],
    cookbookLink: {
      label: 'Explore 71 copy-paste Styles & Regex looks on Rubii',
      url: STYLES_COOKBOOK_URL,
    },
  };
}
