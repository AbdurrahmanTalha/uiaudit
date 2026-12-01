import { RuleTester } from '@uiaudit/testing';
import visualPlugin, { colorNearDuplicate } from '@uiaudit/plugin-visual';
import { BASE_CSS } from '../support/index.js';

const OPTIONS = { threshold: 2.5, ignore: [] as string[] };

new RuleTester({ viewports: ['desktop'], css: BASE_CSS, plugins: [visualPlugin] }).run(colorNearDuplicate, {
  valid: [
    { html: '<p style="color:#3b82f6">A</p><p style="color:#3b82f6">B</p><p style="color:#ef4444">C</p>' },
    {
      name: 'ignored colours are not reported',
      html: '<p style="color:#3b82f6">A</p><p style="color:#3b82f6">B</p><p style="color:#3a80f4">C</p>',
      options: { ...OPTIONS, ignore: ['#3A80F4'] },
    },
    {
      name: 'a lower threshold accepts more distant colours',
      html: '<p style="color:#3b82f6">A</p><p style="color:#3b82f6">B</p><p style="color:#3a80f4">C</p>',
      options: { ...OPTIONS, threshold: 0.5 },
    },
  ],
  invalid: [
    {
      html: '<p style="color:#3b82f6">A</p><p style="color:#3b82f6">B</p><p style="color:#3a80f4">C</p>',
      issues: [{ messageIncludes: '#3a80f4 is nearly identical to #3b82f6', nodeCount: 1, severity: 'warning' }],
    },
    {
      name: 'backgrounds are compared across pages',
      pages: {
        index: '<div style="background:#ef4444;height:20px"></div><div style="background:#ef4444;height:20px"></div>',
        about: '<div style="background:#ee4343;height:20px"></div>',
      },
      issues: [{ messageIncludes: '#ee4343 is nearly identical to #ef4444', nodeCount: 1, pageId: 'about' }],
    },
    {
      name: 'a :root token is the canonical colour even when used less',
      css: `${BASE_CSS} :root { --color-primary: #3b82f6; }`,
      html: '<p style="color:#3a80f4">A</p><p style="color:#3a80f4">B</p>',
      issues: [{ messageIncludes: '#3a80f4 is nearly identical to #3b82f6', nodeCount: 2 }],
    },
  ],
});
