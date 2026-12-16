import contentPlugin, { glossary, undefinedAbbreviation } from '@uiaudit/plugin-content';
import { RuleTester } from '@uiaudit/testing';
import { BOOKING_GLOSSARY_CONTEXT } from './fixtures/index';

const tester = new RuleTester({ plugins: [contentPlugin] });

tester.run(glossary, {
  valid: [
    { name: 'house term used', html: '<button>Book now</button>', context: BOOKING_GLOSSARY_CONTEXT },
    { name: 'no context means the rule is skipped', html: '<button>Reserve now</button>' },
  ],
  invalid: [
    {
      name: 'avoided term in a button',
      html: '<button>Reserve now</button>',
      context: BOOKING_GLOSSARY_CONTEXT,
      issues: [{ messageIncludes: '"Reserve" is used instead of the house term "Book"' }],
    },
    {
      name: 'locked text is still flagged',
      html: '<p data-legal>You can reserve a place.</p>',
      context: { ...BOOKING_GLOSSARY_CONTEXT, locked: [{ selector: '[data-legal]' }] },
      issues: [{ messageIncludes: '"reserve"' }],
    },
  ],
});

tester.run(undefinedAbbreviation, {
  valid: [
    { name: 'defined before use', html: '<p>The Operation Bulletin (OB) is out.</p><p>Read the OB today.</p>' },
    { name: 'common abbreviations', html: '<p>Read the FAQ or download the PDF.</p>' },
    { name: 'allowed by option', html: '<p>Read the OB today.</p>', options: { allow: ['OB'] } },
    {
      name: 'allowed by glossary policy',
      html: '<p>Read the OB today.</p>',
      context: { glossary: [{ term: 'Operation bulletin', abbreviation: 'OB', abbreviationPolicy: 'allowed' }] },
    },
  ],
  invalid: [
    {
      name: 'used without definition',
      html: '<p>Read the OB today.</p>',
      issues: [{ messageIncludes: '"OB" is used on index before it is defined' }],
    },
    {
      name: 'defined only after use',
      html: '<p>Read the OB today.</p><p>The Operation Bulletin (OB) is out.</p>',
      issues: [{ messageIncludes: 'before it is defined', nodeCount: 0 }],
    },
    {
      name: 'never policy',
      html: '<p>The Operation Bulletin (OB) is out.</p>',
      context: { glossary: [{ term: 'Operation bulletin', abbreviation: 'OB', abbreviationPolicy: 'never' }] },
      issues: [{ messageIncludes: '"OB" should not be used; write "Operation bulletin" instead' }],
    },
  ],
});

tester.run(undefinedAbbreviation, {
  valid: [
    {
      name: 'date format tokens in a placeholder',
      html: '<label for="d">Date</label><input id="d" placeholder="DD/MM/YYYY">',
    },
    { name: 'date format tokens in text', html: '<p>Use the DD/MM/YYYY format.</p>' },
  ],
  invalid: [
    {
      name: 'abbreviation at the end of a sentence',
      html: '<p>Read the OB.</p>',
      issues: [{ messageIncludes: '"OB"' }],
    },
  ],
});
