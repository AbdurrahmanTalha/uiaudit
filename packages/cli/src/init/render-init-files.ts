import type { IPluginDefinition, TProductContextInput } from '@uiaudit/core';
import { stringify } from 'yaml';
import { DEFAULT_CONTEXT_FILE, INIT_PLUGIN_IMPORTS, RECOMMENDED_PRESET } from '../constants/index';
import type { IInitDraft } from '../types/index';

const importablePlugins = (plugins: readonly IPluginDefinition[]) =>
  plugins.flatMap((plugin) => {
    const entry = INIT_PLUGIN_IMPORTS[plugin.name];

    return entry
      ? [{ ...entry, name: plugin.name, hasRecommended: Boolean(plugin.presets?.[RECOMMENDED_PRESET]) }]
      : [];
  });

const sourcesLine = (draft: IInitDraft): string =>
  draft.sourceTargets.length > 0
    ? `  sources: [{ use: 'files', include: ${JSON.stringify(draft.sourceTargets)} }],\n`
    : '';

export const renderConfigSource = (draft: IInitDraft, plugins: readonly IPluginDefinition[]): string => {
  const imports = importablePlugins(plugins);

  const presets = imports
    .filter((entry) => entry.hasRecommended)
    .map((entry) => `'${entry.name}/${RECOMMENDED_PRESET}'`);

  return `import { defineConfig } from '@uiaudit/core';
${imports.map((entry) => `import ${entry.variable} from '${entry.module}';`).join('\n')}

export default defineConfig({
  context: './${DEFAULT_CONTEXT_FILE}',
${draft.baseUrl ? `  baseUrl: '${draft.baseUrl}',\n` : ''}${sourcesLine(draft)}  viewports: ['mobile', 'desktop'],
  plugins: [${imports.map((entry) => entry.variable).join(', ')}],
  extends: [${presets.join(', ')}],
  rules: {},
});
`;
};

export const renderContextYaml = (context: TProductContextInput): string => stringify(context, { lineWidth: 0 });
