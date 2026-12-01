import { lint } from '@uiaudit/core';
import type { IPageSnapshot, IPluginDefinition } from '@uiaudit/core';
import { INIT_MAX_GLOSSARY_ENTRIES, TERM_VARIANTS_RULE_ID } from '../constants/index.js';
import { extractClusters, glossaryEntryFor } from '../glossary/index.js';
import type { TGlossaryDraft } from '../types/index.js';

const providesTermVariants = (plugins: readonly IPluginDefinition[]): boolean =>
  plugins.some((plugin) => (plugin.rules ?? []).some((rule) => rule.meta.id === TERM_VARIANTS_RULE_ID));

export const draftGlossary = async (
  snapshots: IPageSnapshot[],
  plugins: IPluginDefinition[],
  cwd: string,
): Promise<TGlossaryDraft[]> => {
  if (!providesTermVariants(plugins)) return [];
  const run = await lint({
    cwd,
    config: { plugins, rules: { [TERM_VARIANTS_RULE_ID]: 'warn' } },
    snapshots: { pages: snapshots },
    context: null,
    ai: false,
    baselinePath: false,
    onlyRules: [TERM_VARIANTS_RULE_ID],
  });
  return extractClusters(run.result.issues).slice(0, INIT_MAX_GLOSSARY_ENTRIES).map(glossaryEntryFor);
};
