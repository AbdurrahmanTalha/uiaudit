import { relative } from 'node:path';
import type { Command } from 'commander';
import { DEFAULT_CONTEXT_FILE, TERM_VARIANTS_RULE_ID } from '../constants/index';
import { acceptCluster, extractClusters, saveReview } from '../glossary/index';
import { addTargetOptions, lintOptionsFromFlags } from '../program/lint-options';
import { lintTargets, resolveRunConfig } from '../runtime/index';
import type { ICommandEnv, ILintFlags, TGlossaryCluster } from '../types/index';

const clusterLines = (cluster: TGlossaryCluster): string[] => [
  `${cluster.id}`,
  `  suggested: "${cluster.canonical}"`,
  `  variants:  ${cluster.variants.map((variant) => `"${variant}"`).join(', ')}`,
  ...(cluster.pages.length > 0 ? [`  pages:     ${cluster.pages.join(', ')}`] : []),
];

const registerReview = (glossary: Command, env: ICommandEnv): void => {
  addTargetOptions(
    glossary.command('review [targets...]').description('list naming variants found across pages'),
  ).action(async (targets: string[], flags: ILintFlags) => {
    const result = await lintTargets({
      ...lintOptionsFromFlags(targets, flags, env),
      rules: [TERM_VARIANTS_RULE_ID],
      baselinePath: false,
    });

    const clusters = extractClusters(result.result.issues);
    const path = await saveReview(env.io.cwd, clusters);

    if (clusters.length === 0) {
      env.io.stdout('No naming variants found.\n');

      return;
    }

    env.io.stdout(`${clusters.flatMap(clusterLines).join('\n')}\n\n`);
    env.io.stdout(`${clusters.length} cluster(s) saved to ${relative(env.io.cwd, path)}.\n`);

    env.io.stdout(
      'Accept one with `uiaudit glossary accept <cluster>`, or `--distinct` if the names mean different things.\n',
    );
  });
};

const registerAccept = (glossary: Command, env: ICommandEnv): void => {
  glossary
    .command('accept <cluster>')
    .description('save a reviewed cluster to the glossary (or to distinct) in the context file')
    .option('--distinct', 'the variants are different things: save them to `distinct`')
    .option('--name <term>', 'use this as the canonical name instead of the suggestion')
    .option('-c, --config <file>', 'path to a uiaudit config file')
    .option('--context <file>', 'context file to update')
    .action(
      async (clusterId: string, flags: { distinct?: boolean; name?: string; config?: string; context?: string }) => {
        const { config } = await resolveRunConfig(
          env.io.cwd,
          flags.config,
          flags.context ? { contextPath: flags.context } : {},
        );

        const outcome = await acceptCluster({
          cwd: env.io.cwd,
          clusterId,
          contextPath: config.context ?? DEFAULT_CONTEXT_FILE,
          distinct: Boolean(flags.distinct),
          ...(flags.name ? { canonical: flags.name } : {}),
        });

        const where = relative(env.io.cwd, outcome.contextPath);

        env.io.stdout(
          outcome.mode === 'distinct'
            ? `Saved ${outcome.cluster.variants.map((v) => `"${v}"`).join(', ')} as distinct in ${where}.\n`
            : `Added "${outcome.cluster.canonical}" to the glossary in ${where}.\n`,
        );
      },
    );
};

export const registerGlossaryCommand = (program: Command, env: ICommandEnv): void => {
  const glossary = program.command('glossary').description('review and accept naming variants');

  registerReview(glossary, env);
  registerAccept(glossary, env);
};
