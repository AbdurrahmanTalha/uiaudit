export const ratio = (numerator: number, denominator: number): number | null =>
  denominator === 0 ? null : numerator / denominator;

export const harmonicMean = (a: number | null, b: number | null): number | null =>
  a === null || b === null || a + b === 0 ? null : (2 * a * b) / (a + b);

export const percent = (value: number | null): string => (value === null ? 'n/a' : `${(value * 100).toFixed(1)}%`);
