import { fileURLToPath } from 'node:url';

export const FIXTURE_CWD = fileURLToPath(new URL('.', import.meta.url));
export const FIXTURE_SCREENSHOT = 'booking-desktop.png';
export const PLAIN_CONTEXT = { cwd: FIXTURE_CWD, color: false };
