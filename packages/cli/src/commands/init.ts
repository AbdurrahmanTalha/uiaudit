import { relative } from 'node:path';
import type { Command } from 'commander';
import { runInit } from '../init/index.js';
import type { ICommandEnv, IInitOutcome } from '../types/index.js';

const describeOutcome = (outcome: IInitOutcome, cwd: string): string[] => [
  `${outcome.wroteConfig ? 'Wrote' : 'Kept existing'} ${relative(cwd, outcome.configPath)}`,
  `${outcome.wroteContext ? 'Wrote' : 'Kept existing'} ${relative(cwd, outcome.contextPath)} (${outcome.pages} page(s), ${outcome.glossary} glossary entr${outcome.glossary === 1 ? 'y' : 'ies'})`,
  outcome.usedLlm ? 'Purposes and audience were drafted by the LLM: review them.' : 'Drafted deterministically: fill in product, audience and page purposes.',
  ...(outcome.gitignoreUpdated ? ['Added .uiaudit/auth/ to .gitignore'] : []),
  ...(!outcome.wroteConfig || !outcome.wroteContext ? ['Use --force to overwrite existing files.'] : []),
];

export const registerInitCommand = (program: Command, env: ICommandEnv): void => {
  program
    .command('init <target>')
    .description('draft uiaudit.config.ts and uiaudit.context.yaml from a URL or file')
    .option('--force', 'overwrite existing files')
    .option('--no-ai', 'do not ask the LLM to draft purposes and audience')
    .option('--limit <n>', 'maximum pages to crawl', Number)
    .option('--depth <n>', 'maximum crawl depth', Number)
    .action(async (target: string, flags: { force?: boolean; ai?: boolean; limit?: number; depth?: number }) => {
      const outcome = await runInit({
        cwd: env.io.cwd,
        target,
        force: Boolean(flags.force),
        ...(flags.ai === false ? { ai: false } : {}),
        ...(flags.limit ? { limit: flags.limit } : {}),
        ...(flags.depth !== undefined ? { depth: flags.depth } : {}),
      });
      env.io.stdout(`${describeOutcome(outcome, env.io.cwd).join('\n')}\n`);
    });
};
