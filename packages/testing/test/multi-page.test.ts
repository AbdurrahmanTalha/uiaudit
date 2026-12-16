import { RuleTester } from '@uiaudit/testing';
import { flowDeadEnd, missingH1 } from './fixtures/index';

const HOME_PAGE = '<h1>Home</h1><a href="confirm.html">Continue</a>';
const CONFIRM_PAGE = '<h1>Confirm</h1><p>Done</p>';

new RuleTester().run(missingH1, {
  valid: [{ name: 'every page has an h1', pages: { home: HOME_PAGE, confirm: CONFIRM_PAGE } }],
  invalid: [
    {
      name: 'reports only the page without an h1',
      pages: { home: HOME_PAGE, confirm: '<p>Done</p>', help: '<p>Help</p>' },
      issues: [
        { pageId: 'confirm', messageIncludes: "'confirm'" },
        { pageId: 'help', messageIncludes: "'help'" },
      ],
    },
  ],
});

new RuleTester().run(flowDeadEnd, {
  valid: [
    {
      name: 'flow reaches the confirm page',
      pages: { home: HOME_PAGE, confirm: CONFIRM_PAGE },
      flows: [{ name: 'checkout', steps: [{ page: 'home', do: ['click text=Continue'] }, { page: 'confirm' }] }],
    },
    {
      name: 'flows from the context run too',
      pages: { home: HOME_PAGE, confirm: CONFIRM_PAGE },
      context: {
        flows: [{ name: 'checkout', steps: [{ page: 'home', do: ['click text=Continue'] }, { page: 'confirm' }] }],
      },
    },
  ],
  invalid: [
    {
      name: 'flow with a missing button stops',
      pages: { home: '<h1>Home</h1><p>No way forward</p>', confirm: CONFIRM_PAGE },
      flows: [{ name: 'checkout', steps: [{ page: 'home', do: ['click text=Continue'] }, { page: 'confirm' }] }],
      issues: [{ flow: 'checkout', messageIncludes: "stops at 'home'", severity: 'error' }],
    },
    {
      name: 'single step flow',
      pages: { home: HOME_PAGE },
      flows: [{ name: 'browse', steps: [{ page: 'home' }] }],
      issues: [{ messageIncludes: 'only reached home' }],
    },
  ],
});
