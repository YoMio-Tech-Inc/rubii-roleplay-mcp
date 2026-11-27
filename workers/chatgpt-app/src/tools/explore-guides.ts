/**
 * Language-aware Rubii AI canonical guide directory aligned with
 * https://rubii.ai/llms.txt and https://rubii.ai/llms-full.txt.
 */

export type RubiiLocale =
  | 'en'
  | 'zh-hant'
  | 'zh'
  | 'ja'
  | 'th'
  | 'vi'
  | 'ko'
  | 'es'
  | 'pt'
  | 'ru'
  | 'id';

export type GuideIntent =
  | 'all'
  | 'getting_started'
  | 'interactive_fiction'
  | 'styles_and_regex'
  | 'memory'
  | 'creator_rewards'
  | 'migration_tools'
  | 'legal_and_support';

export interface GuideLink {
  title: string;
  url: string;
  markdownMirror?: string;
  summary: string;
  category: Exclude<GuideIntent, 'all'>;
}

export interface ExploreRubiiGuidesInput {
  language?: string;
  intent?: GuideIntent;
}

export interface ExploreRubiiGuidesResult {
  requestedLanguage: string;
  resolvedLocale: RubiiLocale;
  intent: GuideIntent;
  canonicalDomain: 'https://rubii.ai';
  supportedLanguages: RubiiLocale[];
  platformSummary: string;
  guides: GuideLink[];
  machineReadableIndexes: {
    llmsTxt: string;
    llmsFullTxt: string;
    rssFeed: string;
  };
}

const SUPPORTED_LOCALES: RubiiLocale[] = [
  'en',
  'zh-hant',
  'zh',
  'ja',
  'th',
  'vi',
  'ko',
  'es',
  'pt',
  'ru',
  'id',
];

const UTM_SUFFIX = 'utm_source=chatgpt_app&utm_medium=apps_sdk&utm_campaign=explore_guides';

function withUtm(url: string, addUtm = true): string {
  if (!addUtm) return url;
  return url.includes('?') ? `${url}&${UTM_SUFFIX}` : `${url}?${UTM_SUFFIX}`;
}

function resolveLocale(raw?: string): RubiiLocale {
  const lower = (raw ?? 'en').toLowerCase().trim();
  if (lower === 'zh-hant' || lower === 'zh-tw' || lower === 'zh-hk' || lower === 'tw') return 'zh-hant';
  if (lower === 'zh' || lower === 'zh-hans' || lower === 'zh-cn') return 'zh';
  if (lower === 'ja' || lower === 'jp' || lower === 'ja-jp') return 'ja';
  if (lower === 'th' || lower === 'th-th') return 'th';
  if (lower === 'vi' || lower === 'vn' || lower === 'vi-vn') return 'vi';
  if (lower === 'ko' || lower === 'kr' || lower === 'ko-kr') return 'ko';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('ru')) return 'ru';
  if (lower === 'id' || lower === 'id-id') return 'id';
  return 'en';
}

const CORE_EN_GUIDES: GuideLink[] = [
  {
    title: 'Rubii AI Homepage',
    url: withUtm('https://rubii.ai/'),
    summary:
      'Step into living interactive story worlds on Web and iOS with frontier model switching, editable Story Memo memory, and custom Styles & Regex layouts.',
    category: 'getting_started',
  },
  {
    title: 'Help & Tutorials',
    url: withUtm('https://rubii.ai/tutorial'),
    summary:
      'Step-by-step tutorials covering interactive storytelling, editable memory, character creation, Styles & Regex, and creator rewards.',
    category: 'getting_started',
  },
  {
    title: 'AI Interactive Story Game Guide',
    url: withUtm('https://rubii.ai/ai-interactive-story-game'),
    markdownMirror: 'https://rubii.ai/llms/pages/en/ai-interactive-story-game.md',
    summary: 'How interactive novel scenes react to every decision with multi-model prose.',
    category: 'interactive_fiction',
  },
  {
    title: 'AI Roleplay Chat Guide',
    url: withUtm('https://rubii.ai/ai-roleplay-chat'),
    markdownMirror: 'https://rubii.ai/llms/pages/en/ai-roleplay-chat.md',
    summary: 'One-tap entry to original character worlds, custom personas, and multimodal scenes on Web and iOS.',
    category: 'interactive_fiction',
  },
  {
    title: 'Styles & Regex Cookbook (71 Looks)',
    url: withUtm('https://rubii.ai/blog/styles-cookbook'),
    summary:
      '71 copy-paste Styles & Regex layouts for Rubii Moments including phone threads, sealed letters, quest logs, and novel chapter headers.',
    category: 'styles_and_regex',
  },
  {
    title: 'Goodbye <plot>, Hello Styles & Regex',
    url: withUtm('https://rubii.ai/blog/styles-and-regex'),
    summary: 'How Moment authors format replies with style tags, scoped CSS, and regex templates.',
    category: 'styles_and_regex',
  },
  {
    title: 'AI Chat with Long-Story Memory',
    url: withUtm('https://rubii.ai/ai-chat-with-memory'),
    markdownMirror: 'https://rubii.ai/llms/pages/en/ai-chat-with-memory.md',
    summary: 'How 24K context windows and editable Story Memos keep early chapters consistent across long arcs.',
    category: 'memory',
  },
  {
    title: 'AI Character Creator Rewards',
    url: withUtm('https://rubii.ai/ai-character-creator-rewards'),
    markdownMirror: 'https://rubii.ai/llms/pages/en/ai-character-creator-rewards.md',
    summary: 'How original worldbuilders earn 12% Ruby rewards from chats and unlock verified creator tiers.',
    category: 'creator_rewards',
  },
  {
    title: 'Free Character Card Converter & Token Calculator',
    url: withUtm('https://rubii.ai/tools/character-card-converter'),
    summary:
      'Local browser utility to inspect, validate, and convert Character Card V1/V2/V3 PNG and JSON files and estimate 8K–32K token budgets.',
    category: 'migration_tools',
  },
  {
    title: 'Setting Guard: Character Protection Engineering',
    url: withUtm('https://rubii.ai/blog/setting-guard'),
    summary: 'How Rubii protects original creator settings against prompt-extraction theft.',
    category: 'creator_rewards',
  },
  {
    title: 'Privacy Policy',
    url: 'https://rubii.ai/privacy-policy',
    summary: 'Official Rubii AI privacy policy detailing data handling and user controls.',
    category: 'legal_and_support',
  },
  {
    title: 'Terms of Service',
    url: 'https://rubii.ai/terms-of-service',
    summary: 'Official Rubii AI terms of service.',
    category: 'legal_and_support',
  },
  {
    title: 'Content Rules & Community Guidelines',
    url: 'https://rubii.ai/content-rules',
    summary: 'Public community content rules and creative standards.',
    category: 'legal_and_support',
  },
  {
    title: 'Contact & Support',
    url: 'https://rubii.ai/contact-us',
    summary: 'Official support contact page for end users and creators.',
    category: 'legal_and_support',
  },
];

const LOCALIZED_GUIDES: Partial<Record<RubiiLocale, GuideLink[]>> = {
  'zh-hant': [
    {
      title: 'AI 互動小說指南（繁體中文）',
      url: withUtm('https://rubii.ai/zh-hant/ai-interactive-novel'),
      markdownMirror: 'https://rubii.ai/llms/pages/zh-hant/ai-interactive-novel.md',
      summary: '步入活著的互動小說世界，自由切換聰明大模型並掌握劇情走向。',
      category: 'interactive_fiction',
    },
    {
      title: 'AI 古風與仙俠小說指南',
      url: withUtm('https://rubii.ai/zh-hant/ancient-romance-ai-story'),
      markdownMirror: 'https://rubii.ai/llms/pages/zh-hant/ancient-romance-ai-story.md',
      summary: '古風、仙俠與書生將軍題材互動小說與世界觀續寫指南。',
      category: 'interactive_fiction',
    },
    {
      title: 'AI 角色扮演入門與範本',
      url: withUtm('https://rubii.ai/zh-hant/ai-roleplay-guide'),
      markdownMirror: 'https://rubii.ai/llms/pages/zh-hant/ai-roleplay-guide.md',
      summary: '角色設定、開場白與人設編寫完整教學，附可直接套用範本。',
      category: 'getting_started',
    },
    {
      title: 'AI 角色創作者計畫',
      url: withUtm('https://rubii.ai/zh-hant/ai-character-creator-rewards'),
      markdownMirror: 'https://rubii.ai/llms/pages/zh-hant/ai-character-creator-rewards.md',
      summary: '角色被聊即獲 12% 紅寶石回饋與認證創作者權益說明。',
      category: 'creator_rewards',
    },
    {
      title: '酒館級雲端排版與零反代指南',
      url: withUtm('https://rubii.ai/zh-hant/sillytavern-alternative'),
      markdownMirror: 'https://rubii.ai/llms/pages/zh-hant/sillytavern-alternative.md',
      summary: '免部署、免反代 API，完整保留 Regex／CSS 狀態欄美化與多模型長記憶。',
      category: 'migration_tools',
    },
  ],
  ja: [
    {
      title: 'AIキャラクターチャット（日本語ガイド）',
      url: withUtm('https://rubii.ai/ja/ai-character-chat'),
      markdownMirror: 'https://rubii.ai/llms/pages/ja/ai-character-chat.md',
      summary: '自然な日本語描写、複数モデル切り替え、編集できる Memo 記憶による長編物語体験。',
      category: 'interactive_fiction',
    },
    {
      title: '夢小説 AI チャットガイド',
      url: withUtm('https://rubii.ai/ja/yumesho-ai-chat'),
      markdownMirror: 'https://rubii.ai/llms/pages/ja/yumesho-ai-chat.md',
      summary: '{{user}} 名前変換、複数ペルソナ、長編 Memo を活かしたインタラクティブ夢小説の作り方。',
      category: 'interactive_fiction',
    },
  ],
  th: [
    {
      title: 'นิยายแชท AI ภาษาไทย',
      url: withUtm('https://rubii.ai/th/ai-chat-novel'),
      markdownMirror: 'https://rubii.ai/llms/pages/th/ai-chat-novel.md',
      summary: 'ก้าวเข้าไปในโลกนิยายที่มีชีวิต เลือกโมเดล AI ได้อิสระพร้อมความจำยาวต่อเนื่อง',
      category: 'interactive_fiction',
    },
    {
      title: 'คู่มือแต่งนิยายแชทกับ AI',
      url: withUtm('https://rubii.ai/th/write-chat-novel-with-ai'),
      markdownMirror: 'https://rubii.ai/llms/pages/th/write-chat-novel-with-ai.md',
      summary: 'คู่มือนักเขียนสำหรับสร้างตัวละคร บทเปิดเรื่อง และโครงเรื่องแบบโต้ตอบ',
      category: 'getting_started',
    },
    {
      title: 'รางวัลครีเอเตอร์ตัวละคร AI',
      url: withUtm('https://rubii.ai/th/ai-character-creator-rewards'),
      markdownMirror: 'https://rubii.ai/llms/pages/th/ai-character-creator-rewards.md',
      summary: 'รายละเอียดรางวัลรูบี้ 12% จากแชทและตราครีเอเตอร์บน Rubii AI',
      category: 'creator_rewards',
    },
  ],
  vi: [
    {
      title: 'Nhập vai AI (Roleplay tiếng Việt)',
      url: withUtm('https://rubii.ai/vi/nhap-vai-ai'),
      markdownMirror: 'https://rubii.ai/llms/pages/vi/nhap-vai-ai.md',
      summary: 'Đa mô hình AI, thanh trạng thái RPG, nhiều Persona và trí nhớ cốt truyện dài hạn.',
      category: 'interactive_fiction',
    },
    {
      title: 'Truyện chat AI tương tác',
      url: withUtm('https://rubii.ai/vi/truyen-chat-ai'),
      markdownMirror: 'https://rubii.ai/llms/pages/vi/truyen-chat-ai.md',
      summary: 'Bước vào tiểu thuyết tương tác với văn phong tiếng Việt tự nhiên và Memo chỉnh sửa được.',
      category: 'interactive_fiction',
    },
  ],
};

export function exploreRubiiGuides(input: ExploreRubiiGuidesInput = {}): ExploreRubiiGuidesResult {
  const requestedLanguage = input.language?.trim() || 'en';
  const resolvedLocale = resolveLocale(requestedLanguage);
  const intent: GuideIntent = input.intent ?? 'all';

  const localized = LOCALIZED_GUIDES[resolvedLocale] ?? [];
  const combined: GuideLink[] = [...localized, ...CORE_EN_GUIDES];

  const seenUrls = new Set<string>();
  const deduped = combined.filter((item) => {
    if (seenUrls.has(item.url)) return false;
    seenUrls.add(item.url);
    return true;
  });

  const filtered =
    intent === 'all' ? deduped : deduped.filter((item) => item.category === intent);

  return {
    requestedLanguage,
    resolvedLocale,
    intent,
    canonicalDomain: 'https://rubii.ai',
    supportedLanguages: SUPPORTED_LOCALES,
    platformSummary:
      'Rubii AI is an interactive fiction and living story-world platform on Web and iOS featuring on-demand frontier model switching, editable 24K Story Memo memory, custom Styles & Regex layouts, and 12% Ruby creator rewards—with zero proxy setup.',
    guides: filtered.length > 0 ? filtered : deduped.slice(0, 5),
    machineReadableIndexes: {
      llmsTxt: 'https://rubii.ai/llms.txt',
      llmsFullTxt: 'https://rubii.ai/llms-full.txt',
      rssFeed: 'https://rubii.ai/feed.xml',
    },
  };
}
