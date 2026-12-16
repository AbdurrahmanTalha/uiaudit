import { PAGE_IDS } from '../constants/index';
import type { IFaultDefinition, ISiteDraft, TPageId } from '../types/index';
import { nudgeHex } from '../utils/index';

const addCss = (site: ISiteDraft, pageId: TPageId, css: string): void => {
  site.pages[pageId].css.push(css);
};

const addExtra = (site: ISiteDraft, pageId: TPageId, html: string): void => {
  site.pages[pageId].extras.push(html);
};

const allPages = (): TPageId[] => [...PAGE_IDS];

const physicalFaults: IFaultDefinition[] = [
  {
    id: 'button-drift',
    category: 'physical',
    ruleIds: ['component/drift'],
    pages: ['services', 'contact'],
    slot: 'btn-primary-shape',
    apply: (site, pageId) => addCss(site, pageId, '.btn-primary { padding: 16px 32px; border-radius: 2px; }'),
  },
  {
    id: 'off-scale-gap',
    category: 'physical',
    ruleIds: ['spacing/off-scale', 'layout/sibling-spacing'],
    pages: ['home', 'services'],
    slot: 'card-gap',
    apply: (site, pageId) => addCss(site, pageId, '.card-list > .card + .card { margin-top: 13px; }'),
  },
  {
    id: 'uneven-sibling-gap',
    category: 'physical',
    ruleIds: ['layout/sibling-spacing'],
    pages: ['home', 'services'],
    slot: 'card-gap',
    apply: (site, pageId) => addCss(site, pageId, '.card-list > .card:nth-child(3) { margin-top: 40px; }'),
  },
  {
    id: 'near-duplicate-colour',
    category: 'physical',
    ruleIds: ['color/near-duplicate'],
    pages: allPages(),
    slot: 'lead-colour',
    apply: (site, pageId) => addCss(site, pageId, `.lead { color: ${nudgeHex('#1f2937', 3)}; }`),
  },
  {
    id: 'near-alignment',
    category: 'physical',
    ruleIds: ['layout/near-alignment', 'spacing/off-scale'],
    pages: allPages(),
    slot: 'lead-offset',
    apply: (site, pageId) => addCss(site, pageId, '.lead { margin-left: 3px; }'),
  },
];

const communicationalFaults: IFaultDefinition[] = [
  {
    id: 'missing-focus',
    category: 'communicational',
    ruleIds: ['state/missing-focus'],
    pages: allPages(),
    slot: 'btn-focus',
    apply: (site, pageId) =>
      addCss(site, pageId, '.btn:focus, .btn:focus-visible { outline: none; box-shadow: none; }'),
  },
  {
    id: 'nav-reordered',
    category: 'communicational',
    ruleIds: ['nav/position-shift'],
    pages: ['services', 'contact'],
    slot: 'nav-order',
    apply: (site, pageId) => {
      site.pages[pageId].navOrder.reverse();
    },
  },
  {
    id: 'missing-pointer',
    category: 'communicational',
    ruleIds: ['affordance/cursor'],
    pages: allPages(),
    slot: 'btn-cursor',
    apply: (site, pageId) => addCss(site, pageId, '.btn { cursor: default; }'),
  },
  {
    id: 'dead-hover',
    category: 'communicational',
    ruleIds: ['state/inconsistent-hover'],
    pages: allPages(),
    slot: 'btn-hover',
    apply: (site, pageId) => addCss(site, pageId, `.btn-primary:hover { background: ${site.theme.brand}; }`),
  },
  {
    id: 'competing-actions',
    category: 'communicational',
    ruleIds: ['page/primary-action'],
    pages: ['home'],
    slot: 'home-actions',
    apply: (site, pageId) =>
      addExtra(
        site,
        pageId,
        '<a class="btn btn-primary" href="contact.html">Call us</a> <a class="btn btn-primary" href="contact.html">Email us</a>',
      ),
  },
];

const contentFaults: IFaultDefinition[] = [
  {
    id: 'term-variants',
    category: 'content',
    ruleIds: ['content/term-variants', 'content/undefined-abbreviation', 'content/action-label-drift'],
    pages: ['home'],
    slot: 'bulletin',
    siteWide: true,
    apply: (site) => {
      addExtra(site, 'home', 'Read the <a href="contact.html#bulletin">Patient bulletin</a> for opening changes.');
      addExtra(site, 'services', 'Prices are listed in the <a href="contact.html#bulletin">Bulletin</a>.');
      addExtra(site, 'contact', '<span id="bulletin">The PB is sent every month.</span>');
    },
  },
  {
    id: 'vague-link',
    category: 'content',
    ruleIds: ['content/vague-link'],
    pages: ['home', 'services'],
    slot: 'vague-link',
    apply: (site, pageId) => addExtra(site, pageId, 'For opening hours <a href="contact.html">click here</a>.'),
  },
  {
    id: 'long-button',
    category: 'content',
    ruleIds: ['content/length'],
    pages: ['contact'],
    slot: 'submit-label',
    apply: (site, pageId) => {
      site.pages[pageId].copy.submit = 'Send your message to our friendly clinic team today';
    },
  },
  {
    id: 'placeholder-label',
    category: 'content',
    ruleIds: ['content/placeholder-label', 'a11y/label'],
    pages: ['contact'],
    slot: 'name-field',
    apply: (site, pageId) => {
      site.pages[pageId].nameFieldLabelled = false;
    },
  },
  {
    id: 'undefined-abbreviation',
    category: 'content',
    ruleIds: ['content/undefined-abbreviation'],
    pages: allPages(),
    slot: 'abbreviation',
    apply: (site, pageId) => addExtra(site, pageId, 'Bring your EHIC card to every visit.'),
  },
  {
    id: 'non-inclusive',
    category: 'content',
    ruleIds: ['content/inclusive'],
    pages: allPages(),
    slot: 'inclusive',
    apply: (site, pageId) => addExtra(site, pageId, 'Hey guys, our staff will walk you through every step.'),
  },
];

const accessibilityFaults: IFaultDefinition[] = [
  {
    id: 'missing-alt',
    category: 'accessibility',
    ruleIds: ['a11y/image-alt'],
    pages: ['home'],
    slot: 'hero-alt',
    apply: (site, pageId) => {
      site.pages[pageId].imageAlt = null;
    },
  },
  {
    id: 'low-contrast',
    category: 'accessibility',
    ruleIds: ['a11y/color-contrast'],
    pages: allPages(),
    slot: 'lead-colour',
    apply: (site, pageId) => addCss(site, pageId, '.lead { color: #c4c8ce; }'),
  },
  {
    id: 'empty-button',
    category: 'accessibility',
    ruleIds: ['a11y/button-name'],
    pages: ['services'],
    slot: 'empty-button',
    apply: (site, pageId) => addExtra(site, pageId, '<button class="btn btn-secondary" type="button"></button>'),
  },
];

export const faultCatalog = (): IFaultDefinition[] => [
  ...physicalFaults,
  ...communicationalFaults,
  ...contentFaults,
  ...accessibilityFaults,
];
