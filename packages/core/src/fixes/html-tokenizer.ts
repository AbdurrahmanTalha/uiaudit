import { HTML_TAG_NAME_PATTERN, RAW_TEXT_ELEMENTS, VOID_ELEMENTS, WHITESPACE_PATTERN } from '../constants/index';
import type { IHtmlAttr, IHtmlElement, IHtmlElementRange, IHtmlTokens, IScanResult, ITagEvent } from '../types/index';

const skipPast = (html: string, from: number, marker: string): number => {
  const index = html.indexOf(marker, from);

  return index === -1 ? html.length : index + marker.length;
};

const readQuoted = (html: string, at: number): IScanResult<string> => {
  const quote = html[at] as string;
  const close = html.indexOf(quote, at + 1);
  const end = close === -1 ? html.length : close;

  return { value: html.slice(at + 1, end), next: Math.min(html.length, end + 1) };
};

const readUnquoted = (html: string, at: number): IScanResult<string> => {
  let end = at;

  while (end < html.length && !WHITESPACE_PATTERN.test(html[end] as string) && html[end] !== '>') {
    end++;
  }

  return { value: html.slice(at, end), next: end };
};

const skipWhitespace = (html: string, at: number): number => {
  let cursor = at;

  while (cursor < html.length && WHITESPACE_PATTERN.test(html[cursor] as string)) {
    cursor++;
  }

  return cursor;
};

const readAttrName = (html: string, at: number): IScanResult<string> => {
  let end = at;

  while (end < html.length && !/[\s=>]/.test(html[end] as string) && !html.startsWith('/>', end)) {
    end++;
  }

  return { value: html.slice(at, end), next: end };
};

const readAttrValue = (html: string, at: number): IScanResult<string | null> => {
  const afterName = skipWhitespace(html, at);

  if (html[afterName] !== '=') {
    return { value: null, next: at };
  }

  const valueStart = skipWhitespace(html, afterName + 1);
  const quoted = html[valueStart] === '"' || html[valueStart] === "'";

  return quoted ? readQuoted(html, valueStart) : readUnquoted(html, valueStart);
};

const readStartTag = (html: string, start: number): IHtmlElement | null => {
  const nameMatch = HTML_TAG_NAME_PATTERN.exec(html.slice(start + 1));

  if (!nameMatch) {
    return null;
  }

  const attrs: IHtmlAttr[] = [];
  let cursor = start + 1 + nameMatch[0].length;

  while (cursor < html.length) {
    cursor = skipWhitespace(html, cursor);

    if (html[cursor] === '>') {
      return { name: nameMatch[0].toLowerCase(), attrs, start, startTagEnd: cursor + 1, selfClosing: false };
    }

    if (html.startsWith('/>', cursor)) {
      return { name: nameMatch[0].toLowerCase(), attrs, start, startTagEnd: cursor + 2, selfClosing: true };
    }

    const { value: name, next } = readAttrName(html, cursor);

    if (name.length === 0) {
      cursor++;
      continue;
    }

    const value = readAttrValue(html, next);

    attrs.push({ name: name.toLowerCase(), value: value.value });
    cursor = value.next;
  }

  return null;
};

const readCloseTag = (html: string, lt: number, tokens: IHtmlTokens): number => {
  const end = skipPast(html, lt, '>');

  const name = html
    .slice(lt + 2, end - 1)
    .trim()
    .toLowerCase();

  tokens.closes.push({ name, start: lt, end });

  return end;
};

const readOpenTag = (html: string, lt: number, tokens: IHtmlTokens): number => {
  const element = readStartTag(html, lt);

  if (!element) {
    return lt + 1;
  }

  tokens.opens.push(element);

  if (!RAW_TEXT_ELEMENTS.has(element.name)) {
    return element.startTagEnd;
  }

  const rawTextEnd = html.toLowerCase().indexOf(`</${element.name}`, element.startTagEnd);

  return rawTextEnd === -1 ? html.length : rawTextEnd;
};

const readTagAt = (html: string, lt: number, tokens: IHtmlTokens): number => {
  if (html.startsWith('<!--', lt)) {
    return skipPast(html, lt, '-->');
  }

  if (html[lt + 1] === '!' || html[lt + 1] === '?') {
    return skipPast(html, lt, '>');
  }

  return html[lt + 1] === '/' ? readCloseTag(html, lt, tokens) : readOpenTag(html, lt, tokens);
};

export const tokenizeHtml = (html: string): IHtmlTokens => {
  const tokens: IHtmlTokens = { opens: [], closes: [] };
  let cursor = html.indexOf('<');

  while (cursor !== -1 && cursor < html.length) {
    cursor = html.indexOf('<', readTagAt(html, cursor, tokens));
  }

  return tokens;
};

const isLeaf = (element: IHtmlElement): boolean => element.selfClosing || VOID_ELEMENTS.has(element.name);

const findClosingTag = (tokens: IHtmlTokens, element: IHtmlElement): ITagEvent | null => {
  const events: ITagEvent[] = [
    ...tokens.opens
      .filter((open) => open.name === element.name && open.start > element.start && !isLeaf(open))
      .map((open) => ({ at: open.start, delta: 1, end: 0 })),
    ...tokens.closes
      .filter((close) => close.name === element.name && close.start >= element.startTagEnd)
      .map((close) => ({ at: close.start, delta: -1, end: close.end })),
  ].sort((a, b) => a.at - b.at);

  let depth = 1;

  for (const event of events) {
    depth += event.delta;

    if (depth === 0) {
      return event;
    }
  }

  return null;
};

export const elementRange = (tokens: IHtmlTokens, element: IHtmlElement): IHtmlElementRange => {
  if (isLeaf(element)) {
    return { ...element, contentEnd: null, end: element.startTagEnd };
  }

  const closing = findClosingTag(tokens, element);

  return closing
    ? { ...element, contentEnd: closing.at, end: closing.end }
    : { ...element, contentEnd: null, end: element.startTagEnd };
};

const escapeAttribute = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export const escapeText = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const serializeStartTag = (element: IHtmlElement): string => {
  const attrs = element.attrs.map((attr) =>
    attr.value === null ? ` ${attr.name}` : ` ${attr.name}="${escapeAttribute(attr.value)}"`,
  );

  return `<${element.name}${attrs.join('')}${element.selfClosing ? ' /' : ''}>`;
};

export const attrRecord = (element: IHtmlElement): Record<string, string> =>
  Object.fromEntries(element.attrs.map((attr) => [attr.name, attr.value ?? '']));
