import type { IInfoDetector } from '../types/index';
import { DATE_FORMATS, PRICE_FORMATS, TIME_FORMATS } from './format.constants';

export const INFO_DETECTORS: readonly IInfoDetector[] = [
  {
    keywords: ['date', 'day'],
    pattern: new RegExp(
      [
        ...DATE_FORMATS.map((format) => format.pattern.source),
        /\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.source,
      ].join('|'),
      'i',
    ),
  },
  { keywords: ['time'], pattern: new RegExp(TIME_FORMATS.map((format) => format.pattern.source).join('|'), 'i') },
  {
    keywords: ['price', 'cost', 'fee', 'total', 'amount', 'charge'],
    pattern: new RegExp([...PRICE_FORMATS.map((format) => format.pattern.source), /\bfree\b/.source].join('|'), 'i'),
  },
  {
    keywords: ['address', 'location'],
    pattern: new RegExp(
      [
        /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/.source,
        /\b\d+\s+[A-Za-z]+(?:\s+[A-Za-z]+)*\s+(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Way|Drive|Dr|Boulevard|Blvd|Place|Pl|Square|Sq)\b/
          .source,
      ].join('|'),
      'i',
    ),
  },
  { keywords: ['email', 'e-mail'], pattern: /[\w.+-]+@[\w-]+\.[\w.-]+/ },
  { keywords: ['phone', 'telephone'], pattern: /(?:\+\d{1,3}[\s-]?)?\(?\d{2,5}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}/ },
  { keywords: ['duration', 'length'], pattern: /\b\d+\s?(?:minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i },
];
