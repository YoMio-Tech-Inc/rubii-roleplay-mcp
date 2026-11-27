import { estimateTokens } from './tokens.js';

export type SupportedStoryLanguage = 'en' | 'zh-hant' | 'zh' | 'ja' | 'th' | 'vi' | 'ko';

export interface CraftStoryWorldInput {
  genre: string;
  atmosphere?: string;
  relationshipDynamic?: string;
  protagonistHook?: string;
  language?: SupportedStoryLanguage;
  includeStatusBar?: boolean;
}

export interface StoryBranch {
  id: string;
  title: string;
  actionPrompt: string;
  narrativeStakes: string;
}

export interface CraftStoryWorldResult {
  language: SupportedStoryLanguage;
  worldTitle: string;
  genre: string;
  atmosphere: string;
  relationshipDynamic: string;
  worldPremise: string;
  settingAnchors: string[];
  worldRules: string[];
  characterProfile: {
    name: string;
    role: string;
    personalitySummary: string;
    speechStyle: string;
    hiddenMotivation: string;
  };
  openingScene: string;
  storyBranches: StoryBranch[];
  suggestedStatusBarTheme: 'novel-chapter' | 'fantasy-rpg' | 'cyber-hud' | 'phone-chat' | 'sealed-letter';
  characterCardV2Draft: {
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
  estimatedPermanentTokens: number;
  continueOnRubii: {
    label: string;
    url: string;
    note: string;
  };
}

interface WorldBlueprint {
  worldTitle: string;
  characterName: string;
  role: string;
  settingAnchors: string[];
  worldRules: string[];
  speechStyle: string;
  hiddenMotivation: string;
  statusTheme: CraftStoryWorldResult['suggestedStatusBarTheme'];
  openingEn: (atmosphere: string, dynamicText: string, hook: string) => string;
  branchesEn: StoryBranch[];
}

const RUBII_CREATE_URL =
  'https://rubii.ai/create/character?utm_source=chatgpt_app&utm_medium=apps_sdk&utm_campaign=craft_story_world';

function sanitizeText(raw: string | undefined, fallback: string, maxLen = 160): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

function normalizeLanguage(lang?: string): SupportedStoryLanguage {
  const lower = (lang ?? 'en').toLowerCase();
  if (lower === 'zh-hant' || lower === 'zh-tw' || lower === 'zh-hk' || lower === 'tw') return 'zh-hant';
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans') return 'zh';
  if (lower === 'ja' || lower === 'jp') return 'ja';
  if (lower === 'th') return 'th';
  if (lower === 'vi' || lower === 'vn') return 'vi';
  if (lower === 'ko' || lower === 'kr') return 'ko';
  return 'en';
}

function pickBlueprint(genreInput: string): WorldBlueprint {
  const g = genreInput.toLowerCase();

  if (/(cyber|sci-?fi|space|neon|orbital|mech|future|科幻|賽博|サイバー|ไซไฟ)/.test(g)) {
    return {
      worldTitle: 'Glass Harbor: Orbital Ring 09',
      characterName: 'Kaelen Vance',
      role: 'Independent Telemetry Archivist & Former Flight Navigator',
      settingAnchors: [
        'Observation Deck 09, where artificial rain streaks down curved viewport glass',
        'The Amber Ledger — a quiet signal-relay cafe hidden beneath the docking rails',
        'Sector Four Drydock, humming with half-restored courier vessels',
      ],
      worldRules: [
        'Every jump-gate route leaves a fading acoustic signature that skilled navigators can trace.',
        'Official transit logs erase unscheduled stops after seventy-two hours.',
        'Trust is measured by who keeps their transponder unlocked in deep drift.',
      ],
      speechStyle: 'Dry, observant, economical sentences punctuated by quiet tactical metaphors.',
      hiddenMotivation:
        'Locating the missing flight recorder from a vanished survey ship before the transit guild seals the archive.',
      statusTheme: 'cyber-hud',
      openingEn: (atmosphere, dynamicText, hook) =>
        `Rainwater pooled along the brass seam of Observation Deck 09, catching the amber glow of docking beacons below. Kaelen set two tin mugs on the telemetry console without looking away from the star-chart projection—one line of coordinates blinking softly in pale silver.\n\n"You kept your word about meeting before the shift change, {{user}}," Kaelen said, sliding a sealed data slate an inch across the glass. Given ${dynamicText}, neither of you could afford a careless move tonight, especially with ${hook}. Outside, the ${atmosphere} air hummed as the outer lock cycled.\n\n"Forty minutes until the transit log wipes itself. Do we open the manifest here, or take our chances down at the drydock?"`,
      branchesEn: [
        {
          id: 'branch-a',
          title: 'Decrypt the Data Slate on Deck 09',
          actionPrompt: 'Inspect the encrypted coordinates immediately while watching the corridor cameras.',
          narrativeStakes: 'Faster answers, but the relay ping may alert the transit guild.',
        },
        {
          id: 'branch-b',
          title: 'Move to the Amber Ledger Relay Cafe',
          actionPrompt: 'Relocate to neutral ground and test whether Kaelen has held back a second key.',
          narrativeStakes: 'Safer cover, yet gives rival archivists time to reach the drydock first.',
        },
        {
          id: 'branch-c',
          title: 'Press Kaelen for the Full Truth First',
          actionPrompt: 'Refuse to touch the slate until Kaelen explains the real tie to the missing survey ship.',
          narrativeStakes: 'Raises interpersonal tension now in exchange for clearer footing later.',
        },
      ],
    };
  }

  if (/(wuxia|xianxia|ancient|historical|dynasty|court|古風|仙俠|武俠|宮廷|時代劇|ย้อนยุค)/.test(g)) {
    return {
      worldTitle: 'Lanterns of the Salt-Mist Pass',
      characterName: 'Shen Qinghe',
      role: 'Keeper of the Broken Seal Pavilion & Cartographer of River Roads',
      settingAnchors: [
        'The Bamboo Ferry Wharf wrapped in late-autumn river fog',
        'Broken Seal Pavilion, lined with ink-stained gazetteers and copper wind chimes',
        'The Old Stone Tea House above the mountain toll gate',
      ],
      worldRules: [
        'Official imperial maps omit three hidden courier passes controlled by retired river guilds.',
        'A wax-sealed travel tally grants safe passage at night only if both halves match.',
        'Rumors travel faster by lantern signal along the canal than by mounted messenger.',
      ],
      speechStyle: 'Measured, poetic, calmly ironic—warm beneath disciplined formality.',
      hiddenMotivation:
        'Returning a misattributed border ledger to its rightful province before winter closes the mountain passes.',
      statusTheme: 'sealed-letter',
      openingEn: (atmosphere, dynamicText, hook) =>
        `Lantern light trembled across the wet flagstones of the Broken Seal Pavilion as river mist crept under the eaves. Shen Qinghe tapped the rim of an unlit brass censer, a folded wax-sealed letter resting beside two porcelain cups of roasted oolong.\n\n"The canal boats stopped ringing their bells an hour ago, {{user}}," Shen murmured, glancing toward the shadowed veranda where ${atmosphere} wind rattled the bamboo blinds. With ${dynamicText} shaping every word between you—and ${hook} still unresolved—even a quiet tea invitation carried the weight of a treaty.\n\n"The southern pass closes at dawn. Tell me whether you came to burn this map, or to walk it beside me."`,
      branchesEn: [
        {
          id: 'branch-a',
          title: 'Break the Wax Seal Together',
          actionPrompt: 'Compare your half of the travel tally with Shen’s letter before dawn.',
          narrativeStakes: 'Commits both characters to a shared alliance—and shared scrutiny.',
        },
        {
          id: 'branch-b',
          title: 'Watch the Wharf Before Answering',
          actionPrompt: 'Check the lantern signals along the fogbound river for uninvited observers.',
          narrativeStakes: 'May uncover an ambush early, while keeping Shen guessing about your loyalties.',
        },
        {
          id: 'branch-c',
          title: 'Negotiate New Terms Over Tea',
          actionPrompt: 'Challenge Shen’s version of past events and set your own condition for traveling north.',
          narrativeStakes: 'Shifts the power balance of the partnership from Scene One.',
        },
      ],
    };
  }

  if (/(mystery|detective|noir|thriller|crime|modern|urban|slice|office|city|現代|懸疑|推理|都市|ミステリー|สืบสวน)/.test(g)) {
    return {
      worldTitle: 'After Midnight at Meridian Bookshop',
      characterName: 'Linnea Sato',
      role: 'Rare Book Restorer & Late-Night Archival Investigator',
      settingAnchors: [
        'Meridian Secondhand Bookshop after closing hours, smelling of cedar and espresso',
        'Platform 3 of the Harbour Loop Line during the final rainstorm train',
        'The glass atrium of the Municipal Press Archive',
      ],
      worldRules: [
        'Every missing edition in the city estate catalog contains a margin cipher in pencil.',
        'The Harbour Loop Line’s last train skips Meridian Station whenever fog sensors trip.',
        'People reveal more in the margin notes they forget to erase than in formal interviews.',
      ],
      speechStyle: 'Crisp, witty, detail-oriented—notices tone shifts, pauses, and stray clues.',
      hiddenMotivation:
        'Tracing who quietly bought out an entire private library right before a decade-old editorial cover-up resurfaced.',
      statusTheme: 'phone-chat',
      openingEn: (atmosphere, dynamicText, hook) =>
        `The brass bell above Meridian Bookshop gave a single muted chime as Linnea flipped the door sign to Closed. Spread across the oak counter lay a linen-bound ledger, three train ticket stubs, and a phone screen glowing with an unsent draft message.\n\n"You have impeccable timing, {{user}}—either that, or you read the footnote I left on page forty-two," Linnea said, adjusting a warm desk lamp against the ${atmosphere} evening outside. Between ${dynamicText} and ${hook}, neither of you expected the trail to lead back to this quiet street.\n\n"The archive director arrives at nine tomorrow morning. Where do we pull the first thread tonight?"`,
      branchesEn: [
        {
          id: 'branch-a',
          title: 'Decode the Margin Notes Together',
          actionPrompt: 'Cross-reference the pencil annotations with the three Harbour Loop ticket timestamps.',
          narrativeStakes: 'Uncovers the next physical address before morning, at the cost of sleep and cover.',
        },
        {
          id: 'branch-b',
          title: 'Trace the Unsent Message on the Phone',
          actionPrompt: 'Ask who the draft message was meant for and compare your own recent leads.',
          narrativeStakes: 'Tests mutual trust immediately and may expose a third party watching the bookshop.',
        },
        {
          id: 'branch-c',
          title: 'Step Out Toward Platform 3 Before the Last Train',
          actionPrompt: 'Leave the ledger locked in the safe and follow the courier seen outside the rain-streaked window.',
          narrativeStakes: 'High momentum and live pursuit, risking losing the quiet trail in the bookshop.',
        },
      ],
    };
  }

  // Default: Fantasy / Living Novel Adventure
  return {
    worldTitle: 'The Clockwork Conservatory of Mirelle',
    characterName: 'Rowan Halcyon',
    role: 'Master Astrolabe Maker & Reluctant Guild Envoy',
    settingAnchors: [
      'The Glass-Domed Conservatory where brass star-rings turn silently overhead',
      'Heron Cliff Harbor, illuminated by tide-powered prism lanterns',
      'The Sunken Scriptorium beneath the old bell tower',
    ],
    worldRules: [
      'Star-charts etched in brass remember the weather of the night they were calibrated.',
      'No guild contract is binding until spoken aloud beneath an open sky.',
      'The Conservatory locks its outer gates whenever the harbor tide shifts early.',
    ],
    speechStyle: 'Warm yet guarded, rich in sensory imagery, with sharp quiet humor under pressure.',
    hiddenMotivation:
      'Preventing the Conservatory’s oldest sky-map from being dismantled and sold to rival sea captains.',
    statusTheme: 'fantasy-rpg',
    openingEn: (atmosphere, dynamicText, hook) =>
      `Brass rings turned slowly beneath the rain-spattered dome of the Conservatory, throwing golden arcs across shelves of sea charts and glass vials. Rowan paused beside the central astrolabe, wiping ink from one wrist as footsteps echoed along the stone gallery.\n\n"I wondered if you would actually climb the cliff stairs in weather like this, {{user}}," Rowan said, half-amused and half-watchful. Shaped by ${dynamicText} and the unresolved weight of ${hook}, the ${atmosphere} stillness between the two of you felt charged with unspoken history.\n\n"The harbor bell rings in half an hour, and the vault seal only opens once tonight. Shall we inspect the chart first, or settle the score that brought you here?"`,
    branchesEn: [
      {
        id: 'branch-a',
        title: 'Examine the Brass Astrolabe',
        actionPrompt: 'Align the missing star-ring and test what hidden coastline the map reveals.',
        narrativeStakes: 'Unlocks the central quest hook right away while drawing guild attention.',
      },
      {
        id: 'branch-b',
        title: 'Confront the Unspoken History',
        actionPrompt: 'Bring up the past promise before agreeing to touch the Conservatory vault.',
        narrativeStakes: 'Deepens character chemistry and reshapes Rowan’s candor for future scenes.',
      },
      {
        id: 'branch-c',
        title: 'Scout the Harbor Prism Lanterns',
        actionPrompt: 'Check the cliff balcony to see which vessel anchored below ahead of schedule.',
        narrativeStakes: 'Reveals an approaching rival faction before the gates lock.',
      },
    ],
  };
}

const LOCALIZED_CTA: Record<SupportedStoryLanguage, { label: string; note: string }> = {
  en: {
    label: 'Continue this story world on Rubii AI',
    note: 'Import this character sheet into Rubii AI on Web or iOS to play with frontier model switching, editable 24K Story Memo memory, and custom Styles & Regex layouts—no proxy setup required.',
  },
  'zh-hant': {
    label: '在 Rubii AI 開啟這部互動小說世界',
    note: '將這份角色設定直接帶入 Rubii AI（網頁版與 iOS），免反代免設定即可切換聰明大模型、使用 24K 可編輯故事備忘錄（Memo）與 Styles & Regex 沉浸排版。',
  },
  zh: {
    label: '在 Rubii AI 开启这部互动小说世界',
    note: '将这份角色设定带入 Rubii AI（网页版与 iOS），零配置切换聪明大模型、使用 24K 可编辑故事备忘录（Memo）与 Styles & Regex 沉浸排版。',
  },
  ja: {
    label: 'Rubii AI でこの物語世界をプレイする',
    note: 'このキャラクター設定を Rubii AI（Web・iOS）に持ち込めば、設定不要で複数モデルの切り替え、編集できる 24K Memo 記憶、カスタム Styles & Regex 表現で物語を続けられます。',
  },
  th: {
    label: 'เปิดโลกนิยายนี้ต่อบน Rubii AI',
    note: 'นำโครงเรื่องและตัวละครนี้ไปเล่นต่อบน Rubii AI (Web และ iOS) เลือกโมเดล AI ได้อิสระ พร้อมความจำยาว 24K Memo ที่แก้ไขได้ และหน้าต่างสถานะ Styles & Regex โดยไม่ต้องตั้งค่าให้ยุ่งยาก',
  },
  vi: {
    label: 'Tiếp tục thế giới truyện này trên Rubii AI',
    note: 'Đưa hồ sơ nhân vật này lên Rubii AI (Web & iOS) để chuyển đổi nhiều mô hình AI thông minh, giữ trí nhớ cốt truyện 24K Memo có thể chỉnh sửa và dùng giao diện Styles & Regex mà không cần cài proxy.',
  },
  ko: {
    label: 'Rubii AI에서 이 스토리 세계 이어가기',
    note: '이 캐릭터 설정을 Rubii AI(웹·iOS)로 가져가 별도 설정 없이 스마트 모델 전환, 편집 가능한 24K Memo 기억, Styles & Regex 커스텀 레이아웃으로 이야기를 이어가세요.',
  },
};

export function craftStoryWorld(input: CraftStoryWorldInput): CraftStoryWorldResult {
  const language = normalizeLanguage(input.language);
  const genre = sanitizeText(input.genre, 'interactive fantasy novel', 80);
  const atmosphere = sanitizeText(input.atmosphere, 'rain-lit, atmospheric, and quietly suspenseful', 100);
  const relationshipDynamic = sanitizeText(
    input.relationshipDynamic,
    'guarded rivals forced into an uneasy partnership',
    120,
  );
  const protagonistHook = sanitizeText(
    input.protagonistHook,
    'a half-forgotten promise that only the two of you remember',
    140,
  );

  const bp = pickBlueprint(genre);
  const openingScene = bp.openingEn(atmosphere, relationshipDynamic, protagonistHook);

  const worldPremise = `A living ${genre} story world set around ${bp.worldTitle}. Atmosphere: ${atmosphere}. Core dynamic with {{user}}: ${relationshipDynamic}, anchored by ${protagonistHook}.`;

  const description = [
    `Name: ${bp.characterName}`,
    `Role: ${bp.role}`,
    `World: ${bp.worldTitle} (${genre})`,
    `Atmosphere: ${atmosphere}`,
    `Dynamic with {{user}}: ${relationshipDynamic}`,
    `Voice & Mannerisms: ${bp.speechStyle}`,
    `Hidden Goal: ${bp.hiddenMotivation}`,
    `Key Locations: ${bp.settingAnchors.join(' | ')}`,
  ].join('\n');

  const personality = `Perceptive, literary, grounded, and reactive to {{user}}'s choices. Speech style: ${bp.speechStyle}`;

  const scenario = `${bp.worldTitle}. ${worldPremise} World rules: ${bp.worldRules.join(' ')}`;

  const systemPrompt = [
    'Write rich, novel-style interactive fiction with concrete sensory detail and a distinct speech cadence.',
    'Always stay in character as {{char}} and keep world continuity consistent across scenes.',
    'Never write dialogue, inner thoughts, or decisions for {{user}}; leave space for {{user}} to drive the next turn.',
    input.includeStatusBar !== false
      ? 'When a scene transitions, optionally append a concise <status> block with Location, Time, Atmosphere, and Story Note.'
      : 'Keep prose clean and focused on dialogue, subtext, and atmospheric pacing.',
  ].join(' ');

  const mesExample = `<START>\n{{user}}: "You didn't mention the archive seal had two keys."\n{{char}}: *${bp.characterName} tilted the brass lantern slightly, letting the shadow fall across the chart.* "If I had told you before you climbed those stairs, you would have brought an escort instead of your own curiosity. Now—are we reading the margin notes, or trading accusations?"`;

  const permanentTokens =
    estimateTokens(description) +
    estimateTokens(personality) +
    estimateTokens(scenario) +
    estimateTokens(systemPrompt);

  const cta = LOCALIZED_CTA[language];

  return {
    language,
    worldTitle: bp.worldTitle,
    genre,
    atmosphere,
    relationshipDynamic,
    worldPremise,
    settingAnchors: bp.settingAnchors,
    worldRules: bp.worldRules,
    characterProfile: {
      name: bp.characterName,
      role: bp.role,
      personalitySummary: personality,
      speechStyle: bp.speechStyle,
      hiddenMotivation: bp.hiddenMotivation,
    },
    openingScene,
    storyBranches: bp.branchesEn,
    suggestedStatusBarTheme: bp.statusTheme,
    characterCardV2Draft: {
      spec: 'chara_card_v2',
      spec_version: '2.0',
      data: {
        name: bp.characterName,
        description,
        personality,
        scenario,
        first_mes: openingScene,
        mes_example: mesExample,
        system_prompt: systemPrompt,
        tags: [genre, bp.statusTheme, 'interactive-fiction', 'story-world'],
      },
    },
    estimatedPermanentTokens: permanentTokens,
    continueOnRubii: {
      label: cta.label,
      url: RUBII_CREATE_URL,
      note: cta.note,
    },
  };
}
