import visualPlugin, { typeScaleSprawl } from '@uiaudit/plugin-visual';
import { RuleTester } from '@uiaudit/testing';
import { BASE_CSS } from '../support/index';

const OPTIONS = { maxSizes: 8, maxFamilies: 3, minStep: 2 };
const SCALE =
  '<h1 style="font-size:32px">T</h1><h2 style="font-size:24px">S</h2><p style="font-size:16px">B</p><p style="font-size:14px">N</p>';

new RuleTester({ viewports: ['desktop'], css: BASE_CSS, plugins: [visualPlugin] }).run(typeScaleSprawl, {
  valid: [
    { html: SCALE },
    { name: 'a larger limit', html: SCALE, options: { ...OPTIONS, maxSizes: 4 } },
    {
      name: 'a smaller step',
      html: '<p style="font-size:15px">A</p><p style="font-size:16px">B</p>',
      options: { ...OPTIONS, minStep: 1 },
    },
  ],
  invalid: [
    {
      html: '<p style="font-size:16px">A</p><p style="font-size:16px">B</p><p style="font-size:15px">C</p>',
      issues: [{ messageIncludes: 'Font sizes 15px and 16px are only 1px apart', nodeCount: 1 }],
    },
    {
      name: 'too many sizes',
      html: SCALE,
      options: { ...OPTIONS, maxSizes: 3 },
      issues: [{ messageIncludes: '4 font sizes in use (max 3): 14px, 16px, 24px, 32px' }],
    },
    {
      name: 'too many families across pages',
      pages: {
        index: '<p>A</p><p style="font-family:Georgia, serif">B</p>',
        about: '<p style="font-family:\'Courier New\', monospace">C</p>',
      },
      options: { ...OPTIONS, maxFamilies: 2 },
      issues: [{ messageIncludes: '3 font families in use (max 2)', nodeCount: 1 }],
    },
  ],
});
