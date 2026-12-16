import { z } from 'zod';
import { PRIMARY_CLASS } from '../constants/index';

export const onePrimaryButtonOptionsSchema = z.object({
  max: z.number().int().min(1).default(1),
  className: z.string().default(PRIMARY_CLASS),
});
