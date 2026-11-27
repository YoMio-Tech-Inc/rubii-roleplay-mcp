import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { resolve } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { handleRequest, type Env } from '../src/index.js';
import { MCP_TOOLS } from '../src/mcp/protocol.js';
import { MCP_APP_MIME_TYPE, STATUS_BAR_WIDGET_URI, STORY_WORLD_WIDGET_URI } from '../src/widgets/templates.js';

const FORBIDDEN_COPY_PATTERN =
  /\b(sfw|brand-safe|family-friendly|nsfw|uncensored|18\+|adults?\s+only|ai\s+girlfriend|ai\s+boyfriend|companion|character\s+voice|unlimited\s+chat)\b/i;

let server: Server;
let baseUrl = '';
const testEnv: Env = {
  APP_NAME: 'Rubii Story Worldbuilder',
  APP_VERSION: '1.0.0',
  CANONICAL_SITE_URL: 'https://rubii.ai',
  OPENAI_APPS_CHALLENGE: 'oai-verify-test-token-202611',
};

async function postMcp(body: unknown) {
  const res = await fetch(`${baseUrl}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  return {
    status: res.status,
    headers: res.headers,
    text,
    json: text ? JSON.parse(text) : null,
  };
}

describe('Rubii Story Worldbuilder — Streamable HTTP MCP Server & Apps SDK Compliance', () => {
  before(async () => {
    server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const url = `http://127.0.0.1:${(server.address() as { port: number }).port}${req.url ?? '/'}`;
      const method = req.method ?? 'GET';
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === 'string') headers.set(k, v);
        else if (Array.isArray(v)) headers.set(k, v.join(', '));
      }
      const webReq = new Request(url, {
        method,
        headers,
        body: method === 'GET' || method === 'HEAD' || method === 'OPTIONS' ? undefined : Buffer.concat(chunks),
      });
      const webRes = await handleRequest(webReq, testEnv);
      res.statusCode = webRes.status;
      webRes.headers.forEach((value, key) => res.setHeader(key, value));
      const buf = Buffer.from(await webRes.arrayBuffer());
      res.end(buf);
    });

    await new Promise<void>((resolvePromise) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolvePromise();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolvePromise, reject) => {
      server.close((err) => (err ? reject(err) : resolvePromise()));
    });
  });

  it('serves /.well-known/openai-apps-challenge as exact plain text and /health metadata', async () => {
    const challengeRes = await fetch(`${baseUrl}/.well-known/openai-apps-challenge`);
    assert.equal(challengeRes.status, 200);
    assert.match(challengeRes.headers.get('content-type') ?? '', /text\/plain/i);
    assert.equal(await challengeRes.text(), 'oai-verify-test-token-202611');

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(health.status, 'ok');
    assert.equal(health.transport, 'streamable-http');
    assert.equal(health.auth, 'noauth');
    assert.deepEqual(health.tools, [
      'craft_story_world',
      'build_status_bar_layout',
      'audit_character_card',
      'compare_story_memory_budget',
      'explore_rubii_guides',
    ]);
  });

  it('handles Streamable HTTP initialize, notifications/initialized, ping, and method semantics', async () => {
    const init = await postMcp({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'chatgpt-test-client', version: '1.0.0' },
      },
    });
    assert.equal(init.status, 200);
    assert.equal(init.json.result.protocolVersion, '2025-06-18');
    assert.equal(init.json.result.serverInfo.name, 'rubii-story-worldbuilder');
    assert.ok(init.json.result.capabilities.tools);
    assert.ok(init.json.result.capabilities.resources);

    const notif = await postMcp({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });
    assert.equal(notif.status, 202);
    assert.equal(notif.text, '');

    const ping = await postMcp({ jsonrpc: '2.0', id: 2, method: 'ping' });
    assert.equal(ping.status, 200);
    assert.deepEqual(ping.json.result, {});

    const getMcp = await fetch(`${baseUrl}/mcp`);
    assert.equal(getMcp.status, 405);

    const delMcp = await fetch(`${baseUrl}/mcp`, { method: 'DELETE' });
    assert.equal(delMcp.status, 204);
  });

  it('exposes all 5 tools via tools/list with explicit OpenAI annotations, securitySchemes, and UI templates', async () => {
    const res = await postMcp({ jsonrpc: '2.0', id: 3, method: 'tools/list', params: {} });
    assert.equal(res.status, 200);
    const tools = res.json.result.tools as typeof MCP_TOOLS;
    assert.equal(tools.length, 5);

    for (const tool of tools) {
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
      assert.equal(tool.annotations.openWorldHint, false);
      assert.equal(tool.annotations.idempotentHint, true);
      assert.deepEqual(tool._meta.securitySchemes, [{ type: 'noauth' }]);
      assert.equal(FORBIDDEN_COPY_PATTERN.test(tool.description), false, `Forbidden wording in ${tool.name}`);
      assert.equal(FORBIDDEN_COPY_PATTERN.test(tool.title), false, `Forbidden wording in title ${tool.name}`);
    }

    const craft = tools.find((t) => t.name === 'craft_story_world');
    assert.equal((craft?._meta.ui as { resourceUri: string }).resourceUri, STORY_WORLD_WIDGET_URI);
    assert.equal(craft?._meta['openai/outputTemplate'], STORY_WORLD_WIDGET_URI);

    const statusBar = tools.find((t) => t.name === 'build_status_bar_layout');
    assert.equal((statusBar?._meta.ui as { resourceUri: string }).resourceUri, STATUS_BAR_WIDGET_URI);
    assert.equal(statusBar?._meta['openai/outputTemplate'], STATUS_BAR_WIDGET_URI);
  });

  it('executes craft_story_world via POST /mcp with structuredContent, 3 branches, and utm_source=chatgpt_app', async () => {
    const res = await postMcp({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: {
        name: 'craft_story_world',
        arguments: {
          genre: 'wuxia xianxia',
          atmosphere: 'autumn river fog and copper wind chimes',
          relationshipDynamic: 'former rivals bound by a broken jade tally',
          language: 'zh-hant',
        },
      },
    });
    assert.equal(res.status, 200);
    const out = res.json.result;
    assert.equal(out.isError, undefined);
    assert.equal(out.structuredContent.language, 'zh-hant');
    assert.equal(out.structuredContent.storyBranches.length, 3);
    assert.match(out.structuredContent.openingScene, /\{\{user\}\}/);
    assert.equal(out.structuredContent.characterCardV2Draft.spec, 'chara_card_v2');
    assert.match(
      out.structuredContent.continueOnRubii.url,
      /^https:\/\/rubii\.ai\/create\/character\?utm_source=chatgpt_app&utm_medium=apps_sdk/,
    );
    assert.equal(FORBIDDEN_COPY_PATTERN.test(out.content[0].text), false);
  });

  it('executes build_status_bar_layout with verified regex and zero unsafe scripts', async () => {
    const res = await postMcp({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: {
        name: 'build_status_bar_layout',
        arguments: {
          theme: 'phone-chat',
          tagName: 'phone_msg',
          title: 'Late Night Thread',
        },
      },
    });
    assert.equal(res.status, 200);
    const sc = res.json.result.structuredContent;
    assert.equal(sc.theme, 'phone-chat');
    assert.equal(sc.tagName, 'phone_msg');
    assert.equal(sc.verifiedMatch, true);
    assert.doesNotMatch(sc.htmlTemplate, /<script|onerror=|onload=|javascript:/i);
    assert.doesNotMatch(sc.renderedPreviewHtml, /<script|onerror=|onload=|javascript:/i);
  });

  it('executes audit_character_card on both V2 cards and exported C.AI definitions', async () => {
    const caiCard = {
      char_name: 'Mira Chen',
      title: 'Midnight Cartographer',
      char_persona: 'Methodical, witty archivist who maps disappearing city alleys.',
      world_scenario: 'Meridian Harbour during autumn fog.',
      char_greeting: 'The streetlamp flickered twice as {{user}} stepped under the awning.',
      example_dialogue: '{{random_user_1}}: Is the map complete?\n{{char}}: Not until midnight.',
    };
    const res = await postMcp({
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: {
        name: 'audit_character_card',
        arguments: { card: caiCard },
      },
    });
    assert.equal(res.status, 200);
    const sc = res.json.result.structuredContent;
    assert.equal(sc.valid, true);
    assert.equal(sc.detectedFormat, 'cai_definition');
    assert.equal(sc.characterName, 'Mira Chen');
    assert.equal(sc.normalizedV2Draft.spec, 'chara_card_v2');
    assert.doesNotMatch(sc.normalizedV2Draft.data.mes_example, /random_user_1/);
    assert.equal(sc.tokenSummary.contextWindows.length, 4);
  });

  it('executes compare_story_memory_budget across 8K–32K windows', async () => {
    const res = await postMcp({
      jsonrpc: '2.0',
      id: 13,
      method: 'tools/call',
      params: {
        name: 'compare_story_memory_budget',
        arguments: {
          description: 'A detailed worldbuilding sheet for the Clockwork Conservatory of Mirelle.',
          memoText: 'Chapter 1: Agreed to meet Rowan before the harbor bell. Key item: Brass Astrolabe.',
          historyTurns: 36,
          avgTokensPerTurn: 260,
          lorebookEntries: [
            { name: 'Guild Laws', content: 'No contract is binding unless spoken under open sky.', constant: true },
            { name: 'Harbor Tide', content: 'Early tides seal the cliff gates until dawn.', active: true },
          ],
        },
      },
    });
    assert.equal(res.status, 200);
    const sc = res.json.result.structuredContent;
    assert.ok(sc.breakdown.totalProjectedTokens > 9000);
    const w8k = sc.windows.find((w: { windowTokens: number }) => w.windowTokens === 8192);
    const w24k = sc.windows.find((w: { windowTokens: number }) => w.windowTokens === 24576);
    assert.equal(w8k.status, 'overflow');
    assert.equal(w24k.status, 'healthy');
    assert.ok(w24k.maxHistoryTurnsBeforePruning > 60);
  });

  it('executes explore_rubii_guides aligned with llms.txt across locales', async () => {
    const res = await postMcp({
      jsonrpc: '2.0',
      id: 14,
      method: 'tools/call',
      params: {
        name: 'explore_rubii_guides',
        arguments: { language: 'ja', intent: 'interactive_fiction' },
      },
    });
    assert.equal(res.status, 200);
    const sc = res.json.result.structuredContent;
    assert.equal(sc.resolvedLocale, 'ja');
    assert.ok(sc.guides.some((g: { url: string }) => g.url.includes('https://rubii.ai/ja/ai-character-chat')));
    assert.equal(sc.machineReadableIndexes.llmsTxt, 'https://rubii.ai/llms.txt');
    assert.equal(FORBIDDEN_COPY_PATTERN.test(res.json.result.content[0].text), false);
  });

  it('serves both MCP Apps HTML widgets via resources/list and resources/read with strict empty CSP', async () => {
    const listRes = await postMcp({ jsonrpc: '2.0', id: 20, method: 'resources/list', params: {} });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.result.resources.length, 2);

    for (const uri of [STORY_WORLD_WIDGET_URI, STATUS_BAR_WIDGET_URI]) {
      const readRes = await postMcp({
        jsonrpc: '2.0',
        id: 21,
        method: 'resources/read',
        params: { uri },
      });
      assert.equal(readRes.status, 200);
      const item = readRes.json.result.contents[0];
      assert.equal(item.uri, uri);
      assert.equal(item.mimeType, MCP_APP_MIME_TYPE);
      assert.match(item.text, /<!doctype html>/i);
      assert.match(item.text, /ui\/initialize/);
      assert.match(item.text, /window\.openai/);
      assert.deepEqual(item._meta.ui.csp.connectDomains, []);
      assert.deepEqual(item._meta.ui.csp.resourceDomains, []);
      assert.deepEqual(item._meta.ui.csp.frameDomains, []);
    }
  });

  it('validates plugin-package/plugin.json against 2026-11 OpenAI directory limits and copy redlines', () => {
    const raw = readFileSync(resolve(process.cwd(), 'plugin-package/plugin.json'), 'utf8');
    const manifest = JSON.parse(raw);
    const iface = manifest.extensions['com.openai'].interface;
    const review = manifest.extensions['com.openai'].review;

    assert.ok(iface.displayName.length <= 30, `displayName exceeds 30 chars: ${iface.displayName.length}`);
    assert.ok(iface.shortDescription.length <= 30, `shortDescription exceeds 30 chars: ${iface.shortDescription.length}`);
    assert.ok(iface.longDescription.length <= 4000);
    assert.equal(iface.defaultPrompt.length, 3);
    for (const p of iface.defaultPrompt) {
      assert.ok(p.length <= 128);
      assert.doesNotMatch(p, /@/);
    }
    assert.equal(review.test_cases.positive.length, 5);
    assert.equal(review.test_cases.negative.length, 3);
    assert.equal(review.commerce, false);
    assert.equal(FORBIDDEN_COPY_PATTERN.test(raw), false, 'Forbidden brand/policy copy detected in plugin.json');
  });
});
