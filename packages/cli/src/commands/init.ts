import { relative } from 'node:path';
import type { Command } from 'commander';
import { runInit } from '../init/index';
import type { ICommandEnv, IInitOutcome } from '../types/index';

const describeOutcome = (outcome: IInitOutcome, cwd: string): string[] => [
  outcome.wroteConfig
    ? `Wrote ${relative(cwd, outcome.configPath)} (${outcome.pages} page(s))`
    : `Kept existing ${relative(cwd, outcome.configPath)}`,
  `${outcome.wroteContext ? 'Wrote' : 'Kept existing'} ${relative(cwd, outcome.contextPath)} (${outcome.glossary} glossary entr${outcome.glossary === 1 ? 'y' : 'ies'})`,
  'Fill in product, audience and page purposes.',
  ...(outcome.gitignoreUpdated ? ['Added .uiaudit/auth/ to .gitignore'] : []),
  ...(!outcome.wroteConfig || !outcome.wroteContext ? ['Use --force to overwrite existing files.'] : []),
];

export const registerInitCommand = (program: Command, env: ICommandEnv): void => {
  program
    .command('init <target>')
    .description('draft uiaudit.config.ts and uiaudit.context.yaml from a URL or file')
    .option('--force', 'overwrite existing files')
    .option('--limit <n>', 'maximum pages to crawl', Number)
    .option('--depth <n>', 'maximum crawl depth', Number)
    .action(async (target: string, flags: { force?: boolean; limit?: number; depth?: number }) => {
      const outcome = await runInit({
        cwd: env.io.cwd,
        target,
        force: Boolean(flags.force),
        ...(flags.limit ? { limit: flags.limit } : {}),
        ...(flags.depth !== undefined ? { depth: flags.depth } : {}),
      });

      for (const line of describeOutcome(outcome, env.io.cwd)) {
        env.logger.info(line);
      }
    });
};
