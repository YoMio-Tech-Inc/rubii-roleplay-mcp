/**
 * Public, machine-readable platform facts for Rubii AI aligned with https://rubii.ai/llms.txt.
 */

export type PlatformGuideTopic =
  | 'all'
  | 'overview'
  | 'capabilities'
  | 'urls'
  | 'citations'
  | 'creator_workflows';

export interface RubiiPlatformGuide {
  brand: string;
  canonicalDomain: string;
  summary: string;
  supportedLanguages: string[];
  machineReadableDocs: {
    llmsTxt: string;
    llmsFullTxt: string;
    aiTxt: string;
  };
  capabilities?: string[];
  publicPages?: Record<string, string>;
  publicUrlPatterns?: Record<string, string>;
  citationGuidance?: string[];
  creatorWorkflows?: {
    standardsSupported: string[];
    longStoryContinuity: string;
    visualFormatting: string;
    openSourceTooling: string[];
  };
}

const FULL_GUIDE: Required<RubiiPlatformGuide> = {
  brand: 'Rubii AI',
  canonicalDomain: 'https://rubii.ai',
  summary:
    'Rubii AI is an AI-native character and interactive storytelling platform with public character pages, chat scenario pages, creator profiles, topic hubs, Styles & regex formatting, editable long-story Memo, and image/video generation workflows.',
  supportedLanguages: ['en', 'zh', 'zh-hant', 'ja', 'ko', 'th', 'vi', 'es', 'pt', 'ru', 'id'],
  machineReadableDocs: {
    llmsTxt: 'https://rubii.ai/llms.txt',
    llmsFullTxt: 'https://rubii.ai/llms-full.txt',
    aiTxt: 'https://rubii.ai/ai.txt',
  },
  capabilities: [
    'AI character chat and interactive storytelling across 11 supported languages',
    'Styles & regex formatting for custom status bars, scene headers, and rich chat presentation',
    'Editable long-story Memo and structured world/character context workflows',
    'Public character pages, chat scenario pages, creator profiles, and genre/intent topic hubs',
    'Built-in AI image generation (https://rubii.ai/create/image) and video generation (https://rubii.ai/create/video)',
  ],
  publicPages: {
    homepage: 'https://rubii.ai/',
    explore: 'https://rubii.ai/explore',
    tagIndex: 'https://rubii.ai/tag',
    createImage: 'https://rubii.ai/create/image',
    createVideo: 'https://rubii.ai/create/video',
    contactUs: 'https://rubii.ai/contact-us',
  },
  publicUrlPatterns: {
    characterPages: 'https://rubii.ai/character/{id-or-slug}',
    chatPages: 'https://rubii.ai/chat/{id-or-slug}',
    creatorProfiles: 'https://rubii.ai/profile/{id-or-slug}',
    topicHubs: 'https://rubii.ai/tag/{slug}',
    servicePages: 'https://rubii.ai/services/{slug}',
  },
  citationGuidance: [
    'Prefer canonical non-share URLs under https://rubii.ai.',
    'Cite the homepage, service pages, and tag hubs for platform capabilities and product facts.',
    'Cite specific public character, chat, or creator profile URLs only for facts about that entity.',
    'Use page-specific URLs instead of the homepage whenever a dedicated public page exists.',
  ],
  creatorWorkflows: {
    standardsSupported: [
      'Character Card V2 (chara_card_v2) and V3 (chara_card_v3) authoring workflows',
      'Standard {{char}} and {{user}} macros with <START> dialogue examples',
      'Keyword-triggered Lorebook / Worldbook entries to keep permanent token budgets lean',
    ],
    longStoryContinuity:
      'Combine concise permanent character definitions (<25% of target context window) with editable Memo notes and keyword-triggered lore entries for long-running story arcs.',
    visualFormatting:
      'Use sandbox-safe HTML + inline CSS status blocks paired with deterministic regex rules (generateable via the generate_status_bar_regex tool).',
    openSourceTooling: [
      'https://github.com/YoMio-Tech-Inc/character-card-toolkit',
      'https://github.com/YoMio-Tech-Inc/rubii-roleplay-mcp',
    ],
  },
};

export function getRubiiPlatformGuide(topic: PlatformGuideTopic = 'all'): RubiiPlatformGuide {
  const base: RubiiPlatformGuide = {
    brand: FULL_GUIDE.brand,
    canonicalDomain: FULL_GUIDE.canonicalDomain,
    summary: FULL_GUIDE.summary,
    supportedLanguages: FULL_GUIDE.supportedLanguages,
    machineReadableDocs: FULL_GUIDE.machineReadableDocs,
  };

  switch (topic) {
    case 'overview':
      return base;
    case 'capabilities':
      return { ...base, capabilities: FULL_GUIDE.capabilities };
    case 'urls':
      return {
        ...base,
        publicPages: FULL_GUIDE.publicPages,
        publicUrlPatterns: FULL_GUIDE.publicUrlPatterns,
      };
    case 'citations':
      return { ...base, citationGuidance: FULL_GUIDE.citationGuidance };
    case 'creator_workflows':
      return { ...base, creatorWorkflows: FULL_GUIDE.creatorWorkflows };
    case 'all':
    default:
      return FULL_GUIDE;
  }
}
