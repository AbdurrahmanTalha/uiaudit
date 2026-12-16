export const ZOD_WRAPPER_TYPES: readonly string[] = [
  'ZodOptional',
  'ZodNullable',
  'ZodEffects',
  'ZodBranded',
  'ZodCatch',
  'ZodReadonly',
];
export const ZOD_DEFAULT_TYPE = 'ZodDefault';
export const ZOD_OBJECT_TYPE = 'ZodObject';
export const ZOD_SIMPLE_TYPE_NAMES: ReadonlyMap<string, string> = new Map([
  ['ZodString', 'string'],
  ['ZodNumber', 'number'],
  ['ZodBoolean', 'boolean'],
  ['ZodBigInt', 'bigint'],
  ['ZodDate', 'date'],
  ['ZodRecord', 'record'],
  ['ZodObject', 'object'],
  ['ZodAny', 'any'],
  ['ZodUnknown', 'unknown'],
  ['ZodFunction', 'function'],
]);
