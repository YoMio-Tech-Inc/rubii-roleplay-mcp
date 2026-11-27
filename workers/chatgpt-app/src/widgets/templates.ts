/**
 * Self-contained MCP Apps (text/html;profile=mcp-app) UI Widget templates.
 *
 * Standards compliance (2026-11 OpenAI Apps SDK / MCP Apps):
 * - Dual bridge support: MCP Apps postMessage JSON-RPC (`ui/initialize`,
 *   `ui/notifications/tool-result`, `ui/message`) + `window.openai` fallback.
 * - Zero external scripts, stylesheets, images, or iframes (empty CSP allowlists).
 * - Strict textContent DOM rendering (XSS-safe) and light/dark responsive theme.
 */

export const STORY_WORLD_WIDGET_URI = 'ui://widget/story-world-card-v1.html';
export const STATUS_BAR_WIDGET_URI = 'ui://widget/status-bar-preview-v1.html';
export const MCP_APP_MIME_TYPE = 'text/html;profile=mcp-app';

export interface WidgetResourceDescriptor {
  uri: string;
  name: string;
  title: string;
  description: string;
  mimeType: string;
  _meta: {
    ui: {
      prefersBorder: boolean;
      csp: {
        connectDomains: string[];
        resourceDomains: string[];
        frameDomains: string[];
      };
    };
    'openai/widgetPrefersBorder': boolean;
    'openai/widgetCSP': {
      connect_domains: string[];
      resource_domains: string[];
    };
  };
}

export const WIDGET_RESOURCES: WidgetResourceDescriptor[] = [
  {
    uri: STORY_WORLD_WIDGET_URI,
    name: 'story-world-card-v1',
    title: 'Story World & Opening Scene Card',
    description:
      'Interactive inline card displaying the crafted story world, character profile, opening scene, selectable story branches, and a link to continue on Rubii AI.',
    mimeType: MCP_APP_MIME_TYPE,
    _meta: {
      ui: {
        prefersBorder: true,
        csp: {
          connectDomains: [],
          resourceDomains: [],
          frameDomains: [],
        },
      },
      'openai/widgetPrefersBorder': true,
      'openai/widgetCSP': {
        connect_domains: [],
        resource_domains: [],
      },
    },
  },
  {
    uri: STATUS_BAR_WIDGET_URI,
    name: 'status-bar-preview-v1',
    title: 'Styles & Regex Status Bar Preview',
    description:
      'Inline preview card for a sandbox-safe HTML/CSS interactive fiction status bar, its capture-group regex pattern, and its LLM formatting prompt.',
    mimeType: MCP_APP_MIME_TYPE,
    _meta: {
      ui: {
        prefersBorder: true,
        csp: {
          connectDomains: [],
          resourceDomains: [],
          frameDomains: [],
        },
      },
      'openai/widgetPrefersBorder': true,
      'openai/widgetCSP': {
        connect_domains: [],
        resource_domains: [],
      },
    },
  },
];

const SHARED_CSS = `
:root {
  --bg: #ffffff;
  --surface: #f7f7f9;
  --border: #e3e5ec;
  --text: #16181f;
  --muted: #5b6270;
  --accent: #b83254;
  --accent-soft: rgba(184, 50, 84, 0.10);
  --accent-text: #ffffff;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #171921;
    --surface: #1f222d;
    --border: #303545;
    --text: #f2f4f8;
    --muted: #a2aab8;
    --accent: #f26d8d;
    --accent-soft: rgba(242, 109, 141, 0.14);
    --accent-text: #171921;
  }
}
:root[data-theme="dark"] {
  --bg: #171921;
  --surface: #1f222d;
  --border: #303545;
  --text: #f2f4f8;
  --muted: #a2aab8;
  --accent: #f26d8d;
  --accent-soft: rgba(242, 109, 141, 0.14);
  --accent-text: #171921;
}
:root[data-theme="light"] {
  --bg: #ffffff;
  --surface: #f7f7f9;
  --border: #e3e5ec;
  --text: #16181f;
  --muted: #5b6270;
  --accent: #b83254;
  --accent-soft: rgba(184, 50, 84, 0.10);
  --accent-text: #ffffff;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.5;
  font-size: 14px;
}
.card { display: flex; flex-direction: column; gap: 12px; }
.header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }
.title { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: -0.01em; }
.badges { display: flex; flex-wrap: wrap; gap: 6px; }
.badge {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--accent-soft);
  color: var(--accent);
}
.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
}
.label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  margin-bottom: 6px;
}
.prose { white-space: pre-wrap; margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 14.5px; line-height: 1.65; }
.branches { display: grid; grid-template-columns: 1fr; gap: 8px; }
.branch-btn {
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 12px;
  color: var(--text);
  cursor: pointer;
  transition: border-color 0.15s ease;
}
.branch-btn:hover { border-color: var(--accent); }
.branch-title { font-weight: 700; font-size: 13.5px; margin-bottom: 2px; }
.branch-desc { font-size: 12.5px; color: var(--muted); }
.cta-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding-top: 4px; }
.cta-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 14px;
  border-radius: 8px;
  background: var(--accent);
  color: var(--accent-text);
  font-weight: 600;
  font-size: 13px;
  text-decoration: none;
  border: none;
  cursor: pointer;
}
.muted { color: var(--muted); font-size: 12.5px; }
.code {
  margin: 0;
  padding: 10px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: auto;
}
.tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.tab-btn {
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.tab-btn.active { background: var(--accent); color: var(--accent-text); border-color: var(--accent); }
`;

const SHARED_BRIDGE_JS = `
(function initBridge(onData) {
  function applyTheme(theme) {
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function extractPayload(raw) {
    if (!raw) return null;
    if (raw.structuredContent && typeof raw.structuredContent === 'object') return raw.structuredContent;
    if (typeof raw === 'object') return raw;
    return null;
  }

  // 1. Check ChatGPT window.openai globals if present
  if (window.openai) {
    applyTheme(window.openai.theme);
    if (window.openai.toolOutput) {
      onData(extractPayload(window.openai.toolOutput));
    }
  }

  window.addEventListener('openai:set_globals', function(ev) {
    var g = ev && ev.detail && ev.detail.globals;
    if (!g) return;
    if (g.theme) applyTheme(g.theme);
    if (g.toolOutput) onData(extractPayload(g.toolOutput));
  });

  // 2. MCP Apps standard postMessage JSON-RPC bridge
  var nextId = 1;
  function postRpc(method, params, expectReply) {
    if (!window.parent || window.parent === window) return;
    var msg = { jsonrpc: '2.0', method: method, params: params || {} };
    if (expectReply) msg.id = nextId++;
    window.parent.postMessage(msg, '*');
  }

  window.addEventListener('message', function(ev) {
    var data = ev.data;
    if (!data || data.jsonrpc !== '2.0') return;
    if (data.method === 'ui/notifications/tool-result' && data.params) {
      onData(extractPayload(data.params));
    } else if (data.method === 'ui/notifications/host-context-changed' && data.params && data.params.theme) {
      applyTheme(data.params.theme);
    } else if (data.result && data.result.hostContext && data.result.hostContext.theme) {
      applyTheme(data.result.hostContext.theme);
    }
  });

  postRpc('ui/initialize', {
    appInfo: { name: 'rubii-story-worldbuilder', version: '1.0.0' },
    appCapabilities: {}
  }, true);

  window.__rubiiSendFollowUp = function(promptText) {
    if (window.openai && typeof window.openai.sendFollowUpMessage === 'function') {
      window.openai.sendFollowUpMessage({ prompt: promptText });
      return;
    }
    postRpc('ui/message', {
      role: 'user',
      content: [{ type: 'text', text: promptText }]
    }, true);
  };

  window.__rubiiOpenExternal = function(url, ev) {
    if (window.openai && typeof window.openai.openExternal === 'function') {
      if (ev) ev.preventDefault();
      window.openai.openExternal({ href: url });
    }
  };
})
`;

export function getStoryWorldWidgetHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Rubii Story Worldbuilder</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<div id="root" class="card">
  <div class="muted">Preparing your interactive story world…</div>
</div>
<script>
${SHARED_BRIDGE_JS}(function render(data) {
  if (!data || !data.worldTitle) return;
  var root = document.getElementById('root');
  root.textContent = '';

  var header = document.createElement('div');
  header.className = 'header';
  var title = document.createElement('h2');
  title.className = 'title';
  title.textContent = data.worldTitle;
  header.appendChild(title);

  var badges = document.createElement('div');
  badges.className = 'badges';
  [data.genre, data.suggestedStatusBarTheme, (data.estimatedPermanentTokens ? '~' + data.estimatedPermanentTokens + ' tok' : '')]
    .filter(Boolean)
    .forEach(function(label) {
      var b = document.createElement('span');
      b.className = 'badge';
      b.textContent = label;
      badges.appendChild(b);
    });
  header.appendChild(badges);
  root.appendChild(header);

  if (data.characterProfile) {
    var cp = document.createElement('div');
    cp.className = 'panel';
    var lbl = document.createElement('div');
    lbl.className = 'label';
    lbl.textContent = 'Lead Character';
    var body = document.createElement('div');
    body.textContent = data.characterProfile.name + ' — ' + data.characterProfile.role + '. ' + (data.characterProfile.speechStyle || '');
    cp.appendChild(lbl);
    cp.appendChild(body);
    root.appendChild(cp);
  }

  if (data.openingScene) {
    var scene = document.createElement('div');
    scene.className = 'panel';
    var slbl = document.createElement('div');
    slbl.className = 'label';
    slbl.textContent = 'Scene One Opening';
    var prose = document.createElement('p');
    prose.className = 'prose';
    prose.textContent = data.openingScene;
    scene.appendChild(slbl);
    scene.appendChild(prose);
    root.appendChild(scene);
  }

  if (Array.isArray(data.storyBranches) && data.storyBranches.length > 0) {
    var bWrap = document.createElement('div');
    var blbl = document.createElement('div');
    blbl.className = 'label';
    blbl.textContent = 'Choose a Next Move';
    bWrap.appendChild(blbl);
    var grid = document.createElement('div');
    grid.className = 'branches';
    data.storyBranches.forEach(function(branch) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'branch-btn';
      var bt = document.createElement('div');
      bt.className = 'branch-title';
      bt.textContent = branch.title;
      var bd = document.createElement('div');
      bd.className = 'branch-desc';
      bd.textContent = branch.actionPrompt + (branch.narrativeStakes ? ' (' + branch.narrativeStakes + ')' : '');
      btn.appendChild(bt);
      btn.appendChild(bd);
      btn.addEventListener('click', function() {
        window.__rubiiSendFollowUp('Continue Scene Two with branch "' + branch.title + '": ' + branch.actionPrompt);
      });
      grid.appendChild(btn);
    });
    bWrap.appendChild(grid);
    root.appendChild(bWrap);
  }

  if (data.continueOnRubii && data.continueOnRubii.url) {
    var ctaRow = document.createElement('div');
    ctaRow.className = 'cta-row';
    var note = document.createElement('span');
    note.className = 'muted';
    note.textContent = 'Ready for Web & iOS play with 24K Story Memo & Styles';
    var link = document.createElement('a');
    link.className = 'cta-link';
    link.href = data.continueOnRubii.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = data.continueOnRubii.label || 'Open in Rubii AI';
    link.addEventListener('click', function(ev) {
      window.__rubiiOpenExternal(data.continueOnRubii.url, ev);
    });
    ctaRow.appendChild(note);
    ctaRow.appendChild(link);
    root.appendChild(ctaRow);
  }
});
</script>
</body>
</html>`;
}

export function getStatusBarWidgetHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Rubii Styles & Regex Preview</title>
<style>${SHARED_CSS}</style>
</head>
<body>
<div id="root" class="card">
  <div class="muted">Rendering sandbox-safe status bar layout…</div>
</div>
<script>
${SHARED_BRIDGE_JS}(function render(data) {
  if (!data || !data.regexPattern) return;
  var root = document.getElementById('root');
  root.textContent = '';

  var header = document.createElement('div');
  header.className = 'header';
  var title = document.createElement('h2');
  title.className = 'title';
  title.textContent = (data.title || 'Status Bar Layout') + ' (' + data.theme + ')';
  header.appendChild(title);

  var badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = data.verifiedMatch ? 'Regex Verified' : 'Check Regex';
  header.appendChild(badge);
  root.appendChild(header);

  var tabs = document.createElement('div');
  tabs.className = 'tabs';
  var contentBox = document.createElement('div');
  contentBox.className = 'panel';

  var panes = [
    { id: 'sample', label: 'Model Output', text: data.sampleModelOutput || '' },
    { id: 'regex', label: 'Regex Rule', text: '/' + data.regexPattern + '/' + (data.regexFlags || 'gi') },
    { id: 'prompt', label: 'Prompt Instruction', text: data.promptInstruction || '' },
    { id: 'html', label: 'HTML Template', text: data.htmlTemplate || '' }
  ];

  function selectPane(paneId) {
    contentBox.textContent = '';
    var active = panes.find(function(p) { return p.id === paneId; }) || panes[0];
    var pre = document.createElement('pre');
    pre.className = 'code';
    pre.textContent = active.text;
    contentBox.appendChild(pre);
    Array.prototype.forEach.call(tabs.children, function(btn) {
      btn.classList.toggle('active', btn.getAttribute('data-pane') === active.id);
    });
  }

  panes.forEach(function(pane) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab-btn';
    btn.setAttribute('data-pane', pane.id);
    btn.textContent = pane.label;
    btn.addEventListener('click', function() { selectPane(pane.id); });
    tabs.appendChild(btn);
  });

  root.appendChild(tabs);
  root.appendChild(contentBox);
  selectPane('sample');

  if (data.cookbookLink && data.cookbookLink.url) {
    var ctaRow = document.createElement('div');
    ctaRow.className = 'cta-row';
    var note = document.createElement('span');
    note.className = 'muted';
    note.textContent = 'Static HTML + inline CSS only (no scripts or external assets)';
    var link = document.createElement('a');
    link.className = 'cta-link';
    link.href = data.cookbookLink.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = data.cookbookLink.label || 'Open Styles Cookbook';
    link.addEventListener('click', function(ev) {
      window.__rubiiOpenExternal(data.cookbookLink.url, ev);
    });
    ctaRow.appendChild(note);
    ctaRow.appendChild(link);
    root.appendChild(ctaRow);
  }
});
</script>
</body>
</html>`;
}

export function readWidgetResource(uri: string): {
  uri: string;
  mimeType: string;
  text: string;
  _meta: WidgetResourceDescriptor['_meta'];
} | null {
  const descriptor = WIDGET_RESOURCES.find((r) => r.uri === uri);
  if (!descriptor) return null;
  const text =
    uri === STORY_WORLD_WIDGET_URI ? getStoryWorldWidgetHtml() : getStatusBarWidgetHtml();
  return {
    uri: descriptor.uri,
    mimeType: descriptor.mimeType,
    text,
    _meta: descriptor._meta,
  };
}
