import type { Command } from 'commander';
import { addConfigOption } from '../program/lint-options';
import { listRules, renderRulesTable } from '../rules-info/index';
import type { ICommandEnv } from '../types/index';

export const registerRulesCommand = (program: Command, env: ICommandEnv): void => {
  addConfigOption(program.command('rules').description('every rule from installed plugins, with its status'))
    .option('--json', 'print as JSON')
    .action(async (flags: { config?: string; json?: boolean }) => {
      const rules = await listRules({
        cwd: env.io.cwd,
        ...(flags.config ? { configPath: flags.config } : {}),
      });

      env.io.stdout(flags.json ? `${JSON.stringify(rules, null, 2)}\n` : renderRulesTable(rules, env.io.color));
    });
};
