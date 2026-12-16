import type { TSpacingOffScaleOptions } from '@uiaudit/plugin-visual';
import visualPlugin, { spacingOffScale } from '@uiaudit/plugin-visual';
import { RuleTester } from '@uiaudit/testing';
import { BASE_CSS } from '../support/index';

const OPTIONS: TSpacingOffScaleOptions = { allow: [1, 2], properties: ['padding', 'margin', 'gap'] };

new RuleTester({ viewports: ['desktop'], css: BASE_CSS, plugins: [visualPlugin] }).run(spacingOffScale, {
  valid: [
    { html: '<div style="padding:16px;display:flex;gap:8px"><span>A</span><span>B</span></div>' },
    { name: 'allowed hairline values', html: '<div style="padding:2px 16px">A</div>' },
    { name: 'centering margins are ignored', html: '<div style="width:300px;margin:0 auto;padding:8px">A</div>' },
    {
      name: 'excluded properties are not checked',
      html: '<div style="margin-top:13px">A</div>',
      options: { ...OPTIONS, properties: ['padding'] },
    },
  ],
  invalid: [
    {
      html: '<div style="padding:13px 16px">A</div>',
      issues: [{ messageIncludes: 'padding-top 13px, padding-bottom 13px off the 4px spacing scale', nodeCount: 1 }],
    },
    {
      name: 'a 7px gap',
      html: '<div style="display:flex;gap:7px;padding:8px"><span>A</span><span>B</span></div>',
      issues: [{ messageIncludes: 'gap 7px off the' }],
    },
    {
      name: 'the base option overrides detection',
      html: '<div style="padding:12px">A</div>',
      options: { ...OPTIONS, base: 8 },
      issues: [{ messageIncludes: 'padding 12px off the 8px spacing scale' }],
    },
  ],
});
