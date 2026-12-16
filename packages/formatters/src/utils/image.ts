import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, resolve } from 'node:path';
import {
  IMAGE_MIME_BY_EXTENSION,
  PNG_HEIGHT_OFFSET,
  PNG_MIN_HEADER_BYTES,
  PNG_SIGNATURE,
  PNG_WIDTH_OFFSET,
} from '../constants/index';
import type { IEmbeddedImage, IImageSize } from '../types/index';

export const readPngSize = (bytes: Buffer): IImageSize | null => {
  const isPng = bytes.length >= PNG_MIN_HEADER_BYTES && bytes.subarray(0, 8).toString('hex') === PNG_SIGNATURE;

  if (!isPng) {
    return null;
  }

  return { width: bytes.readUInt32BE(PNG_WIDTH_OFFSET), height: bytes.readUInt32BE(PNG_HEIGHT_OFFSET) };
};

export const resolveImagePath = (path: string, searchDirs: string[]): string | null => {
  if (!path) {
    return null;
  }

  if (isAbsolute(path)) {
    return existsSync(path) ? path : null;
  }

  return searchDirs.map((dir) => resolve(dir, path)).find((candidate) => existsSync(candidate)) ?? null;
};

export const embedImage = (path: string, searchDirs: string[]): IEmbeddedImage | null => {
  const found = resolveImagePath(path, searchDirs);
  const mime = found ? IMAGE_MIME_BY_EXTENSION[extname(found).toLowerCase()] : undefined;

  if (!found || !mime) {
    return null;
  }

  const bytes = readFileSync(found);

  return { dataUri: `data:${mime};base64,${bytes.toString('base64')}`, size: readPngSize(bytes) };
};
