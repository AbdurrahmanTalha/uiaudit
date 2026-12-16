import visualPlugin, { siblingSpacing } from '@uiaudit/plugin-visual';
import { RuleTester } from '@uiaudit/testing';
import { BASE_CSS } from '../support/index';

const item = (label: string, style = 'margin-bottom:16px') => `<li style="height:40px;${style}">${label}</li>`;
const chip = (label: string, style = 'margin-right:8px') =>
  `<span class="chip" style="display:inline-block;width:60px;height:24px;${style}">${label}</span>`;

new RuleTester({ viewports: ['desktop'], css: BASE_CSS, plugins: [visualPlugin] }).run(siblingSpacing, {
  valid: [
    { html: `<ul>${item('A')}${item('B')}${item('C')}${item('D')}</ul>` },
    { name: 'grid gap', html: '<ul style="display:grid;gap:16px"><li>A</li><li>B</li><li>C</li></ul>' },
    {
      name: 'tolerance option',
      html: `<ul>${item('A')}${item('B', 'margin-bottom:18px')}${item('C')}${item('D')}</ul>`,
      options: { tolerance: 2, minSiblings: 3 },
    },
    {
      name: 'mixed siblings are not compared',
      html: '<div><h2 style="margin-bottom:8px">T</h2><p style="margin-bottom:24px">A</p><div>B</div></div>',
    },
  ],
  invalid: [
    {
      html: `<ul>${item('A')}${item('B')}${item('C', 'margin-bottom:24px')}${item('D')}</ul>`,
      issues: [
        { messageIncludes: 'Vertical gap of 24px between li "C" and li "D"; sibling items use 16px', nodeCount: 2 },
      ],
    },
    {
      name: 'horizontal row',
      html: `<div style="display:flex">${chip('A')}${chip('B', 'margin-right:12px')}${chip('C')}${chip('D')}</div>`,
      issues: [{ messageIncludes: 'Horizontal gap of 12px' }],
    },
  ],
});
