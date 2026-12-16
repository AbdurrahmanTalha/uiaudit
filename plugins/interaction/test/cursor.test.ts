import type { TCursorOptions } from '@uiaudit/plugin-interaction';
import { cursorAffordance } from '@uiaudit/plugin-interaction';
import { RuleTester } from '@uiaudit/testing';
import {
  DEFAULT_CURSOR_BUTTON_HTML,
  DISABLED_POINTER_HTML,
  FAKE_POINTER_HTML,
  POINTER_BUTTON_HTML,
  POINTER_WRAPPER_HTML,
} from './fixtures/index';

new RuleTester().run(cursorAffordance, {
  valid: [
    { name: 'pointer on buttons and links', html: POINTER_BUTTON_HTML },
    { name: 'pointer wrappers around links and labels', html: POINTER_WRAPPER_HTML },
    {
      name: 'non-interactive check can be turned off',
      html: FAKE_POINTER_HTML,
      options: { checkNonInteractive: false } as TCursorOptions,
    },
  ],
  invalid: [
    {
      name: 'button with default cursor',
      html: DEFAULT_CURSOR_BUTTON_HTML,
      issues: [{ messageIncludes: "shows a 'default' cursor", nodeCount: 1 }],
    },
    {
      name: 'pointer on static text',
      html: FAKE_POINTER_HTML,
      issues: [{ messageIncludes: 'is not interactive', nodeCount: 1 }],
    },
    {
      name: 'disabled button with pointer',
      html: DISABLED_POINTER_HTML,
      issues: [{ messageIncludes: 'Disabled button "Save"' }],
    },
  ],
});
