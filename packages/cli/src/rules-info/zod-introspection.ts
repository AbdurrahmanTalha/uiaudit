import { ZOD_DEFAULT_TYPE, ZOD_OBJECT_TYPE, ZOD_SIMPLE_TYPE_NAMES, ZOD_WRAPPER_TYPES } from '../constants/index';
import type { IRuleOptionInfo, IUnwrappedSchema, IZodLike } from '../types/index';

const typeNameOf = (schema: IZodLike): string => schema._def.typeName ?? 'unknown';

const innerOf = (schema: IZodLike): IZodLike | undefined => schema._def.innerType ?? schema._def.schema;

export const unwrapSchema = (schema: IZodLike): IUnwrappedSchema => {
  let current = schema;
  let required = true;
  let defaultValue: unknown;

  for (;;) {
    const typeName = typeNameOf(current);
    const inner = innerOf(current);

    if (!inner || (typeName !== ZOD_DEFAULT_TYPE && !ZOD_WRAPPER_TYPES.includes(typeName))) {
      break;
    }

    if (typeName === ZOD_DEFAULT_TYPE) {
      defaultValue ??= current._def.defaultValue?.();
    }

    if (typeName === ZOD_DEFAULT_TYPE || typeName === 'ZodOptional') {
      required = false;
    }

    current = inner;
  }

  return defaultValue === undefined ? { inner: current, required } : { inner: current, required, defaultValue };
};

const enumValues = (schema: IZodLike): unknown[] => {
  const values = schema._def.values ?? [];

  return Array.isArray(values) ? [...values] : Object.values(values);
};

const groupUnion = (type: string): string => (type.includes(' | ') ? `(${type})` : type);

export const describeSchemaType = (schema: IZodLike): string => {
  const { inner } = unwrapSchema(schema);
  const typeName = typeNameOf(inner);

  if (typeName === 'ZodEnum' || typeName === 'ZodNativeEnum') {
    return enumValues(inner)
      .map((value) => JSON.stringify(value))
      .join(' | ');
  }

  if (typeName === 'ZodLiteral') {
    return JSON.stringify(inner._def.value);
  }

  if (typeName === 'ZodArray' && inner._def.type) {
    return `${groupUnion(describeSchemaType(inner._def.type))}[]`;
  }

  if (typeName === 'ZodUnion') {
    return (inner._def.options ?? []).map(describeSchemaType).join(' | ');
  }

  return ZOD_SIMPLE_TYPE_NAMES.get(typeName) ?? typeName.replace(/^Zod/, '').toLowerCase();
};

const objectShape = (schema: IZodLike): Record<string, IZodLike> | null => {
  const { inner } = unwrapSchema(schema);

  return typeNameOf(inner) === ZOD_OBJECT_TYPE && inner._def.shape ? inner._def.shape() : null;
};

const parsedDefaults = (schema: IZodLike): Record<string, unknown> => {
  const parsed = schema.safeParse({});

  return parsed.success && parsed.data && typeof parsed.data === 'object'
    ? (parsed.data as Record<string, unknown>)
    : {};
};

const optionInfo = (name: string, field: IZodLike, defaults: Record<string, unknown>): IRuleOptionInfo => {
  const unwrapped = unwrapSchema(field);
  const defaultValue = defaults[name] ?? unwrapped.defaultValue;
  const description = field.description ?? unwrapped.inner.description;

  return {
    name,
    type: describeSchemaType(field),
    required: unwrapped.required && defaultValue === undefined,
    ...(defaultValue !== undefined ? { defaultValue } : {}),
    ...(description ? { description } : {}),
  };
};

export const describeOptions = (schema: IZodLike | undefined): IRuleOptionInfo[] => {
  if (!schema) {
    return [];
  }

  const shape = objectShape(schema);

  if (!shape) {
    return [];
  }

  const defaults = parsedDefaults(schema);

  return Object.entries(shape).map(([name, field]) => optionInfo(name, field, defaults));
};
