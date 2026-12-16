import a11yPlugin, {
  axeCatchAll,
  buttonName,
  colorContrast,
  fieldLabel,
  imageAlt,
  linkName,
} from '@uiaudit/plugin-a11y';
import { RuleTester } from '@uiaudit/testing';
import {
  EMPTY_BUTTON_PAGE,
  EMPTY_LINK_PAGE,
  IMAGE_WITH_ALT_PAGE,
  IMAGE_WITHOUT_ALT_PAGE,
  INVALID_LIST_PAGE,
  LABELLED_INPUT_PAGE,
  LOW_CONTRAST_PAGE,
  NAMED_BUTTON_PAGE,
  NAMED_LINK_PAGE,
  NO_LANDMARK_PAGE,
  READABLE_PAGE,
  UNLABELLED_INPUT_PAGE,
} from './fixtures/index';

const tester = new RuleTester({ plugins: [a11yPlugin] });

tester.run(colorContrast, {
  valid: [{ name: 'dark text on white', html: READABLE_PAGE }],
  invalid: [
    {
      name: 'light grey text',
      html: LOW_CONTRAST_PAGE,
      issues: [{ messageIncludes: 'insufficient color contrast', nodeCount: 1, severity: 'error' }],
    },
  ],
});

tester.run(buttonName, {
  valid: [{ name: 'button with aria-label', html: NAMED_BUTTON_PAGE }],
  invalid: [
    {
      name: 'empty button',
      html: EMPTY_BUTTON_PAGE,
      issues: [{ messageIncludes: 'Buttons must have discernible text', nodeCount: 1 }],
    },
  ],
});

tester.run(linkName, {
  valid: [{ name: 'link with text', html: NAMED_LINK_PAGE }],
  invalid: [
    {
      name: 'empty link',
      html: EMPTY_LINK_PAGE,
      issues: [{ messageIncludes: 'Links must have discernible text', nodeCount: 1 }],
    },
  ],
});

tester.run(imageAlt, {
  valid: [{ name: 'image with alt', html: IMAGE_WITH_ALT_PAGE }],
  invalid: [
    {
      name: 'image without alt',
      html: IMAGE_WITHOUT_ALT_PAGE,
      issues: [{ messageIncludes: 'alternative text', nodeCount: 1, severity: 'error' }],
    },
  ],
});

tester.run(fieldLabel, {
  valid: [{ name: 'input with label', html: LABELLED_INPUT_PAGE }],
  invalid: [
    {
      name: 'input without a label',
      html: UNLABELLED_INPUT_PAGE,
      issues: [{ messageIncludes: 'Form elements must have labels', nodeCount: 1 }],
    },
  ],
});

tester.run(axeCatchAll, {
  valid: [
    { name: 'clean page', html: READABLE_PAGE },
    { name: 'dedicated rules are not repeated', html: LOW_CONTRAST_PAGE },
  ],
  invalid: [
    {
      name: 'invalid list markup',
      html: INVALID_LIST_PAGE,
      issues: [{ messageIncludes: '[list]', nodeCount: 1, severity: 'error' }],
    },
    {
      name: 'content outside landmarks',
      html: NO_LANDMARK_PAGE,
      issues: [
        { messageIncludes: '[region]', severity: 'warning', nodeCount: 1 },
        { messageIncludes: '[region]', severity: 'warning', nodeCount: 1 },
        { messageIncludes: '[landmark-one-main]', severity: 'warning', nodeCount: 0 },
      ],
    },
  ],
});
