import type { IRgba } from '../types/index.js';

export const WHITE: IRgba = { r: 255, g: 255, b: 255, a: 1 };

export const RGB_FUNCTION_PATTERN = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;

export const MAX_RGB_DISTANCE = Math.sqrt(3 * 255 * 255);

export const BACKGROUND_TAGS = ['body', 'html'];
