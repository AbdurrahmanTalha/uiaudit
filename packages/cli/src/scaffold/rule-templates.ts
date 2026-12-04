import { RULE_SCOPE_TEMPLATES, SCAFFOLD_DOCS_DIR, SCAFFOLD_SOURCE_DIR, SCAFFOLD_TEST_DIR } from '../constants/index.js';
import type { IRuleNames, IScaffoldFile } from '../types/index.js';
import { indentLines } from '../utils/index.js';

const block = (lines: readonly string[], indent: string): string => indentLines(lines.join('\n'), indent);

const ruleSource = (names: IRuleNames): string => {
  const template = RULE_SCOPE_TEMPLATES[names.scope];
  return `import { defineRule } from '@uiaudit/core';
import type { ${names.optionsType} } from '../types/index.js';
import { ${names.schemaConst} } from '../validators/index.js';

export const ${names.ruleConst} = defineRule<${names.optionsType}>({
  meta: {
    id: '${names.id}',
    category: '${template.category}',
    description: '${template.description}',
    defaultSeverity: 'warning',
    scope: '${names.scope}',
    options: ${names.schemaConst},
    docs: {
      why: ${JSON.stringify(template.why)},
      good: ${JSON.stringify(template.good)},
      bad: ${JSON.stringify(template.bad)},
    },
  },
  create(ctx) {
    return {
${block(template.visitor, '      ')}
    };
  },
});
`;
};

const validatorSource = (names: IRuleNames): string => `import { z } from 'zod';

export const ${names.schemaConst} = ${RULE_SCOPE_TEMPLATES[names.scope].optionsSchema};
`;

const typesSource = (names: IRuleNames): string => `import type { z } from 'zod';
import type { ${names.schemaConst} } from '../validators/${names.fileName}.validators.js';

export type ${names.optionsType} = z.infer<typeof ${names.schemaConst}>;
`;

const caseList = (lines: readonly string[]): string => (lines.length === 0 ? '[]' : `[\n${block(lines, '    ')},\n  ]`);

const testSource = (names: IRuleNames): string => {
  const template = RULE_SCOPE_TEMPLATES[names.scope];
  return `import { RuleTester } from '@uiaudit/testing';
import { ${names.ruleConst} } from '../src/rules/index.js';

new RuleTester({ viewports: ['desktop'] }).run(${names.ruleConst}, {
  valid: ${caseList(template.valid)},
  invalid: ${caseList(template.invalid)},
});
`;
};

const docsSource = (names: IRuleNames): string => {
  const template = RULE_SCOPE_TEMPLATES[names.scope];
  return `# ${names.id}

${template.description}.

## Why

${template.why}

## Examples

Good: \`${template.good}\`

Bad: \`${template.bad}\`

## Options

\`${template.optionsSchema}\`
`;
};

export const ruleScaffoldFiles = (names: IRuleNames): IScaffoldFile[] => [
  { path: `${SCAFFOLD_SOURCE_DIR}/rules/${names.fileName}.ts`, content: ruleSource(names) },
  { path: `${SCAFFOLD_SOURCE_DIR}/validators/${names.fileName}.validators.ts`, content: validatorSource(names) },
  { path: `${SCAFFOLD_SOURCE_DIR}/types/${names.fileName}.types.ts`, content: typesSource(names) },
  { path: `${SCAFFOLD_TEST_DIR}/${names.fileName}.test.ts`, content: testSource(names) },
  { path: `${SCAFFOLD_DOCS_DIR}/${names.fileName}.md`, content: docsSource(names) },
];

export const ruleBarrelExports = (names: IRuleNames): IScaffoldFile[] => [
  { path: `${SCAFFOLD_SOURCE_DIR}/rules/index.ts`, content: `export * from './${names.fileName}.js';\n` },
  { path: `${SCAFFOLD_SOURCE_DIR}/validators/index.ts`, content: `export * from './${names.fileName}.validators.js';\n` },
  { path: `${SCAFFOLD_SOURCE_DIR}/types/index.ts`, content: `export * from './${names.fileName}.types.js';\n` },
];
