import type { TPrimaryActionOptions } from '@uiaudit/plugin-interaction';
import { primaryAction } from '@uiaudit/plugin-interaction';
import { RuleTester } from '@uiaudit/testing';
import {
  BUTTON_CSS,
  NO_PRIMARY_HTML,
  ONE_PRIMARY_HTML,
  REPEATED_PRIMARY_HTML,
  TWO_PRIMARY_HTML,
} from './fixtures/index';

const PUBLISH_PAGES = [{ id: 'index', url: 'index.html', primaryAction: 'Publish' }];
const SAVE_PAGES = [{ id: 'index', url: 'index.html', primaryAction: 'Save' }];

new RuleTester({ css: BUTTON_CSS }).run(primaryAction, {
  valid: [
    { name: 'one filled button and one outline button', html: ONE_PRIMARY_HTML },
    { name: 'label matches the context', html: ONE_PRIMARY_HTML, pageDefs: PUBLISH_PAGES },
    { name: 'the same action repeated counts once', html: REPEATED_PRIMARY_HTML },
    { name: 'single plain button is fine', html: '<button class="secondary">Close</button>' },
    { name: 'max allows more actions', html: TWO_PRIMARY_HTML, options: { max: 2 } as TPrimaryActionOptions },
  ],
  invalid: [
    {
      name: 'two filled buttons compete',
      html: TWO_PRIMARY_HTML,
      issues: [{ messageIncludes: '2 buttons compete', nodeCount: 2 }],
    },
    {
      name: 'no dominant button',
      html: NO_PRIMARY_HTML,
      issues: [{ messageIncludes: 'No clear main action among 2 buttons', nodeCount: 2 }],
    },
    {
      name: 'dominant label differs from context',
      html: ONE_PRIMARY_HTML,
      pageDefs: SAVE_PAGES,
      issues: [{ messageIncludes: 'but your config expects "Save"', nodeCount: 1 }],
    },
    {
      name: 'expected action is not dominant',
      html: '<button class="secondary">Publish</button>',
      pageDefs: PUBLISH_PAGES,
      issues: [{ messageIncludes: 'expected a primary "Publish" action' }],
    },
  ],
});
