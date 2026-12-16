import visualPlugin, { nearAlignment } from '@uiaudit/plugin-visual';
import { RuleTester } from '@uiaudit/testing';
import { BASE_CSS } from '../support/index';

const box = (style = '') => `<div class="box" style="width:200px;height:40px;${style}"></div>`;

new RuleTester({ viewports: ['desktop'], css: BASE_CSS, plugins: [visualPlugin] }).run(nearAlignment, {
  valid: [
    { html: `<section>${box()}${box()}${box()}</section>` },
    {
      name: 'deliberate indentation',
      html: `<section>${box()}${box('margin-left:16px;width:184px')}${box()}</section>`,
    },
    {
      name: 'a wider tolerance window ignores 2px',
      html: `<section>${box()}${box('margin-left:2px;width:198px')}</section>`,
      options: { min: 3, max: 4 },
    },
  ],
  invalid: [
    {
      html: `<section>${box()}${box('margin-left:2px;width:198px')}${box()}</section>`,
      issues: [{ messageIncludes: 'left edge is 2px off 2 siblings', nodeCount: 3 }],
    },
    {
      name: 'top edges in a row',
      html: `<section style="display:flex;align-items:flex-start;gap:16px">${box()}${box('margin-top:1px')}${box()}</section>`,
      issues: [{ messageIncludes: 'top edge is 1px off 2 siblings' }],
    },
    {
      name: 'right edges in a column',
      html: `<section>${box()}${box('width:203px')}</section>`,
      issues: [{ messageIncludes: 'right edge is 3px off', nodeCount: 2 }],
    },
  ],
});
