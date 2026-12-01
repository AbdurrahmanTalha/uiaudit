export const GITHUB_PROPERTY_ESCAPES: [RegExp, string][] = [
  [/%/g, '%25'],
  [/\r/g, '%0D'],
  [/\n/g, '%0A'],
  [/:/g, '%3A'],
  [/,/g, '%2C'],
];

export const GITHUB_DATA_ESCAPES: [RegExp, string][] = [
  [/%/g, '%25'],
  [/\r/g, '%0D'],
  [/\n/g, '%0A'],
];
