export const CSV_COLUMNS = [
  'page',
  'role',
  'original text',
  'suggested text',
  'criterion',
  'reason',
  'rule',
  'severity',
  'message',
] as const;

export const CSV_LINE_BREAK = '\r\n';
export const CSV_FORMULA_TRIGGERS = ['=', '+', '@', '\t', '\r'] as const;
export const CSV_NEEDS_QUOTES_PATTERN = /[",\r\n]/;
