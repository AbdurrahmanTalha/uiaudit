import {
  SCAFFOLD_DEPENDENCY_VERSION,
  SCAFFOLD_SOURCE_DIR,
  SCAFFOLD_VITEST_VERSION,
  SCAFFOLD_ZOD_VERSION,
} from '../constants/index.js';
import type { IPluginNames, IRuleNames, IScaffoldFile } from '../types/index.js';

const packageJson = (names: IPluginNames): string =>
  `${JSON.stringify(
    {
      name: names.packageName,
      version: '0.1.0',
      type: 'module',
      license: 'MIT',
      main: './src/index.ts',
      types: './src/index.ts',
      scripts: { test: 'vitest run', typecheck: 'tsc --noEmit' },
      peerDependencies: { '@uiaudit/core': SCAFFOLD_DEPENDENCY_VERSION },
      dependencies: { zod: SCAFFOLD_ZOD_VERSION },
      devDependencies: {
        '@uiaudit/core': SCAFFOLD_DEPENDENCY_VERSION,
        '@uiaudit/testing': SCAFFOLD_DEPENDENCY_VERSION,
        typescript: '^5.7.2',
        vitest: SCAFFOLD_VITEST_VERSION,
      },
    },
    null,
    2,
  )}\n`;

const tsconfigJson = (): string =>
  `${JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        isolatedModules: true,
      },
      include: ['src', 'test'],
    },
    null,
    2,
  )}\n`;

const constantsSource = (names: IPluginNames): string => `export const ${names.nameConst} = '${names.name}';
export const ${names.prefixConst} = '${names.name}';
`;

const pluginSource = (names: IPluginNames, rule: IRuleNames): string => `import { API_VERSION, definePlugin } from '@uiaudit/core';
import { ${names.nameConst}, ${names.prefixConst} } from '../constants/index.js';
import { ${rule.ruleConst} } from '../rules/index.js';

export const ${names.pluginConst} = definePlugin({
  name: ${names.nameConst},
  apiVersion: API_VERSION,
  prefixes: [${names.prefixConst}],
  rules: [${rule.ruleConst}],
  presets: {
    recommended: { rules: { '${rule.id}': 'warn' } },
  },
});
`;

const indexSource = (names: IPluginNames): string => `import { ${names.pluginConst} } from './plugin/index.js';

export * from './types/index.js';
export * from './constants/index.js';
export * from './validators/index.js';
export * from './rules/index.js';
export * from './plugin/index.js';

export default ${names.pluginConst};
`;

export const pluginScaffoldFiles = (names: IPluginNames, rule: IRuleNames): IScaffoldFile[] => [
  { path: 'package.json', content: packageJson(names) },
  { path: 'tsconfig.json', content: tsconfigJson() },
  { path: `${SCAFFOLD_SOURCE_DIR}/index.ts`, content: indexSource(names) },
  { path: `${SCAFFOLD_SOURCE_DIR}/constants/plugin.constants.ts`, content: constantsSource(names) },
  { path: `${SCAFFOLD_SOURCE_DIR}/constants/index.ts`, content: "export * from './plugin.constants.js';\n" },
  { path: `${SCAFFOLD_SOURCE_DIR}/plugin/plugin.ts`, content: pluginSource(names, rule) },
  { path: `${SCAFFOLD_SOURCE_DIR}/plugin/index.ts`, content: "export * from './plugin.js';\n" },
];
