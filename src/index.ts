#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRubiiRoleplayMcpServer } from './server.js';

async function main(): Promise<void> {
  const server = createRubiiRoleplayMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal error starting rubii-roleplay-mcp:', err);
  process.exit(1);
});
