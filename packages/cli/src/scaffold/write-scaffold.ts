import { existsSync } from 'node:fs';
import { appendFile, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { TRuleScope } from '@uiaudit/core';
import { EXAMPLE_RULE_NAME } from '../constants/index';
import type { IScaffoldFile, IScaffoldResult } from '../types/index';
import { CliUsageError, writeTextFile } from '../utils/index';
import { pluginNames, ruleNames } from './names';
import { pluginScaffoldFiles } from './plugin-templates';
import { ruleBarrelExports, ruleScaffoldFiles } from './rule-templates';

const emptyResult = (): IScaffoldResult => ({ written: [], updated: [], skipped: [] });

const writeNewFiles = async (root: string, files: IScaffoldFile[], result: IScaffoldResult): Promise<void> => {
  for (const file of files) {
    const path = join(root, file.path);

    if (existsSync(path)) {
      result.skipped.push(path);
      continue;
    }

    await writeTextFile(path, file.content);
    result.written.push(path);
  }
};

const appendBarrelLines = async (root: string, files: IScaffoldFile[], result: IScaffoldResult): Promise<void> => {
  for (const file of files) {
    const path = join(root, file.path);

    if (!existsSync(path)) {
      await writeTextFile(path, file.content);
      result.written.push(path);
      continue;
    }

    const current = await readFile(path, 'utf8');

    if (current.includes(file.content.trim())) {
      continue;
    }

    await appendFile(path, `${current.endsWith('\n') || current.length === 0 ? '' : '\n'}${file.content}`);
    result.updated.push(path);
  }
};

export const scaffoldRule = async (root: string, id: string, scope: TRuleScope): Promise<IScaffoldResult> => {
  const names = ruleNames(id, scope);
  const result = emptyResult();

  await writeNewFiles(root, ruleScaffoldFiles(names), result);
  await appendBarrelLines(root, ruleBarrelExports(names), result);

  return result;
};

export const scaffoldPlugin = async (root: string, name: string): Promise<IScaffoldResult> => {
  const names = pluginNames(name);
  const directory = resolve(root);

  if (existsSync(join(directory, 'package.json'))) {
    throw new CliUsageError(`${directory} already contains a package.json.`);
  }

  const rule = ruleNames(`${names.name}/${EXAMPLE_RULE_NAME}`, 'node');
  const result = emptyResult();

  await writeNewFiles(directory, pluginScaffoldFiles(names, rule), result);

  const ruleResult = await scaffoldRule(directory, rule.id, rule.scope);

  return {
    written: [...result.written, ...ruleResult.written],
    updated: ruleResult.updated,
    skipped: [...result.skipped, ...ruleResult.skipped],
  };
};
