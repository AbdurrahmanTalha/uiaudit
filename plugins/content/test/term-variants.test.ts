import contentPlugin, { termVariants } from '@uiaudit/plugin-content';
import { RuleTester } from '@uiaudit/testing';
import {
  BULLETIN_SITE,
  CONSISTENT_BULLETIN_SITE,
  GLOSSARY_BULLETIN_SITE,
  SHORT_FORM_AFTER_FULL_SITE,
  SHORT_FORM_SITE,
  SPELLING_SITE,
} from './fixtures/index';

new RuleTester({ plugins: [contentPlugin] }).run(termVariants, {
  valid: [
    { name: 'one name used consistently', pages: CONSISTENT_BULLETIN_SITE },
    { name: 'short form after the full term on the same page', pages: SHORT_FORM_AFTER_FULL_SITE },
    { name: 'weak-only spelling cluster is not reported', pages: SPELLING_SITE },
    { name: 'words that match built-in object properties', html: '<p>Call the constructor.</p>' },
    {
      name: 'distinct pairs are never merged',
      pages: BULLETIN_SITE,
      context: {
        distinct: [['Bulletin', 'Operation bulletin']],
        glossary: [{ term: 'Operation bulletin', abbreviation: 'OB', abbreviationPolicy: 'allowed' }],
      },
    },
  ],
  invalid: [
    {
      name: 'nav, title, inline definition and bare abbreviation become one finding',
      pages: BULLETIN_SITE,
      issues: [
        {
          messageIncludes: '"Operation Bulletin" is called 3 different things across 3 pages',
          severity: 'error',
          nodeCount: 4,
        },
      ],
    },
    {
      name: 'glossary short form used before the full term in body text',
      pages: { ...SHORT_FORM_SITE },
      context: { glossary: [{ term: 'Safety notice', short: 'Notice' }] },
      issues: [
        {
          messageIncludes: '"Safety notice" is called 2 different things across 2 pages',
          severity: 'warning',
          pageId: 'updates',
        },
      ],
    },
    {
      name: 'glossary short form used before the full term',
      pages: GLOSSARY_BULLETIN_SITE,
      context: { glossary: [{ term: 'Operation bulletin', short: 'Ops bulletin' }] },
      issues: [{ messageIncludes: '"Operation bulletin" is called 2 different things', severity: 'warning' }],
    },
  ],
});
