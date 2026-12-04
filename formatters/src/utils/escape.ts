import {
  CSV_FORMULA_TRIGGERS,
  CSV_NEEDS_QUOTES_PATTERN,
  GITHUB_DATA_ESCAPES,
  GITHUB_PROPERTY_ESCAPES,
} from '../constants/index.js';
import type { TCsvCell } from '../types/index.js';

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const INVALID_XML_CHARS = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const applyEscapes = (value: string, escapes: [RegExp, string][]): string =>
  escapes.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value);

export const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);

export const escapeXml = (value: string): string => escapeHtml(value.replace(INVALID_XML_CHARS, ''));

export const escapeMarkdownCell = (value: string): string =>
  escapeHtml(value).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');

const neutralizeFormula = (value: string): string =>
  CSV_FORMULA_TRIGGERS.some((trigger) => value.startsWith(trigger)) ? `'${value}` : value;

export const escapeCsvCell = (cell: TCsvCell): string => {
  const text = neutralizeFormula(String(cell));
  return CSV_NEEDS_QUOTES_PATTERN.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const escapeGithubProperty = (value: string): string => applyEscapes(value, GITHUB_PROPERTY_ESCAPES);

export const escapeGithubData = (value: string): string => applyEscapes(value, GITHUB_DATA_ESCAPES);
