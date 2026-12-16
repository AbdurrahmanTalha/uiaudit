const words = (value: string): string[] => value.split(/[^a-zA-Z0-9]+/).filter((word) => word.length > 0);

const capitalize = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`;

export const toPascalCase = (value: string): string => words(value).map(capitalize).join('');

export const toCamelCase = (value: string): string => {
  const pascal = toPascalCase(value);

  return `${pascal.charAt(0).toLowerCase()}${pascal.slice(1)}`;
};

export const toUpperSnakeCase = (value: string): string =>
  words(value)
    .map((word) => word.toUpperCase())
    .join('_');

export const toKebabCase = (value: string): string =>
  words(value)
    .map((word) => word.toLowerCase())
    .join('-');
