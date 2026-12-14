import { GITHUB_DATA_ESCAPES, GITHUB_PROPERTY_ESCAPES, HTML_ENTITIES } from '../constants/index';

const applyEscapes = (value: string, escapes: [RegExp, string][]): string =>
  escapes.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value);

export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);

export const escapeMarkdownCell = (value: string): string =>
  escapeHtml(value).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');

export const escapeGithubProperty = (value: string): string => applyEscapes(value, GITHUB_PROPERTY_ESCAPES);

export const escapeGithubData = (value: string): string => applyEscapes(value, GITHUB_DATA_ESCAPES);
