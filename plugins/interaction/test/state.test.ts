import { inconsistentHover, missingFocus } from '@uiaudit/plugin-interaction';
import { RuleTester } from '@uiaudit/testing';
import {
  CONSISTENT_HOVER_HTML,
  FOCUS_RING_CSS,
  HOVER_BUTTON_CSS,
  INCONSISTENT_HOVER_HTML,
  NO_FOCUS_CSS,
} from './fixtures/index';

new RuleTester().run(missingFocus, {
  valid: [
    {
      name: 'outline and box-shadow focus styles',
      html: '<button>Save</button><a href="#x">Read</a>',
      css: FOCUS_RING_CSS,
    },
    { name: 'disabled buttons are ignored', html: '<button disabled>Save</button>', css: NO_FOCUS_CSS },
  ],
  invalid: [
    {
      name: 'focus outline removed',
      html: '<button>Save</button>',
      css: NO_FOCUS_CSS,
      issues: [
        { messageIncludes: 'button "Save" shows no visible change when focused', nodeCount: 1, severity: 'error' },
      ],
    },
  ],
});

new RuleTester().run(inconsistentHover, {
  valid: [{ name: 'identical buttons share a hover', html: CONSISTENT_HOVER_HTML, css: HOVER_BUTTON_CSS }],
  invalid: [
    {
      name: 'one look-alike button has no hover',
      html: INCONSISTENT_HOVER_HTML,
      css: HOVER_BUTTON_CSS,
      issues: [{ messageIncludes: '1 button(s) "Share" no hover change', nodeCount: 1 }],
    },
    {
      name: 'outliers across pages',
      pages: { one: CONSISTENT_HOVER_HTML, two: '<button class="cta flat">Share</button>' },
      css: HOVER_BUTTON_CSS,
      issues: [{ messageIncludes: 'unlike 3 matching button(s)', nodeCount: 1, pageId: 'two' }],
    },
    {
      name: 'behaviour used on more pages wins over a crowded page',
      pages: {
        one: '<button class="cta flat">Call</button><button class="cta flat">Email</button><button class="cta flat">Visit</button>',
        two: '<button class="cta">Book</button>',
        three: '<button class="cta">Send</button>',
      },
      css: HOVER_BUTTON_CSS,
      issues: [
        { messageIncludes: '3 button(s) "Call", "Email", "Visit" no hover change', nodeCount: 3, pageId: 'one' },
      ],
    },
  ],
});
