import { defineConfig } from '@uiaudit/core';
import a11y from '@uiaudit/plugin-a11y';
import content from '@uiaudit/plugin-content';
import interaction from '@uiaudit/plugin-interaction';
import visual from '@uiaudit/plugin-visual';

const pages = [
  {
    id: 'home',
    url: 'home.html',
    purpose: 'Explain the service and start a booking',
    primaryAction: 'Book an appointment',
  },
  {
    id: 'pick-time',
    url: 'pick-time.html',
    purpose: 'Choose a date and time',
    primaryAction: 'Continue',
    arrivesFrom: ['home'],
  },
  {
    id: 'confirm',
    url: 'confirm.html',
    purpose: 'Review details and confirm',
    primaryAction: 'Confirm booking',
    arrivesFrom: ['pick-time'],
    mustShow: ['date', 'time', 'clinic address', 'price'],
  },
];

const flows = [
  {
    name: 'Book an appointment',
    goal: 'Book for 1 person on 6 June at 10:00',
    steps: [
      { page: 'home', do: ['click text=Book an appointment'] },
      { page: 'pick-time', do: ['click text=10:00', 'click text=Continue'] },
      { page: 'confirm' },
    ],
  },
];

export default defineConfig({
  context: './uiaudit.context.yaml',
  sources: [
    { use: 'urls', urls: pages },
    { use: 'flows', flows },
  ],
  viewports: ['desktop'],
  plugins: [visual, interaction, a11y, content],
  extends: ['visual/recommended', 'interaction/recommended', 'a11y/recommended', 'content/recommended'],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
});
