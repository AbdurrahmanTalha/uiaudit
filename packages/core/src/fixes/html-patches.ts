import type { IFixPatch, IHtmlAttr, IHtmlElement, IHtmlTokens, IPatchOutcome } from '../types/index';
import { parseSimpleSelector, selectorMatches } from '../utils/index';
import { attrRecord, elementRange, escapeText, serializeStartTag, tokenizeHtml } from './html-tokenizer';

const failure = (html: string, error: string): IPatchOutcome => ({ html, error });

const findUniqueElement = (tokens: IHtmlTokens, selector: string): IHtmlElement | string => {
  const parsed = parseSimpleSelector(selector);

  if (!parsed) {
    return `selector '${selector}' is not a simple selector (#id, tag.class or [attr])`;
  }

  const matches = tokens.opens.filter((element) =>
    selectorMatches(parsed, { tag: element.name, attrs: attrRecord(element) }),
  );

  if (matches.length === 0) {
    return `selector '${selector}' matched nothing`;
  }

  if (matches.length > 1) {
    return `selector '${selector}' matched ${matches.length} elements`;
  }

  return matches[0] as IHtmlElement;
};

const replaceRange = (html: string, start: number, end: number, replacement: string): string =>
  html.slice(0, start) + replacement + html.slice(end);

const withAttrs = (html: string, element: IHtmlElement, attrs: IHtmlAttr[]): string =>
  replaceRange(html, element.start, element.startTagEnd, serializeStartTag({ ...element, attrs }));

const setAttr = (element: IHtmlElement, name: string, value: string): IHtmlAttr[] => {
  const exists = element.attrs.some((attr) => attr.name === name);

  return exists
    ? element.attrs.map((attr) => (attr.name === name ? { name, value } : attr))
    : [...element.attrs, { name, value }];
};

const styleDeclarations = (style: string): [string, string][] =>
  style
    .split(';')
    .map((declaration) => declaration.split(':'))
    .filter((parts) => parts.length >= 2 && (parts[0] ?? '').trim().length > 0)
    .map((parts) => [(parts[0] ?? '').trim().toLowerCase(), parts.slice(1).join(':').trim()]);

const updatedStyle = (style: string, property: string, value: string): string => {
  const declarations = styleDeclarations(style).filter(([name]) => name !== property.toLowerCase());
  const next = value.length > 0 ? [...declarations, [property.toLowerCase(), value] as [string, string]] : declarations;

  return next.map(([name, declared]) => `${name}: ${declared}`).join('; ');
};

const applyAttrPatch = (html: string, element: IHtmlElement, patch: IFixPatch): IPatchOutcome => {
  if (!patch.name) {
    return failure(html, `${patch.op} needs a 'name'`);
  }

  if (patch.op === 'remove-attr') {
    return {
      html: withAttrs(
        html,
        element,
        element.attrs.filter((attr) => attr.name !== patch.name),
      ),
    };
  }

  if (patch.op === 'set-attr') {
    return { html: withAttrs(html, element, setAttr(element, patch.name, patch.value ?? '')) };
  }

  const style = updatedStyle(attrRecord(element).style ?? '', patch.name, patch.value ?? '');

  return { html: withAttrs(html, element, setAttr(element, 'style', style)) };
};

const applyContentPatch = (
  html: string,
  tokens: IHtmlTokens,
  element: IHtmlElement,
  patch: IFixPatch,
): IPatchOutcome => {
  if (patch.value === undefined) {
    return failure(html, `${patch.op} needs a 'value'`);
  }

  const range = elementRange(tokens, element);

  if (patch.op === 'replace-outer') {
    return { html: replaceRange(html, range.start, range.end, patch.value) };
  }

  if (range.contentEnd === null) {
    return failure(html, `cannot set text on <${element.name}> (void or unclosed element)`);
  }

  return { html: replaceRange(html, range.startTagEnd, range.contentEnd, escapeText(patch.value)) };
};

export const applyPatch = (html: string, patch: IFixPatch): IPatchOutcome => {
  const tokens = tokenizeHtml(html);
  const element = findUniqueElement(tokens, patch.selector);

  if (typeof element === 'string') {
    return failure(html, element);
  }

  if (patch.op === 'set-text' || patch.op === 'replace-outer') {
    return applyContentPatch(html, tokens, element, patch);
  }

  return applyAttrPatch(html, element, patch);
};
