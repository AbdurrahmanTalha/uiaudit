import type { IDescribeElementOptions } from '../types/index';

export function describeElement(element: Element, options: IDescribeElementOptions): string {
  const ariaLabel = element.getAttribute('aria-label');

  if (ariaLabel?.trim()) {
    return ariaLabel.trim();
  }

  const holdsTypedText =
    (element instanceof HTMLElement && element.isContentEditable) ||
    element.matches(options.editableSelector) ||
    element.querySelector(options.editableSelector) !== null;
  const text = holdsTypedText ? '' : (element.textContent ?? '');
  const normalized = text.replace(/\s+/g, ' ').trim();

  if (normalized) {
    return normalized;
  }

  if (element instanceof HTMLInputElement) {
    return (options.buttonInputTypes.includes(element.type) && element.value) || element.placeholder;
  }

  return element.getAttribute('title') ?? '';
}
