import type { ITextUnit } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY, LINK_ROLES, VAGUE_LINK_TEXTS } from '../constants/index';
import type { TVagueLinkOptions } from '../types/index';
import {
  comparableText,
  countBy,
  displayPath,
  isFollowableDestination,
  primaryTextUnits,
  quoted,
  unique,
  urlKey,
} from '../utils/index';
import { vagueLinkOptionsSchema } from '../validators/index';

const isLink = (unit: ITextUnit): boolean => LINK_ROLES.has(unit.role) && isFollowableDestination(unit.destination);

export const vagueLink = defineRule<TVagueLinkOptions>({
  meta: {
    id: 'content/vague-link',
    category: CONTENT_CATEGORY,
    description: 'Link text should say where it goes, and the same text should not go to different places.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: vagueLinkOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Screen reader users often list links out of context, and "click here" tells them nothing.',
      bad: '<a href="/prices">Click here</a>',
      good: '<a href="/prices">See our prices</a>',
    },
  },
  create(ctx) {
    const vague = new Set([...VAGUE_LINK_TEXTS, ...ctx.options.phrases.map(comparableText)]);

    const reportVague = (unit: ITextUnit): void => {
      ctx.report({
        message: `${quoted(unit.text)} does not say where the link goes`,
        textIds: [unit.id],
        fix: { kind: 'suggestion', text: 'Describe the destination, for example "See clinic opening hours".' },
        data: { text: unit.text, destination: unit.destination ?? null },
      });
    };

    const reportAmbiguous = (text: string, links: ITextUnit[]): void => {
      const destinations = unique(links.map((unit) => urlKey(unit.destination ?? '')));

      if (destinations.length < 2) {
        return;
      }

      ctx.report({
        message: `${quoted(links[0]?.text ?? text)} links to ${destinations.length} different places`,
        textIds: links.map((unit) => unit.id),
        key: text,
        fix: { kind: 'suggestion', text: 'Give each destination its own link text.' },
        data: { text, destinations: destinations.map(displayPath) },
      });
    };

    return {
      siteEnd() {
        const links = primaryTextUnits(ctx.session).filter(isLink);
        const vagueLinks = links.filter((unit) => vague.has(comparableText(unit.text)));

        vagueLinks.forEach(reportVague);

        if (!ctx.options.checkDestinations) {
          return;
        }

        const specific = links.filter((unit) => !vague.has(comparableText(unit.text)));

        for (const [text, group] of countBy(specific, (unit) => comparableText(unit.text))) {
          reportAmbiguous(text, group);
        }
      },
    };
  },
});
