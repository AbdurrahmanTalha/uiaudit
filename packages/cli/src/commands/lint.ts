import type { Command } from 'commander';
import { FLOW_SCOPE, FLOWS_COMMAND, PLUGIN_COMMANDS } from '../constants/index';
import { addLintOptions, lintOptionsFromFlags } from '../program/lint-options';
import { printZeroConfigNotice, writeReport } from '../program/report-output';
import { allRules } from '../rules-info/index';
import { lintTargets, resolveRunConfig } from '../runtime/index';
import type { ICommandEnv, ILintFlags, ILintTargetsOptions } from '../types/index';
import { CliUsageError } from '../utils/index';

export const executeLint = async (
  targets: string[],
  flags: ILintFlags,
  env: ICommandEnv,
  scope: Pick<ILintTargetsOptions, 'onlyPlugins' | 'rules'> = {},
): Promise<void> => {
  const options = { ...lintOptionsFromFlags(targets, flags, env), ...scope };
  const result = await lintTargets(options);

  printZeroConfigNotice(result, env.io, Boolean(flags.quiet));
  await writeReport(result.output, flags.output, env.io);
  env.setExitCode(result.exitCode);
};

const flowRuleIds = async (env: ICommandEnv, flags: ILintFlags): Promise<string[]> => {
  const runConfig = await resolveRunConfig(env.io.cwd, flags.config);

  const ids = allRules(runConfig.plugins)
    .filter((entry) => entry.rule.meta.scope === FLOW_SCOPE)
    .map((entry) => entry.rule.meta.id);

  if (ids.length === 0) {
    throw new CliUsageError('No loaded plugin provides flow rules.');
  }

  return ids;
};

const registerPluginCommand = (program: Command, env: ICommandEnv, pluginName: string): void => {
  addLintOptions(program.command(`${pluginName} [targets...]`).description(`run only the ${pluginName} rules`)).action(
    async (targets: string[], flags: ILintFlags) => executeLint(targets, flags, env, { onlyPlugins: [pluginName] }),
  );
};

const registerFlowsCommand = (program: Command, env: ICommandEnv): void => {
  addLintOptions(program.command(`${FLOWS_COMMAND} [targets...]`).description('run only the flow rules')).action(
    async (targets: string[], flags: ILintFlags) =>
      executeLint(targets, flags, env, { rules: [...(flags.rule ?? []), ...(await flowRuleIds(env, flags))] }),
  );
};

export const registerLintCommand = (program: Command, env: ICommandEnv): void => {
  addLintOptions(program.argument('[targets...]', 'HTML files, folders, globs or URLs')).action(
    async (targets: string[], flags: ILintFlags) => executeLint(targets, flags, env),
  );

  for (const pluginName of PLUGIN_COMMANDS) {
    registerPluginCommand(program, env, pluginName);
  }

  registerFlowsCommand(program, env);
};
