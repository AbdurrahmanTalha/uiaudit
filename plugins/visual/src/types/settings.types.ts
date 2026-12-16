import type { z } from 'zod';
import type { tokensSettingsSchema } from '../validators/index';

export type TTokensSettings = z.output<typeof tokensSettingsSchema>;
