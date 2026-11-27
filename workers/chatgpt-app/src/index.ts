import {
  handleJsonRpcMessage,
  MCP_TOOLS,
  SERVER_NAME,
  SERVER_VERSION,
  type JsonRpcResponse,
} from './mcp/protocol.js';

export interface Env {
  APP_NAME?: string;
  APP_VERSION?: string;
  CANONICAL_SITE_URL?: string;
  OPENAI_APPS_CHALLENGE?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export async function handleRequest(request: Request, env: Env = {}): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // CORS preflight
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // OpenAI Apps / Plugins domain verification endpoint
  if (path === '/.well-known/openai-apps-challenge' && (method === 'GET' || method === 'HEAD')) {
    const token = env.OPENAI_APPS_CHALLENGE?.trim();
    if (!token) {
      return new Response('Domain verification challenge token is not configured.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    return new Response(method === 'HEAD' ? null : token, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  // Health & public service discovery endpoint
  if ((path === '/' || path === '/health') && (method === 'GET' || method === 'HEAD')) {
    return jsonResponse({
      status: 'ok',
      name: env.APP_NAME ?? 'Rubii Story Worldbuilder',
      server: SERVER_NAME,
      version: env.APP_VERSION ?? SERVER_VERSION,
      mcpEndpoint: `${url.origin}/mcp`,
      transport: 'streamable-http',
      auth: 'noauth',
      tools: MCP_TOOLS.map((t) => t.name),
      website: env.CANONICAL_SITE_URL ?? 'https://rubii.ai',
      privacyPolicy: 'https://rubii.ai/privacy-policy',
      termsOfService: 'https://rubii.ai/terms-of-service',
    });
  }

  // Remote Streamable HTTP MCP Endpoint
  if (path === '/mcp') {
    if (method === 'DELETE') {
      // Stateless server: acknowledge session cleanup cleanly
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (method === 'GET') {
      // Stateless Streamable HTTP MCP servers without server-initiated SSE streams return 405
      return jsonResponse(
        {
          error: 'Method Not Allowed',
          message:
            'This stateless Streamable HTTP MCP server handles JSON-RPC requests via POST /mcp.',
        },
        405,
        { Allow: 'POST, DELETE, OPTIONS' },
      );
    }

    if (method !== 'POST') {
      return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'POST, DELETE, OPTIONS' });
    }

    let payload: unknown;
    try {
      const rawText = await request.text();
      if (!rawText.trim()) {
        return jsonResponse(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error: empty request body.' },
          },
          400,
        );
      }
      payload = JSON.parse(rawText);
    } catch {
      return jsonResponse(
        {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error: invalid JSON.' },
        },
        400,
      );
    }

    // Batch JSON-RPC support
    if (Array.isArray(payload)) {
      if (payload.length === 0) {
        return jsonResponse(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32600, message: 'Invalid Request: empty JSON-RPC batch.' },
          },
          400,
        );
      }
      const responses: JsonRpcResponse[] = [];
      for (const item of payload) {
        const res = handleJsonRpcMessage(item);
        if (res !== null) responses.push(res);
      }
      if (responses.length === 0) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return jsonResponse(responses, 200);
    }

    const response = handleJsonRpcMessage(payload);
    if (response === null) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return jsonResponse(response, 200);
  }

  return jsonResponse({ error: 'Not Found' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
};
