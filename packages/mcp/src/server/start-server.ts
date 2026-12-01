import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { IMcpServerOptions } from '../types/index.js';
import { createMcpServer } from './create-server.js';

export const startMcpServer = async (options: IMcpServerOptions): Promise<McpServer> => {
  const server = createMcpServer(options);
  await server.connect(new StdioServerTransport());
  return server;
};
