import { ACTION_VALUE_KEYWORD, ACTION_VERBS, HIDDEN_ACTION_VALUE, VALUE_ACTION_VERBS } from '../constants/index';
import type { IParsedAction, TActionVerb } from '../types/index';
import { unquote } from '../utils/index';

const isTopLevelAt = (text: string, position: number): boolean => {
  let quote: string | null = null;
  let depth = 0;

  for (let index = 0; index < position; index++) {
    const character = text[index];

    if (quote) {
      if (character === quote) {
        quote = null;
      }
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '[' || character === '(') {
      depth++;
    } else if (character === ']' || character === ')') {
      depth--;
    }
  }

  return quote === null && depth === 0;
};

export const splitTargetAndValue = (rest: string): { target: string; value: string } | null => {
  let position = rest.indexOf(ACTION_VALUE_KEYWORD);

  while (position !== -1) {
    if (isTopLevelAt(rest, position)) {
      return {
        target: rest.slice(0, position).trim(),
        value: unquote(rest.slice(position + ACTION_VALUE_KEYWORD.length)),
      };
    }

    position = rest.indexOf(ACTION_VALUE_KEYWORD, position + 1);
  }

  return null;
};

const isVerb = (word: string): word is TActionVerb => ACTION_VERBS.includes(word);

const splitVerb = (raw: string): { firstWord: string; verb: string; rest: string } => {
  const [firstWord = '', ...restWords] = raw.trim().split(/\s+/);

  return { firstWord, verb: firstWord.toLowerCase(), rest: restWords.join(' ') };
};

export const hideFillValue = (raw: string): string => {
  const { firstWord, verb, rest } = splitVerb(raw);

  if (isVerb(verb) && verb !== 'fill') {
    return raw;
  }

  const target = splitTargetAndValue(rest)?.target ?? rest.split(ACTION_VALUE_KEYWORD)[0];

  return target === rest ? raw : `${firstWord} ${target}${ACTION_VALUE_KEYWORD}${HIDDEN_ACTION_VALUE}`;
};

export const redactFillValue = (message: string, raw: string): string => {
  const { verb, rest } = splitVerb(raw);
  const value = verb === 'fill' ? splitTargetAndValue(rest)?.value : undefined;

  return value
    ? [value, JSON.stringify(value).slice(1, -1)].reduce(
        (text, secret) => text.replaceAll(secret, HIDDEN_ACTION_VALUE),
        message,
      )
    : message;
};

export const parseAction = (raw: string): IParsedAction => {
  const trimmed = raw.trim();
  const { firstWord, verb, rest } = splitVerb(raw);

  if (!isVerb(verb)) {
    throw new Error(`Unknown action '${firstWord}' in "${hideFillValue(raw)}"`);
  }

  if (!rest && verb !== 'wait') {
    throw new Error(`Action "${raw}" needs a target`);
  }

  if (VALUE_ACTION_VERBS.includes(verb)) {
    const split = splitTargetAndValue(rest);

    if (!split) {
      throw new Error(`Action "${hideFillValue(raw)}" needs a value, like "${verb} label=Email with you@example.com"`);
    }

    return { verb, raw: trimmed, target: split.target, value: split.value };
  }

  if (verb === 'press' || verb === 'wait' || verb === 'goto') {
    return { verb, raw: trimmed, value: unquote(rest) };
  }

  return { verb, raw: trimmed, target: rest };
};
