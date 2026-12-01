import type { z } from 'zod';
import type { tokensSettingsSchema } from '../validators/index.js';

export type TTokensSettings = z.output<typeof tokensSettingsSchema>;
