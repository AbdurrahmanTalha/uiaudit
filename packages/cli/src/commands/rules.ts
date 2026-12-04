import type { Command } from 'commander';
import { addConfigOption } from '../program/lint-options.js';
import { listRules, renderRulesTable } from '../rules-info/index.js';
import type { ICommandEnv } from '../types/index.js';

export const registerRulesCommand = (program: Command, env: ICommandEnv): void => {
  addConfigOption(program.command('rules').description('every rule from installed plugins, with its status'))
    .option('--json', 'print as JSON')
    .option('--ai', 'show AI rules as enabled when the AI plugin is loaded')
    .option('--no-ai', 'show AI rules as skipped')
    .action(async (flags: { config?: string; json?: boolean; ai?: boolean }) => {
      const rules = await listRules({
        cwd: env.io.cwd,
        ...(flags.config ? { configPath: flags.config } : {}),
        ...(flags.ai !== undefined ? { ai: flags.ai } : {}),
      });
      env.io.stdout(flags.json ? `${JSON.stringify(rules, null, 2)}\n` : renderRulesTable(rules, env.io.color));
    });
};
