import { RuleTester, mockLlm } from '@uiaudit/testing';
import contentPlugin, { termVariants } from '@uiaudit/plugin-content';
import { SAME_CONCEPT_RESPONSE, SPELLING_SITE, SPELLING_SITE_WITH_MODEL } from './fixtures/index.js';

new RuleTester({ plugins: [contentPlugin] }).run(termVariants, {
  valid: [{ name: 'weak-only spelling cluster is dropped without an llm', pages: SPELLING_SITE }],
  invalid: [
    {
      name: 'weak-only spelling cluster is reported once the llm confirms it',
      pages: SPELLING_SITE_WITH_MODEL,
      llm: mockLlm([SAME_CONCEPT_RESPONSE]),
      issues: [{ messageIncludes: '"email" is called 2 different things across 2 pages', severity: 'warning', pageId: 'account' }],
    },
  ],
});
