export const unquote = (value: string): string => value.trim().replace(/^(['"])([\s\S]*)\1$/, '$2');
