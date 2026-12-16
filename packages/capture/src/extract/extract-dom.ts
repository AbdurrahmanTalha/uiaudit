import type { TTextRole } from '@uiaudit/core';
import type {
  IInPageInput,
  IInPageResult,
  IRawDirective,
  IRawNode,
  IRawTextUnit,
  IUiauditWindow,
} from '../types/index';

export function extractDom(input: IInPageInput): IInPageResult {
  const helpers = (window as unknown as IUiauditWindow).__uiaudit;

  if (!helpers) {
    throw new Error('uiaudit in-page helpers are not installed');
  }

  const skippedTags = new Set(input.skippedTags);
  const interactiveRoles = new Set(input.interactiveRoles);
  const nodes: IRawNode[] = [];
  const elementByIndex: Element[] = [];
  const indexByElement = new Map<Element, number>();

  const normalizeText = (value: string | null | undefined): string => (value ?? '').replace(/\s+/g, ' ').trim();

  const truncate = (value: string): string =>
    value.length > input.maxTextLength ? value.slice(0, input.maxTextLength) : value;

  const tagOf = (element: Element): string => element.tagName.toLowerCase();

  const innerTextOf = (element: Element): string =>
    normalizeText(element instanceof HTMLElement ? element.textContent : element.textContent);

  const directTextOf = (element: Element): string =>
    normalizeText(
      Array.from(element.childNodes)
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent ?? '')
        .join(' '),
    );

  const sameTagIndex = (element: Element): number => {
    let position = 1;
    let sibling = element.previousElementSibling;

    while (sibling) {
      if (sibling.tagName === element.tagName) {
        position++;
      }

      sibling = sibling.previousElementSibling;
    }

    return position;
  };

  const hasSameTagSiblings = (element: Element): boolean =>
    Array.from(element.parentElement?.children ?? []).some(
      (sibling) => sibling !== element && sibling.tagName === element.tagName,
    );

  const structuralPath = (element: Element): string => {
    const parts: string[] = [];
    let current: Element | null = element;

    while (current) {
      parts.unshift(`${tagOf(current)}[${sameTagIndex(current)}]`);
      current = current.parentElement;
    }

    return parts.join('/');
  };

  const isUniqueId = (id: string): boolean => {
    try {
      return document.querySelectorAll(`#${CSS.escape(id)}`).length === 1;
    } catch {
      return false;
    }
  };

  const uniqueSelector = (element: Element): string => {
    const parts: string[] = [];
    let current: Element | null = element;

    while (current && current !== document.documentElement) {
      if (current.id && isUniqueId(current.id)) {
        parts.unshift(`#${CSS.escape(current.id)}`);
        break;
      }

      const tag = tagOf(current);

      parts.unshift(hasSameTagSiblings(current) ? `${tag}:nth-of-type(${sameTagIndex(current)})` : tag);
      current = current.parentElement;
    }

    return parts.join(' > ') || tagOf(element);
  };

  const isTransparent = (color: string): boolean => color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color);

  const looksLikeButtonLink = (element: Element): boolean => {
    const style = getComputedStyle(element);

    const padded = ['Top', 'Right', 'Bottom', 'Left'].some(
      (side) => parseFloat(style.getPropertyValue(`padding-${side.toLowerCase()}`)) > 0,
    );

    const filled = !isTransparent(style.backgroundColor) || style.backgroundImage !== 'none';
    const bordered = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none';

    return padded && (filled || bordered);
  };

  const inputRole = (element: HTMLInputElement): string => {
    const type = (element.getAttribute('type') ?? 'text').toLowerCase();

    if (['button', 'submit', 'reset', 'image'].includes(type)) {
      return 'button';
    }

    if (type === 'checkbox') {
      return 'checkbox';
    }

    if (type === 'radio') {
      return 'radio';
    }

    if (type === 'range') {
      return 'slider';
    }

    if (type === 'number') {
      return 'spinbutton';
    }

    if (type === 'search') {
      return 'searchbox';
    }

    return 'textbox';
  };

  const hasPositiveTabIndex = (element: Element): boolean => {
    const tabIndex = element.getAttribute('tabindex');

    return tabIndex !== null && Number(tabIndex) >= 0;
  };

  const inferRole = (element: Element): string | null => {
    const explicit = element.getAttribute('role');

    if (explicit?.trim()) {
      return explicit.trim().split(/\s+/)[0];
    }

    const tag = tagOf(element);

    if (tag === 'a' && element.hasAttribute('href')) {
      return looksLikeButtonLink(element) ? 'button' : 'link';
    }

    if (tag === 'input' && element instanceof HTMLInputElement) {
      return element.type === 'hidden' ? null : inputRole(element);
    }

    if (input.implicitRoles[tag]) {
      return input.implicitRoles[tag];
    }

    const clickable = element.hasAttribute('onclick') || hasPositiveTabIndex(element);

    return clickable && getComputedStyle(element).cursor === 'pointer' ? 'button' : null;
  };

  const isInteractive = (element: Element, role: string | null): boolean => {
    const tag = tagOf(element);

    if (tag === 'a' && element.hasAttribute('href')) {
      return true;
    }

    if (['button', 'select', 'textarea', 'summary'].includes(tag)) {
      return true;
    }

    if (tag === 'input') {
      return (element as HTMLInputElement).type !== 'hidden';
    }

    if ((element as HTMLElement).isContentEditable && element.getAttribute('contenteditable') !== null) {
      return true;
    }

    if (hasPositiveTabIndex(element) || element.hasAttribute('onclick')) {
      return true;
    }

    return role !== null && interactiveRoles.has(role);
  };

  const attributesOf = (element: Element): Record<string, string> => {
    const attrs: Record<string, string> = {};

    for (const name of input.attributeWhitelist) {
      const value = element.getAttribute(name);

      if (value !== null) {
        attrs[name] = value;
      }
    }

    return attrs;
  };

  const accessibleName = (element: Element): string => {
    const ariaLabel = normalizeText(element.getAttribute('aria-label'));

    if (ariaLabel) {
      return ariaLabel;
    }

    const labelledBy = element.getAttribute('aria-labelledby');

    if (labelledBy) {
      const labelText = labelledBy
        .split(/\s+/)
        .map((id) => innerTextOf(document.getElementById(id) ?? document.createElement('span')))
        .join(' ')
        .trim();

      if (labelText) {
        return labelText;
      }
    }

    if (element instanceof HTMLInputElement && ['button', 'submit', 'reset'].includes(element.type)) {
      return normalizeText(element.value);
    }

    const text = innerTextOf(element);

    if (text) {
      return text;
    }

    const image = element.querySelector('img[alt]');

    return normalizeText(image?.getAttribute('alt') ?? element.getAttribute('title'));
  };

  const textIsMeaningfulForNode = (element: Element, role: string | null, interactive: boolean): boolean =>
    interactive || role === 'heading' || role === 'label' || element.children.length === 0;

  const nodeTextOf = (element: Element, role: string | null, interactive: boolean): string => {
    if (interactive && (role === 'button' || role === 'link')) {
      return truncate(accessibleName(element));
    }

    return truncate(textIsMeaningfulForNode(element, role, interactive) ? innerTextOf(element) : directTextOf(element));
  };

  const boxOf = (rect: DOMRect) => ({
    x: Math.round((rect.left + window.scrollX) * 100) / 100,
    y: Math.round((rect.top + window.scrollY) * 100) / 100,
    w: Math.round(rect.width * 100) / 100,
    h: Math.round(rect.height * 100) / 100,
  });

  const addNode = (element: Element, parentIndex: number | null): number => {
    const role = inferRole(element);
    const interactive = isInteractive(element, role);
    const index = nodes.length;

    nodes.push({
      index,
      parentIndex,
      selector: uniqueSelector(element),
      path: structuralPath(element),
      tag: tagOf(element),
      role,
      text: nodeTextOf(element, role, interactive),
      attrs: attributesOf(element),
      box: boxOf(element.getBoundingClientRect()),
      styles: helpers.readStyles(element),
      interactive,
      directiveIndexes: [],
    });

    elementByIndex.push(element);
    indexByElement.set(element, index);

    return index;
  };

  const walk = (element: Element, parentIndex: number | null, isRoot: boolean): void => {
    if (skippedTags.has(tagOf(element))) {
      return;
    }

    const style = getComputedStyle(element);

    if (style.display === 'none' || style.opacity === '0') {
      return;
    }

    const rect = element.getBoundingClientRect();
    const hidden = style.visibility === 'hidden' || style.visibility === 'collapse';
    const visible = !hidden && rect.width > 0 && rect.height > 0;
    const ownIndex = isRoot || visible ? addNode(element, parentIndex) : parentIndex;

    for (const child of Array.from(element.children)) {
      walk(child, ownIndex, false);
    }
  };

  walk(document.body, null, true);

  const describedByIds = new Set(
    Array.from(document.querySelectorAll('[aria-describedby]')).flatMap((element) =>
      (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean),
    ),
  );

  const classNameOf = (element: Element): string =>
    typeof element.className === 'string' ? element.className : (element.getAttribute('class') ?? '');

  const isErrorLike = (element: Element): boolean => {
    const role = element.getAttribute('role');
    const live = element.getAttribute('aria-live');

    return (
      role === 'alert' ||
      (live !== null && live !== 'off') ||
      /(^|[\s_-])(error|invalid)([\s_-]|$)/i.test(classNameOf(element))
    );
  };

  const isEmptyStateLike = (element: Element): boolean =>
    /(^|[\s_-])empty([\s_-]|$)/i.test(classNameOf(element)) || element.hasAttribute('data-empty-state');

  const isHelperLike = (element: Element): boolean =>
    (element.id !== '' && describedByIds.has(element.id)) ||
    /(^|[\s_-])(help|hint|helper|description)([\s_-]|$)/i.test(classNameOf(element));

  const isInsideNav = (element: Element): boolean => element.closest('nav, [role="navigation"]') !== null;

  const specialisedRole = (element: Element, role: string | null): TTextRole | null => {
    if (isErrorLike(element)) {
      return 'error';
    }

    if (isEmptyStateLike(element)) {
      return 'empty-state';
    }

    if (isHelperLike(element)) {
      return 'helper';
    }

    if (role === 'heading') {
      return 'heading';
    }

    if (role === 'button') {
      return 'button';
    }

    if (role === 'link') {
      return isInsideNav(element) ? 'nav' : 'link';
    }

    if (tagOf(element) === 'label' || tagOf(element) === 'legend') {
      return 'label';
    }

    return null;
  };

  const isLocked = (element: Element, text: string): boolean =>
    input.lockedSelectors.some((selector) => {
      try {
        return element.closest(selector) !== null;
      } catch {
        return false;
      }
    }) ||
    input.lockedPatterns.some((pattern) => {
      try {
        return new RegExp(pattern).test(text);
      } catch {
        return false;
      }
    });

  const destinationOf = (element: Element): string | undefined => {
    const anchor = element.closest('a[href]');

    if (anchor instanceof HTMLAnchorElement) {
      return anchor.href;
    }

    const isSubmit =
      (element instanceof HTMLButtonElement && element.type === 'submit') ||
      (element instanceof HTMLInputElement && element.type === 'submit');

    const form = (element as HTMLButtonElement).form;

    return isSubmit && form ? form.action : undefined;
  };

  const isBlockLevel = (element: Element): boolean =>
    !getComputedStyle(element).display.startsWith('inline') && getComputedStyle(element).display !== 'contents';

  const hasBlockChildren = (element: Element): boolean =>
    Array.from(element.children).some((child) => isBlockLevel(child));

  const textUnits: IRawTextUnit[] = [];
  const bodyClaimRoots = new Set<Element>();
  let currentSection: string | undefined;

  const isClaimed = (element: Element): boolean => {
    let current: Element | null = element;

    while (current) {
      if (bodyClaimRoots.has(current)) {
        return true;
      }

      current = current.parentElement;
    }

    return false;
  };

  const pushUnit = (nodeIndex: number, role: TTextRole, text: string, element: Element): void => {
    const cleaned = truncate(normalizeText(text));

    if (!cleaned) {
      return;
    }

    textUnits.push({
      nodeIndex,
      role,
      text: cleaned,
      section: role === 'heading' ? cleaned : currentSection,
      destination: role === 'link' || role === 'button' || role === 'nav' ? destinationOf(element) : undefined,
      locked: isLocked(element, cleaned),
    });
  };

  const pushAttributeUnits = (nodeIndex: number, element: Element): void => {
    const placeholder = element.getAttribute('placeholder');

    if (placeholder) {
      pushUnit(nodeIndex, 'placeholder', placeholder, element);
    }

    const alt = tagOf(element) === 'img' ? element.getAttribute('alt') : null;

    if (alt) {
      pushUnit(nodeIndex, 'alt', alt, element);
    }

    const title = element.getAttribute('title');

    if (title) {
      pushUnit(nodeIndex, 'tooltip', title, element);
    }
  };

  const pushContentUnit = (nodeIndex: number, element: Element, role: string | null): void => {
    const special = specialisedRole(element, role);

    if (special) {
      const text = special === 'button' ? accessibleName(element) : innerTextOf(element);

      if (special === 'heading') {
        currentSection = truncate(text) || currentSection;
      }

      pushUnit(nodeIndex, special, text, element);
      bodyClaimRoots.add(element);

      return;
    }

    if (nodeIndex === 0 || isClaimed(element) || !directTextOf(element)) {
      return;
    }

    const useWholeText = !hasBlockChildren(element);

    pushUnit(nodeIndex, 'body', useWholeText ? innerTextOf(element) : directTextOf(element), element);

    if (useWholeText) {
      bodyClaimRoots.add(element);
    }
  };

  if (document.title.trim()) {
    pushUnit(0, 'title', document.title, document.body);
  }

  for (const node of nodes) {
    const element = elementByIndex[node.index];

    pushContentUnit(node.index, element, node.role);
    pushAttributeUnits(node.index, element);
  }

  const splitRules = (value: string): string[] => value.split(/[\s,]+/).filter(Boolean);

  const directives: IRawDirective[] = [];
  const directiveElements: Element[] = [];

  const addDirective = (element: Element, directive: Omit<IRawDirective, 'nodeIndex' | 'selector' | 'path'>): void => {
    directives.push({
      ...directive,
      nodeIndex: indexByElement.get(element) ?? null,
      selector: uniqueSelector(element),
      path: structuralPath(element),
    });

    directiveElements.push(element);
  };

  for (const element of Array.from(document.querySelectorAll('[data-uiaudit-disable]'))) {
    addDirective(element, { kind: 'subtree', rules: splitRules(element.getAttribute('data-uiaudit-disable') ?? '') });
  }

  const nextElementAfter = (comment: Node): Element | null => {
    let sibling = comment.nextSibling;

    while (sibling && sibling.nodeType !== Node.ELEMENT_NODE) {
      sibling = sibling.nextSibling;
    }

    return sibling as Element | null;
  };

  const commentPattern = /^\s*uiaudit-disable-next-element\b([\s\S]*?)(?:\s--\s*([\s\S]*?))?\s*$/;
  const comments = document.createTreeWalker(document, NodeFilter.SHOW_COMMENT);

  for (let comment = comments.nextNode(); comment; comment = comments.nextNode()) {
    const match = commentPattern.exec(comment.textContent ?? '');
    const target = match ? nextElementAfter(comment) : null;

    if (!match || !target) {
      continue;
    }

    const reason = normalizeText(match[2]);

    addDirective(target, { kind: 'next-element', rules: splitRules(match[1]), reason: reason || undefined });
  }

  nodes.forEach((node) => {
    const element = elementByIndex[node.index];

    directiveElements.forEach((directiveElement, directiveIndex) => {
      if (directiveElement.contains(element)) {
        node.directiveIndexes.push(directiveIndex);
      }
    });
  });

  return { title: document.title, nodes, text: textUnits, directives };
}
