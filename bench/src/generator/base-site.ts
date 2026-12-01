import { BRAND_THEMES, DEFAULT_NAV_ORDER, PAGE_IDS, SERVICE_POOL, SERVICES_PER_SITE } from '../constants/index.js';
import type { IPageDraft, ISiteDraft, TPageId, TRandom } from '../types/index.js';
import { pickMany, pickOne } from '../utils/index.js';

const baseCopy = (pageId: TPageId, services: string[]): Record<string, string> => {
  const [first = '', second = '', third = ''] = services;
  const copies: Record<TPageId, Record<string, string>> = {
    home: {
      heading: 'Care close to home',
      intro: 'See a nurse or doctor at a clinic near you.',
      cta: 'See our services',
      news1: `${first} appointments are open for this month.`,
      news2: 'Parking is free for patients after six in the evening.',
      news3: 'Our clinics are open every weekday.',
    },
    services: {
      heading: 'Our services',
      intro: 'Choose the care you need.',
      service1: first,
      service2: second,
      service3: third,
      cta: 'Contact us',
    },
    contact: {
      heading: 'Contact us',
      intro: 'Send us a message and we will reply within two days.',
      submit: 'Send message',
    },
  };
  return copies[pageId];
};

const basePage = (id: TPageId, services: string[]): IPageDraft => ({
  id,
  css: [],
  copy: baseCopy(id, services),
  navOrder: [...DEFAULT_NAV_ORDER],
  extras: [],
  imageAlt: 'A nurse talking with a patient',
  nameFieldLabelled: true,
});

export const createBaseSite = (random: TRandom): ISiteDraft => {
  const theme = pickOne(random, BRAND_THEMES);
  const services = pickMany(random, SERVICE_POOL, SERVICES_PER_SITE);
  const pages = Object.fromEntries(PAGE_IDS.map((id) => [id, basePage(id, services)])) as Record<TPageId, IPageDraft>;
  return { theme, services, pages };
};
