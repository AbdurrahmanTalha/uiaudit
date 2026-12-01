import { relative, resolve } from 'node:path';
import type { Command } from 'commander';
import type { TRuleScope } from '@uiaudit/core';
import { DEFAULT_RULE_SCOPE, PLUGIN_PACKAGE_PREFIX } from '../constants/index.js';
import { pluginNames, scaffoldPlugin, scaffoldRule } from '../scaffold/index.js';
import type { ICommandEnv, IScaffoldResult } from '../types/index.js';
import { ruleScopeSchema } from '../validators/index.js';
import { parseWith } from '../utils/index.js';

const describeScaffold = (result: IScaffoldResult, cwd: string): string => {
  const lines = [
    ...result.written.map((path) => `created  ${relative(cwd, path)}`),
    ...result.updated.map((path) => `updated  ${relative(cwd, path)}`),
    ...result.skipped.map((path) => `exists   ${relative(cwd, path)} (left unchanged)`),
  ];
  return `${lines.join('\n')}\n`;
};

const registerNewPlugin = (parent: Command, env: ICommandEnv): void => {
  parent
    .command('plugin <name>')
    .description('scaffold a plugin package with a preset, an example rule and tests')
    .option('--dir <path>', `target directory (default: ${PLUGIN_PACKAGE_PREFIX}<name>)`)
    .action(async (name: string, flags: { dir?: string }) => {
      const directory = resolve(env.io.cwd, flags.dir ?? pluginNames(name).packageName);
      env.io.stdout(describeScaffold(await scaffoldPlugin(directory, name), env.io.cwd));
    });
};

const registerNewRule = (parent: Command, env: ICommandEnv): void => {
  parent
    .command('rule <id>')
    .description('scaffold a rule file, options schema, types, docs stub and RuleTester test')
    .option('--scope <scope>', 'node|text|page|flow|site', DEFAULT_RULE_SCOPE)
    .option('--dir <path>', 'plugin package root (default: current directory)')
    .action(async (id: string, flags: { scope: string; dir?: string }) => {
      const scope = parseWith(ruleScopeSchema, flags.scope, '--scope') as TRuleScope;
      const result = await scaffoldRule(resolve(env.io.cwd, flags.dir ?? '.'), id, scope);
      env.io.stdout(describeScaffold(result, env.io.cwd));
      env.io.stdout(`Add the rule to your plugin's \`rules\` array to enable it.\n`);
    });
};

export const registerNewCommand = (program: Command, env: ICommandEnv): void => {
  const parent = program.command('new').description('scaffold plugins and rules');
  registerNewPlugin(parent, env);
  registerNewRule(parent, env);
};
