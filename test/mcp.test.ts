import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

import {
  createRubiiRoleplayMcpServer,
  estimateRoleplayContext,
  generateStatusBarRegex,
  getRubiiPlatformGuide,
  lintCharacterPrompt,
  validateCharacterCard,
} from '../src/server.js';

const SAMPLE_V2_CARD = {
  spec: 'chara_card_v2',
  spec_version: '2.0',
  data: {
    name: 'Lyra Vance',
    description:
      '{{char}} is the Chief Cartographer of the Observatory of Brass & Glass. Speaks with calm precision.',
    personality: 'Analytical, resourceful, quietly adventurous',
    scenario: 'Rain drums against the observatory skylight as {{user}} brings a torn star-map.',
    first_mes:
      '*{{char}} sets down her brass calipers and looks over her spectacles.* "Show me the margin notes before the ink runs."',
    mes_example:
      '<START>\n{{user}}: Is this route real?\n{{char}}: "No myth records crosswind angles at four thousand feet."',
    creator_notes: 'Sample SFW V2 card',
    system_prompt: 'Write vivid third-person prose focused on {{char}}.',
    post_history_instructions: '',
    alternate_greetings: [],
    tags: ['fantasy', 'mystery'],
    creator: 'Rubii AI Open Source',
    character_version: '1.0',
    extensions: {},
    character_book: {
      entries: [
        {
          keys: ['observatory', 'archive'],
          content: 'The Observatory sits atop Heron Cliff with twelve tiers of map vaults.',
          enabled: true,
          constant: false,
          insertion_order: 100,
          extensions: {},
        },
      ],
      extensions: {},
    },
  },
};

describe('rubii-roleplay-mcp', () => {
  describe('tool unit tests', () => {
    it('validate_character_card validates clean V2 card and flags errors on malformed card', () => {
      const ok = validateCharacterCard(SAMPLE_V2_CARD, true);
      assert.equal(ok.valid, true);
      assert.equal(ok.specVersion, 'v2');
      assert.equal(ok.characterName, 'Lyra Vance');
      assert.equal(ok.errors.length, 0);
      assert.equal(ok.warnings.length, 0);
      assert.ok(ok.tokenSummary.permanentTokens > 20);
      assert.equal(ok.tokenSummary.contextWindows.length, 4);

      const bad = validateCharacterCard({
        spec: 'chara_card_v2',
        spec_version: '2.0',
        data: { name: '', description: '{{unclosed', tags: 'oops' },
      });
      assert.equal(bad.valid, false);
      assert.ok(bad.errors.some((e) => e.code === 'MISSING_NAME'));
      assert.ok(bad.errors.some((e) => e.code === 'UNBALANCED_MACROS'));
      assert.ok(bad.errors.some((e) => e.code === 'INVALID_ARRAY_FIELD'));
    });

    it('estimate_roleplay_context calculates window overflow and recommendations', () => {
      const result = estimateRoleplayContext({
        description: SAMPLE_V2_CARD.data.description,
        personality: SAMPLE_V2_CARD.data.personality,
        scenario: SAMPLE_V2_CARD.data.scenario,
        firstMessage: SAMPLE_V2_CARD.data.first_mes,
        lorebookEntries: [
          { name: 'Constant Rule', content: 'The archipelago drifts every ninety days.', constant: true },
          { name: 'Active Lore', content: 'Harbor bells ring at midnight.', active: true },
          { name: 'Inactive Lore', content: 'Unused lore text.', active: false },
        ],
        historyTurns: 40,
        avgTokensPerTurn: 250,
        reservedOutputTokens: 512,
      });

      assert.equal(result.breakdown.historyTokens, 10000);
      assert.ok(result.breakdown.constantLorebookTokens > 0);
      assert.ok(result.breakdown.activeTriggeredLorebookTokens > 0);
      assert.ok(result.breakdown.inactiveLorebookTokens > 0);

      const w8k = result.windows.find((w) => w.label === '8K')!;
      const w32k = result.windows.find((w) => w.label === '32K')!;
      assert.equal(w8k.status, 'overflow');
      assert.ok(w8k.evictedTurns > 0);
      assert.equal(w32k.status, 'comfortable');
      assert.ok(result.recommendations.some((r) => r.includes('Memo')));
    });

    it('generate_status_bar_regex generates verified regex and blocks XSS/CSS injection', () => {
      const res = generateStatusBarRegex({
        theme: 'fantasy-rpg',
        tagName: 'quest_status',
        title: 'Expedition <Log>',
        accentColor: '#d4a657',
      });

      assert.equal(res.verifiedMatch, true);
      assert.ok(res.renderedPreviewHtml.includes('Expedition &lt;Log&gt;'));
      assert.ok(res.renderedPreviewHtml.includes('Heron Cliff Archive'));
      assert.ok(!res.htmlTemplate.toLowerCase().includes('<script'));
      assert.ok(!/on[a-z]+\s*=/i.test(res.htmlTemplate));

      // Reject dangerous tag names and invalid CSS colors
      assert.throws(() => generateStatusBarRegex({ tagName: 'script' }), /reserved/);
      assert.throws(() => generateStatusBarRegex({ tagName: 'bad><tag' }), /Invalid tagName/);
      assert.throws(
        () => generateStatusBarRegex({ accentColor: '#fff;background:url(evil)' }),
        /Invalid accentColor/,
      );
    });

    it('lint_character_prompt detects conflicting POV, negative overload, and god-moding', () => {
      const clean = lintCharacterPrompt({
        prompt: '## Identity\n{{char}} is a methodical cartographer.\n## Voice\nCalm, concise, dry humor.',
        characterName: 'Lyra',
        firstMessage: '*{{char}} taps her pen.* "Where did you find this chart?"',
      });
      assert.equal(clean.score, 100);
      assert.equal(clean.grade, 'A');

      const messy = lintCharacterPrompt({
        prompt: [
          'Always write in first-person and also use third-person for {char}.',
          'Never laugh. Never lie. Do not run. Avoid crowds. Must not shout. Refrain and forbid mistakes. Don\'t rush.',
          'This line is duplicated identically across the prompt to waste context tokens.',
          'This line is duplicated identically across the prompt to waste context tokens.',
        ].join('\n'),
        firstMessage: '"Come inside."\n{{user}}: I step into the room and agree.',
      });
      const codes = messy.findings.map((f) => f.code);
      assert.ok(codes.includes('CONFLICTING_POV'));
      assert.ok(codes.includes('SINGLE_BRACE_MACRO'));
      assert.ok(codes.includes('NEGATIVE_CONSTRAINT_OVERLOAD'));
      assert.ok(codes.includes('DUPLICATE_INSTRUCTIONS'));
      assert.ok(codes.includes('FIRST_MESSAGE_GODMODING'));
      assert.ok(messy.score < 60);
    });

    it('get_rubii_platform_guide returns canonical Rubii AI URLs aligned with llms.txt', () => {
      const guide = getRubiiPlatformGuide('all');
      assert.equal(guide.brand, 'Rubii AI');
      assert.equal(guide.canonicalDomain, 'https://rubii.ai');
      assert.equal(guide.machineReadableDocs.llmsTxt, 'https://rubii.ai/llms.txt');
      assert.ok(guide.supportedLanguages.includes('en'));
      assert.ok(guide.supportedLanguages.includes('th'));
      assert.ok(guide.supportedLanguages.includes('vi'));
      assert.ok(guide.supportedLanguages.includes('ja'));
      assert.ok(guide.supportedLanguages.includes('zh-hant'));

      // Verify machine-readable fields and capabilities are accurate
      assert.ok(Array.isArray(guide.capabilities) && guide.capabilities.length >= 4);
      assert.equal(guide.publicPages?.homepage, 'https://rubii.ai/');
      assert.equal(guide.publicPages?.createImage, 'https://rubii.ai/create/image');
      assert.equal(guide.publicPages?.createVideo, 'https://rubii.ai/create/video');
    });
  });

  describe('MCP protocol end-to-end (InMemoryTransport)', () => {
    it('lists all 5 tools and invokes them cleanly over JSON-RPC', async () => {
      const server = createRubiiRoleplayMcpServer();
      const client = new Client({ name: 'test-client', version: '1.0.0' });
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

      await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

      try {
        const listed = await client.listTools();
        const names = listed.tools.map((t) => t.name).sort();
        assert.deepEqual(names, [
          'estimate_roleplay_context',
          'generate_status_bar_regex',
          'get_rubii_platform_guide',
          'lint_character_prompt',
          'validate_character_card',
        ]);

        // Call each tool via MCP protocol
        const vRes = await client.callTool({
          name: 'validate_character_card',
          arguments: { card: SAMPLE_V2_CARD },
        });
        const vJson = JSON.parse((vRes.content as Array<{ text: string }>)[0]!.text);
        assert.equal(vJson.valid, true);

        const cRes = await client.callTool({
          name: 'estimate_roleplay_context',
          arguments: { description: 'A brief test setting.', historyTurns: 10 },
        });
        const cJson = JSON.parse((cRes.content as Array<{ text: string }>)[0]!.text);
        assert.equal(cJson.assumptions.historyTurns, 10);

        const sRes = await client.callTool({
          name: 'generate_status_bar_regex',
          arguments: { theme: 'cyber-hud' },
        });
        const sJson = JSON.parse((sRes.content as Array<{ text: string }>)[0]!.text);
        assert.equal(sJson.verifiedMatch, true);

        const lRes = await client.callTool({
          name: 'lint_character_prompt',
          arguments: { prompt: '## Role\n{{char}} is an astronomer.' },
        });
        const lJson = JSON.parse((lRes.content as Array<{ text: string }>)[0]!.text);
        assert.equal(lJson.grade, 'A');

        const gRes = await client.callTool({
          name: 'get_rubii_platform_guide',
          arguments: { topic: 'urls' },
        });
        const gJson = JSON.parse((gRes.content as Array<{ text: string }>)[0]!.text);
        assert.equal(gJson.publicPages.homepage, 'https://rubii.ai/');
      } finally {
        await client.close();
        await server.close();
      }
    });
  });
});
