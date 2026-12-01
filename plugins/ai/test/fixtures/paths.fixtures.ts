import { fileURLToPath } from 'node:url';

export const recordingPath = (name: string): string => fileURLToPath(new URL(`./recordings/${name}.json`, import.meta.url));
