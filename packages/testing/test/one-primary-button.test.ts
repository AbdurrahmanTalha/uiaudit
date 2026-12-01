import { RuleTester } from '@uiaudit/testing';
import { BUTTON_CSS, onePrimaryButton } from './fixtures/index.js';

new RuleTester({ viewports: ['desktop'], css: BUTTON_CSS }).run(onePrimaryButton, {
  valid: [
    { html: '<button class="primary">Publish</button><button class="secondary">Save</button>' },
    {
      name: 'options raise the limit',
      html: '<button class="primary">Save</button><button class="primary">Publish</button>',
      options: { max: 2 },
    },
    {
      name: 'options change the class name',
      html: '<button class="primary">Save</button><button class="primary">Publish</button>',
      options: { className: 'cta' },
    },
  ],
  invalid: [
    {
      html: '<button class="primary">Save</button><button class="primary">Publish</button>',
      issues: [{ messageIncludes: '2 primary buttons', nodeCount: 2, severity: 'warning', pageId: 'index' }],
    },
    {
      name: 'options are passed to the rule',
      html: '<button class="cta">Save</button><button class="cta">Publish</button><button class="cta">Share</button>',
      options: { className: 'cta', max: 2 },
      issues: [{ messageIncludes: 'keep at most 2', nodeCount: 3 }],
    },
    {
      name: 'every viewport is linted',
      viewports: ['mobile', 'desktop'],
      html: '<button class="primary">Save</button><button class="primary">Publish</button>',
      issues: [{ ruleId: 'acme/one-primary-button' }, { ruleId: 'acme/one-primary-button' }],
    },
  ],
});
