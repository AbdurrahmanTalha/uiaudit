import visualPlugin, { componentDrift } from '@uiaudit/plugin-visual';
import { RuleTester } from '@uiaudit/testing';
import { BASE_CSS } from '../support/index';

const CSS = `${BASE_CSS} .btn { height: 40px; border-radius: 8px; padding: 0 16px; background: #2563eb; color: #fff; display: inline-block; } .ghost { height: 32px; background: transparent; color: #2563eb; }`;
const BUTTONS = '<button class="btn">A</button><button class="btn">B</button><button class="btn">C</button>';
const DRIFTED = '<button class="btn" style="height:38px;border-radius:6px">D</button>';

new RuleTester({ viewports: ['desktop'], css: CSS, plugins: [visualPlugin] }).run(componentDrift, {
  valid: [
    { html: `${BUTTONS}<button class="btn">D</button>` },
    {
      name: 'large groups are variants',
      html: '<button class="btn">A</button><button class="btn">B</button><button class="btn ghost">C</button><button class="btn ghost">D</button>',
    },
    { name: 'variantShare option', html: `${BUTTONS}${DRIFTED}`, options: { variantShare: 0.2 } },
  ],
  invalid: [
    {
      html: `${BUTTONS}${DRIFTED}`,
      issues: [
        {
          messageIncludes:
            '1 button(s) on index differ from the dominant button style (height 38px → 40px, radius 6px → 8px)',
          nodeCount: 1,
        },
      ],
    },
    {
      name: 'drift across pages',
      pages: {
        index: `${BUTTONS}<a class="btn" href="settings.html">Settings</a>`,
        settings: `<button class="btn">Save</button><button class="btn">Cancel</button>${DRIFTED}`,
      },
      issues: [{ messageIncludes: 'on settings differ', nodeCount: 1, pageId: 'settings' }],
    },
    {
      name: 'data-component clusters',
      css: `${CSS} .card { padding: 16px; border-radius: 8px; }`,
      html: '<div class="card" data-component="card">A</div><div class="card" data-component="card">B</div><div class="card" data-component="card">C</div><div class="card" data-component="card" style="padding:12px">D</div>',
      issues: [{ messageIncludes: 'padding 12px → 16px' }],
    },
  ],
});
