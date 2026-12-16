import type { TNavPositionShiftOptions } from '@uiaudit/plugin-interaction';
import { navPositionShift } from '@uiaudit/plugin-interaction';
import { RuleTester } from '@uiaudit/testing';
import { NAV_CSS, PAGE_BODY, REORDERED_HEADER, SHIFTED_HEADER, STANDARD_HEADER } from './fixtures/index';

const tester = new RuleTester({ css: NAV_CSS });

tester.run(navPositionShift, {
  valid: [
    {
      name: 'same header on every page',
      pages: {
        home: STANDARD_HEADER + PAGE_BODY,
        pricing: STANDARD_HEADER + PAGE_BODY + PAGE_BODY,
        docs: STANDARD_HEADER,
      },
    },
    { name: 'single page has nothing to compare', html: SHIFTED_HEADER },
  ],
  invalid: [
    {
      name: 'header pushed down on one page',
      pages: {
        home: STANDARD_HEADER + PAGE_BODY,
        pricing: STANDARD_HEADER + PAGE_BODY,
        docs: SHIFTED_HEADER + PAGE_BODY,
      },
      issues: [
        { pageId: 'docs', messageIncludes: "Header on 'docs' differs from 'home': moved 40px down" },
        { pageId: 'docs', messageIncludes: "Navigation on 'docs' differs from 'home': moved 40px down" },
      ],
    },
    {
      name: 'links reordered',
      pages: { home: STANDARD_HEADER, pricing: STANDARD_HEADER, docs: REORDERED_HEADER },
      options: { landmarks: ['navigation'] } as TNavPositionShiftOptions,
      issues: [{ pageId: 'docs', messageIncludes: 'links in a different order', nodeCount: 1 }],
    },
    {
      name: 'header missing on one page',
      pages: { home: STANDARD_HEADER, pricing: STANDARD_HEADER, docs: PAGE_BODY },
      options: { landmarks: ['banner'] } as TNavPositionShiftOptions,
      issues: [{ pageId: 'docs', messageIncludes: "Header is missing on 'docs'" }],
    },
  ],
});
