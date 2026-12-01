import type { TRuleScope } from '@uiaudit/core';
import { PLUGIN_PACKAGE_PREFIX } from '../constants/index.js';
import { pluginNameSchema, ruleIdSchema } from '../validators/index.js';
import type { IPluginNames, IRuleNames } from '../types/index.js';
import { parseWith, toCamelCase, toPascalCase } from '../utils/index.js';

const ruleConstFor = (name: string): string => {
  const camel = toCamelCase(name);
  return camel.endsWith('Rule') ? camel : `${camel}Rule`;
};

export const ruleNames = (id: string, scope: TRuleScope): IRuleNames => {
  const [prefix = '', name = ''] = parseWith(ruleIdSchema, id, 'rule id').split('/');
  return {
    id,
    prefix,
    name,
    fileName: name,
    ruleConst: ruleConstFor(name),
    schemaConst: `${toCamelCase(name)}OptionsSchema`,
    optionsType: `T${toPascalCase(name)}Options`,
    scope,
  };
};

export const pluginNames = (name: string): IPluginNames => {
  const valid = parseWith(pluginNameSchema, name, 'plugin name');
  return {
    name: valid,
    packageName: `${PLUGIN_PACKAGE_PREFIX}${valid}`,
    pluginConst: `${toCamelCase(valid)}Plugin`,
    prefixConst: 'PLUGIN_PREFIX',
    nameConst: 'PLUGIN_NAME',
  };
};
