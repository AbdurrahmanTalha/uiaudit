import { SELECTOR_COMBINATOR_PATTERN } from '../constants/index.js';
import type { IAttributeCondition, ISelectorTarget, ISimpleSelector } from '../types/index.js';

const TOKEN_PATTERN = /^([a-zA-Z][\w-]*|\*)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\])*)$/;
const PART_PATTERN = /#([\w-]+)|\.([\w-]+)|\[([^\]=]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;

const isCompound = (selector: string): boolean => !SELECTOR_COMBINATOR_PATTERN.test(selector.replace(/\[[^\]]*\]/g, '[]'));

const toAttributeCondition = (match: RegExpMatchArray): IAttributeCondition => {
  const value = match[4] ?? match[5] ?? match[6];
  return value === undefined ? { name: (match[3] ?? '').trim() } : { name: (match[3] ?? '').trim(), value };
};

export const parseSimpleSelector = (raw: string): ISimpleSelector | null => {
  const selector = raw.trim();
  if (selector.length === 0 || !isCompound(selector)) return null;
  const token = TOKEN_PATTERN.exec(selector);
  if (!token) return null;
  const parsed: ISimpleSelector = { classes: [], attrs: [] };
  if (token[1] && token[1] !== '*') parsed.tag = token[1].toLowerCase();
  for (const part of (token[2] ?? '').matchAll(PART_PATTERN)) {
    if (part[1]) parsed.id = part[1];
    else if (part[2]) parsed.classes.push(part[2]);
    else parsed.attrs.push(toAttributeCondition(part));
  }
  return parsed;
};

export const parseSelectorList = (raw: string): ISimpleSelector[] | null => {
  const parsed = raw.split(',').map(parseSimpleSelector);
  return parsed.every((selector): selector is ISimpleSelector => selector !== null) ? parsed : null;
};

const classList = (attrs: Record<string, string>): string[] => (attrs['class'] ?? '').split(/\s+/).filter(Boolean);

const attributeMatches = (attrs: Record<string, string>, condition: IAttributeCondition): boolean => {
  const actual = attrs[condition.name];
  if (actual === undefined) return false;
  return condition.value === undefined || actual === condition.value;
};

export const selectorMatches = (selector: ISimpleSelector, target: ISelectorTarget): boolean => {
  if (selector.tag && selector.tag !== target.tag.toLowerCase()) return false;
  if (selector.id && target.attrs['id'] !== selector.id) return false;
  const classes = classList(target.attrs);
  if (!selector.classes.every((name) => classes.includes(name))) return false;
  return selector.attrs.every((condition) => attributeMatches(target.attrs, condition));
};
