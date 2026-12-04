import type { Command } from 'commander';
import { addConfigOption } from '../program/lint-options.js';
import type { ICommandEnv } from '../types/index.js';

export const registerMcpCommand = (program: Command, env: ICommandEnv): void => {
  addConfigOption(program.command('mcp').description('start the MCP server on stdio')).action(async (flags: { config?: string }) => {
    const { startMcpServer } = await import('@uiaudit/mcp');
    await startMcpServer({ cwd: env.io.cwd, ...(flags.config ? { configPath: flags.config } : {}) });
  });
};
