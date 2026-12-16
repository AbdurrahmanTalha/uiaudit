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

export const BOOKING_CONFIG = {
  context: './uiaudit.context.yaml',
  sources: [{ use: 'files', include: ['*.html'] }, { use: 'flows' }],
  viewports: ['desktop'],
  extends: ['visual/recommended', 'interaction/recommended', 'a11y/recommended', 'content/recommended'],
  rules: {
    'spacing/off-scale': ['warn', { base: 8 }],
    'content/length': ['warn', { button: 3, heading: 8 }],
    'content/term-variants': ['error', { abbreviationPolicy: 'define-first' }],
  },
};
