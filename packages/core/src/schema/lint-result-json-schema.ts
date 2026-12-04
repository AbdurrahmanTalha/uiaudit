import { zodToJsonSchema } from 'zod-to-json-schema';
import { lintResultSchema } from '../validators/index.js';

export const lintResultJsonSchema = zodToJsonSchema(lintResultSchema, { name: 'ILintResult', $refStrategy: 'none' });
