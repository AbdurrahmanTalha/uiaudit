export const NIELSEN_HEURISTICS = [
  'Visibility of system status',
  'Match between system and the real world',
  'User control and freedom',
  'Consistency and standards',
  'Error prevention',
  'Recognition rather than recall',
  'Flexibility and efficiency of use',
  'Aesthetic and minimalist design',
  'Help users recognize, diagnose, and recover from errors',
  'Help and documentation',
] as const;

export const UICRIT_EXAMPLES = [
  'The "Submit" button sits below the fold on mobile, so users cannot see how to finish the form (Visibility of system status).',
  'Two buttons labelled "OK" and "Okay" on the same dialog do different things (Consistency and standards).',
  'The error "Invalid input" does not say which field is wrong or how to fix it (Help users recognize, diagnose, and recover from errors).',
] as const;

export const HEURISTIC_SEVERITY_MAP = {
  minor: 'info',
  major: 'warning',
  critical: 'error',
} as const;
