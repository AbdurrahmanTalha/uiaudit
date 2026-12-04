import { defineConfig } from '@uiaudit/core';
import a11y from '@uiaudit/plugin-a11y';
import content from '@uiaudit/plugin-content';
import interaction from '@uiaudit/plugin-interaction';
import visual from '@uiaudit/plugin-visual';

export default defineConfig({
  context: './uiaudit.context.yaml',
  sources: [{ use: 'files', include: ['*.html'] }, { use: 'flows' }],
  viewports: ['desktop'],
  plugins: [visual, interaction, a11y, content],
  extends: ['visual/recommended', 'interaction/recommended', 'a11y/recommended', 'content/recommended'],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
});
