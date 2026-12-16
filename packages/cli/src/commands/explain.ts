import type { Command } from 'commander';
import { addConfigOption } from '../program/lint-options';
import { explainRule, renderExplain } from '../rules-info/index';
import type { ICommandEnv } from '../types/index';

export const registerExplainCommand = (program: Command, env: ICommandEnv): void => {
  addConfigOption(program.command('explain <rule>').description('what a rule checks, why, examples and options'))
    .option('--json', 'print as JSON')
    .action(async (ruleId: string, flags: { config?: string; json?: boolean }) => {
      const description = await explainRule(ruleId, {
        cwd: env.io.cwd,
        ...(flags.config ? { configPath: flags.config } : {}),
      });

      env.io.stdout(
        flags.json ? `${JSON.stringify(description, null, 2)}\n` : renderExplain(description, env.io.color),
      );
    });
};
