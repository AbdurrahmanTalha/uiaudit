import type { IPluginDefinition, IRuleDefinition, ITextUnit, IUINode } from '@uiaudit/core';
import type { z } from 'zod';
import { longTextOptionsSchema } from './validators/index';

const emptyButtonRule: IRuleDefinition = {
  meta: {
    id: 'test/empty-button',
    category: 'communicational',
    description: 'Buttons have visible text',
    defaultSeverity: 'error',
    scope: 'node',
    docs: {
      why: 'A button without text does not say what it does.',
      good: '<button>Save</button>',
      bad: '<button></button>',
    },
  },
  create(ctx) {
    return {
      node(node: IUINode) {
        if (node.tag === 'button' && node.text.trim().length === 0) {
          ctx.report({ message: 'Button has no text', nodeIds: [node.id] });
        }
      },
    };
  },
};

const longTextRule: IRuleDefinition<z.infer<typeof longTextOptionsSchema>> = {
  meta: {
    id: 'test/long-text',
    category: 'content',
    description: 'Paragraphs stay short',
    defaultSeverity: 'warning',
    scope: 'text',
    options: longTextOptionsSchema,
    docs: { why: 'Short text gets read.' },
  },
  create(ctx) {
    return {
      text(unit: ITextUnit) {
        const words = unit.text.split(/\s+/).filter(Boolean).length;

        if (unit.role === 'body' && words > ctx.options.maxWords) {
          ctx.report({ message: `Text has ${words} words`, textIds: [unit.id] });
        }
      },
    };
  },
};

const imageAltRule: IRuleDefinition = {
  meta: {
    id: 'test/img-alt',
    category: 'accessibility',
    description: 'Images have an alt attribute',
    defaultSeverity: 'warning',
    scope: 'node',
    fixable: 'html',
    docs: { why: 'Screen readers need alt text.' },
  },
  create(ctx) {
    return {
      node(node: IUINode) {
        if (node.tag !== 'img' || node.attrs.alt !== undefined) {
          return;
        }

        const selector = node.attrs.id ? `#${node.attrs.id}` : node.selector;

        ctx.report({
          message: 'Image has no alt attribute',
          nodeIds: [node.id],
          fix: { kind: 'html', text: 'Add alt=""', patch: { selector, op: 'set-attr', name: 'alt', value: '' } },
        });
      },
    };
  },
};

const testPlugin: IPluginDefinition = {
  name: 'test',
  apiVersion: 1,
  prefixes: ['test'],
  rules: [emptyButtonRule, longTextRule, imageAltRule],
  presets: {
    recommended: { rules: { 'test/empty-button': 'error', 'test/long-text': 'warn', 'test/img-alt': 'warn' } },
  },
};

export default testPlugin;
