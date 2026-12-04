import type { IInfoDetector } from '../types/index.js';
import { DATE_FORMATS, PRICE_FORMATS, TIME_FORMATS } from './format.constants.js';

const unionOf = (patterns: readonly RegExp[]): RegExp => new RegExp(patterns.map((pattern) => pattern.source).join('|'), 'i');

export const INFO_DETECTORS: readonly IInfoDetector[] = [
  {
    keywords: ['date', 'day'],
    pattern: unionOf([
      ...DATE_FORMATS.map((format) => format.pattern),
      /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/,
    ]),
  },
  { keywords: ['time'], pattern: unionOf(TIME_FORMATS.map((format) => format.pattern)) },
  {
    keywords: ['price', 'cost', 'fee', 'total', 'amount', 'charge'],
    pattern: unionOf([...PRICE_FORMATS.map((format) => format.pattern), /\bfree\b/]),
  },
  {
    keywords: ['address', 'location'],
    pattern: unionOf([
      /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/,
      /\b\d+\s+[A-Za-z]+(?:\s+[A-Za-z]+)*\s+(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Way|Drive|Dr|Boulevard|Blvd|Place|Pl|Square|Sq)\b/,
    ]),
  },
  { keywords: ['email', 'e-mail'], pattern: /[\w.+-]+@[\w-]+\.[\w.-]+/ },
  { keywords: ['phone', 'telephone'], pattern: /(?:\+\d{1,3}[\s-]?)?\(?\d{2,5}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}/ },
  { keywords: ['duration', 'length'], pattern: /\b\d+\s?(?:minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i },
];
