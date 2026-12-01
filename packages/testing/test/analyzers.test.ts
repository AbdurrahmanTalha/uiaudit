import { RuleTester } from '@uiaudit/testing';
import { linkCountsPlugin, tooManyLinks } from './fixtures/index.js';

const links = (count: number): string => Array.from({ length: count }, (_, index) => `<a href="#${index}">Link ${index}</a>`).join(' ');

new RuleTester({ plugins: [linkCountsPlugin] }).run(tooManyLinks, {
  valid: [{ name: 'two links', html: links(2) }],
  invalid: [
    {
      name: 'analyzer results reach the rule',
      pages: { home: links(3), about: links(1) },
      issues: [{ pageId: 'home', messageIncludes: "3 links on 'home'", severity: 'info' }],
    },
  ],
});
