export const SEEDED_RULE_IDS = [
  'component/drift',
  'spacing/off-scale',
  'color/near-duplicate',
  'state/missing-focus',
  'content/term-variants',
  'content/undefined-abbreviation',
  'content/vague-link',
  'content/length',
  'content/placeholder-label',
] as const;

export const FALSE_ALARM_RULE_IDS = [
  'content/label-destination',
  'content/action-label-drift',
  'flow/broken-step',
] as const;

const BOOKING_PAGES = [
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

const BOOKING_FLOWS = [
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

export const BOOKING_CONFIG = {
  context: './uiaudit.context.yaml',
  sources: [
    { use: 'urls', urls: BOOKING_PAGES },
    { use: 'flows', flows: BOOKING_FLOWS },
  ],
  viewports: ['desktop'],
  extends: ['visual/recommended', 'interaction/recommended', 'a11y/recommended', 'content/recommended'],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
};
