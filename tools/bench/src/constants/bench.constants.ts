import type { IBenchOptions, IBrandTheme, TPageId } from '../types/index';

export const PAGE_IDS: readonly TPageId[] = ['home', 'services', 'contact'];

export const DEFAULT_NAV_ORDER: readonly TPageId[] = ['home', 'services', 'contact'];

export const NAV_LABELS: Record<TPageId, string> = { home: 'Home', services: 'Services', contact: 'Contact' };

export const BRAND_THEMES: readonly IBrandTheme[] = [
  { name: 'Northwind Clinic', brand: '#2563eb', brandHover: '#1d4ed8', font: 'Arial, Helvetica, sans-serif' },
  { name: 'Harbour Dental', brand: '#047857', brandHover: '#065f46', font: 'Verdana, Geneva, sans-serif' },
  { name: 'Maple Physio', brand: '#b91c1c', brandHover: '#991b1b', font: 'Georgia, serif' },
  { name: 'Brookside Vets', brand: '#6d28d9', brandHover: '#5b21b6', font: 'Tahoma, sans-serif' },
];

export const SERVICE_POOL: readonly string[] = [
  'Health check',
  'Eye test',
  'Hearing test',
  'Travel vaccines',
  'Blood test',
  'Flu jab',
  'Physiotherapy',
  'Skin check',
];

export const SERVICES_PER_SITE = 3;

export const DEFAULT_BENCH_OPTIONS: IBenchOptions = {
  seed: 20261201,
  cases: 60,
  faultsPerCase: 3,
  cleanEvery: 5,
  outDir: '.bench-cases',
};

export const BENCH_VIEWPORTS = ['desktop'] as const;

export const SITE_PAGE_ID = 'site';

export const SAMPLE_LIMIT = 15;

export const RESULTS_DIRECTORY = 'results';

export const RESULTS_JSON_FILE = 'latest.json';

export const RESULTS_MARKDOWN_FILE = 'latest.md';

export const HERO_IMAGE_SOURCE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160'%3E%3Crect width='320' height='160' fill='%23dbeafe'/%3E%3C/svg%3E";

export const PAGE_TITLES: Record<TPageId, string> = {
  home: 'Care close to home',
  services: 'Our services',
  contact: 'Contact us',
};
