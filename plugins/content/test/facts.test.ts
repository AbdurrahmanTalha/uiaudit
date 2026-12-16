import contentPlugin, { format, missingInfo } from '@uiaudit/plugin-content';
import { RuleTester } from '@uiaudit/testing';
import { CONFIRM_PAGE_CONTEXT } from './fixtures/index';

const tester = new RuleTester({ plugins: [contentPlugin] });

tester.run(format, {
  valid: [
    { name: 'one date format', pages: { a: '<p>Open on 6 June 2025.</p>', b: '<p>Closed on 7 June 2025.</p>' } },
    { name: 'one time format', html: '<p>Open 9:00 to 17:00.</p>' },
  ],
  invalid: [
    {
      name: 'mixed date formats',
      pages: { a: '<p>Open on 6 June 2025.</p><p>Closed on 7 June 2025.</p>', b: '<p>Reopens 06/08/2025.</p>' },
      issues: [
        {
          messageIncludes:
            'Dates use 2 formats: "6 June 2025" (day-month, 2 uses), "06/08/2025" (numeric-slash, 1 use)',
          pageId: 'b',
        },
      ],
    },
    {
      name: 'mixed time formats',
      html: '<p>Open 9:00 to 17:00.</p><p>Closes early at 5pm on Fridays.</p>',
      issues: [{ messageIncludes: 'Times use 2 formats' }],
    },
    {
      name: 'preferred price format',
      html: '<p>Each visit costs 40 GBP.</p>',
      options: { preferred: { price: 'symbol-prefix' } },
      issues: [{ messageIncludes: 'Prices use 1 format' }],
    },
    {
      name: 'mixed thousands separators',
      html: '<p>Over 12,000 patients and 3500 staff.</p><p>We sent 1,250 letters.</p>',
      issues: [{ messageIncludes: 'Numbers use 2 formats' }],
    },
  ],
});

tester.run(missingInfo, {
  valid: [
    {
      name: 'all required info shown',
      pages: {
        confirm:
          '<h1>Confirm</h1><p>Date: 6 June 2025</p><p>Total: £40</p><p>Clinic address: 1 High Street, London</p>',
      },
      context: CONFIRM_PAGE_CONTEXT,
    },
    { name: 'pages without mustShow are ignored', pages: { home: '<h1>Home</h1>' }, context: CONFIRM_PAGE_CONTEXT },
  ],
  invalid: [
    {
      name: 'price missing',
      pages: { confirm: '<h1>Confirm</h1><p>Date: 6 June 2025</p><p>Clinic address: 1 High Street, London</p>' },
      context: CONFIRM_PAGE_CONTEXT,
      issues: [{ messageIncludes: '"price" is not shown on confirm', pageId: 'confirm' }],
    },
    {
      name: 'address missing',
      pages: { confirm: '<h1>Confirm</h1><p>Monday 6 June, £40</p>' },
      context: CONFIRM_PAGE_CONTEXT,
      issues: [{ messageIncludes: '"clinic address" is not shown on confirm' }],
    },
  ],
});
