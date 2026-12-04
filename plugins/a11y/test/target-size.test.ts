import { RuleTester } from '@uiaudit/testing';
import a11yPlugin, { targetSize } from '@uiaudit/plugin-a11y';
import type { TTargetSizeOptions } from '@uiaudit/plugin-a11y';
import {
  CROWDED_TARGETS_PAGE,
  INLINE_LINK_PAGE,
  LABELLED_CHECKBOX_PAGE,
  LARGE_TARGETS_PAGE,
  SPACED_TARGETS_PAGE,
  TARGET_CSS,
} from './fixtures/index.js';

new RuleTester({ plugins: [a11yPlugin], css: TARGET_CSS }).run(targetSize, {
  valid: [
    { name: 'targets of 32px', html: LARGE_TARGETS_PAGE },
    { name: 'small targets spaced apart', html: SPACED_TARGETS_PAGE },
    { name: 'inline links in text are exempt', html: INLINE_LINK_PAGE },
    { name: 'checkboxes inside labels', html: LABELLED_CHECKBOX_PAGE },
    { name: 'smaller minimum', html: CROWDED_TARGETS_PAGE, options: { minSize: 16 } as TTargetSizeOptions },
  ],
  invalid: [
    {
      name: 'two crowded 16px buttons',
      html: CROWDED_TARGETS_PAGE,
      issues: [
        { messageIncludes: 'button "A" is 16×16px', nodeCount: 1 },
        { messageIncludes: 'button "B" is 16×16px', nodeCount: 1 },
      ],
    },
  ],
});
