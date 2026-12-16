import contentPlugin, {
  casing,
  casingOptionsSchema,
  inclusive,
  inclusiveOptionsSchema,
  length,
  lengthOptionsSchema,
  readability,
  readabilityOptionsSchema,
} from '@uiaudit/plugin-content';
import { RuleTester } from '@uiaudit/testing';
import { COMPLEX_PARAGRAPH, fixturePage, SENTENCE_CASE_CONTEXT, SIMPLE_PARAGRAPH } from './fixtures/index';

const tester = new RuleTester({ plugins: [contentPlugin] });

tester.run(readability, {
  valid: [
    { name: 'plain text', html: `<p>${SIMPLE_PARAGRAPH}</p>`, context: { audience: { readingLevel: 7 } } },
    {
      name: 'hard text with a high target',
      html: `<p>${COMPLEX_PARAGRAPH}</p>`,
      options: readabilityOptionsSchema.parse({ target: 40 }),
    },
    {
      name: 'non-English locale is skipped',
      html: `<p>${COMPLEX_PARAGRAPH}</p>`,
      context: { audience: { locale: 'de-DE' } },
    },
  ],
  invalid: [
    {
      name: 'hard text above the audience level',
      html: `<p>${COMPLEX_PARAGRAPH}</p>`,
      context: { audience: { readingLevel: 7 } },
      issues: [{ messageIncludes: 'above the target of 7' }],
    },
    {
      name: 'page level grade',
      html: `<p>${COMPLEX_PARAGRAPH}</p><p>${COMPLEX_PARAGRAPH} Furthermore</p>`,
      options: readabilityOptionsSchema.parse({ minWords: 500 }),
      issues: [{ messageIncludes: 'The page reads at grade' }],
    },
  ],
});

tester.run(length, {
  valid: [
    { name: 'short button', html: '<button>Continue</button>' },
    {
      name: 'custom limit',
      html: '<button>Click here to continue to the next step</button>',
      options: { limits: { button: { words: 10 } } },
    },
  ],
  invalid: [
    {
      name: 'long button',
      html: '<button>Click here to continue to the next step</button>',
      issues: [{ messageIncludes: 'This button has 8 words (limit 4)' }],
    },
    {
      name: 'shorthand word limit per role',
      html: '<button>Confirm your booking</button>',
      options: lengthOptionsSchema.parse({ button: 2 }),
      issues: [{ messageIncludes: 'This button has 3 words (limit 2)' }],
    },
    {
      name: 'long error',
      html: '<p role="alert">That did not work. Please try again. If it still fails, call us.</p>',
      issues: [{ messageIncludes: 'This error has 3 sentences (limit 2)' }],
    },
  ],
});

tester.run(casing, {
  valid: [
    {
      name: 'sentence case button',
      html: fixturePage('Home', '<button>Book an appointment</button>'),
      context: SENTENCE_CASE_CONTEXT,
    },
    {
      name: 'product names and acronyms keep their case',
      html: fixturePage('Home', '<h1>Welcome to ClinicBook and the NHS</h1>'),
      context: { ...SENTENCE_CASE_CONTEXT, product: { name: 'ClinicBook' } },
    },
    { name: 'no voice rule', html: fixturePage('Home', '<button>Book An Appointment</button>'), context: {} },
  ],
  invalid: [
    {
      name: 'title case button under sentence case rule',
      html: fixturePage('Home', '<button>Book An Appointment</button>'),
      context: SENTENCE_CASE_CONTEXT,
      issues: [{ messageIncludes: 'Button "Book An Appointment" should use sentence case' }],
    },
    {
      name: 'option overrides heading case',
      html: fixturePage('Home Page', '<h1>Your appointments</h1>'),
      context: {},
      options: casingOptionsSchema.parse({ heading: 'title' }),
      issues: [{ messageIncludes: 'Heading "Your appointments" should use title case' }],
    },
  ],
});

tester.run(inclusive, {
  valid: [
    { name: 'neutral wording', html: '<p>Ask the chair to sign the form.</p>' },
    {
      name: 'ignored word',
      html: '<p>Ask the chairman to sign the form.</p>',
      options: inclusiveOptionsSchema.parse({ ignore: ['chairman'] }),
    },
  ],
  invalid: [
    {
      name: 'gendered job title',
      html: '<p>Ask the chairman to sign the form.</p>',
      issues: [{ messageIncludes: '"chairman" may be non-inclusive; consider "chair"' }],
    },
  ],
});
