export function describeElement(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();
  const text = element instanceof HTMLElement ? element.innerText : element.textContent ?? '';
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized) return normalized;
  if (element instanceof HTMLInputElement) return element.value || element.placeholder || '';
  return element.getAttribute('title') ?? '';
}
