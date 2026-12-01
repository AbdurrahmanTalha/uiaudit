import { RuleTester } from '@uiaudit/testing';
import contentPlugin, { termVariants } from '@uiaudit/plugin-content';
import { BULLETIN_SITE, CONSISTENT_BULLETIN_SITE } from './fixtures/index.js';

new RuleTester({ plugins: [contentPlugin] }).run(termVariants, {
  valid: [{ name: 'one name used consistently', pages: CONSISTENT_BULLETIN_SITE }],
  invalid: [
    {
      name: 'nav, title, inline definition and bare abbreviation become one finding',
      pages: BULLETIN_SITE,
      issues: [{ messageIncludes: '"Operation Bulletin" is called 3 different things across 3 pages', severity: 'error' }],
    },
  ],
});
