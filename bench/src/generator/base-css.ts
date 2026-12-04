import type { IBrandTheme } from '../types/index.js';

export const baseCss = (theme: IBrandTheme): string => `
* { box-sizing: border-box; }
body { margin: 0; font-family: ${theme.font}; font-size: 16px; line-height: 24px; color: #1f2937; background: #ffffff; }
h1 { margin: 0 0 16px; font-size: 32px; line-height: 40px; }
h2 { margin: 0 0 8px; font-size: 24px; line-height: 32px; }
p { margin: 0 0 16px; }
a { color: ${theme.brand}; }
.site-header { display: flex; align-items: center; justify-content: space-between; height: 64px; padding: 0 32px; border-bottom: 1px solid #e5e7eb; }
.logo { font-weight: 700; font-size: 20px; color: #111827; text-decoration: none; }
.site-nav { display: flex; gap: 24px; }
.site-nav a { color: #374151; text-decoration: none; }
main { max-width: 960px; margin: 0 auto; padding: 32px; }
.btn { display: inline-block; height: 40px; padding: 8px 24px; border: 0; border-radius: 8px; font-family: inherit; font-size: 16px; line-height: 24px; font-weight: 600; cursor: pointer; text-decoration: none; }
.btn-primary { background: ${theme.brand}; color: #ffffff; }
.btn-primary:hover { background: ${theme.brandHover}; }
.btn-secondary { background: #f3f4f6; color: #111827; }
.btn-secondary:hover { background: #e5e7eb; }
.btn:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
.card-list { display: flex; flex-direction: column; }
.card { padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px; }
.card-list > .card + .card { margin-top: 16px; }
.hero-image { display: block; width: 320px; height: 160px; margin-bottom: 24px; border-radius: 8px; }
.field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
.field input, .field textarea { padding: 8px; border: 1px solid #d1d5db; border-radius: 8px; font-family: inherit; font-size: 16px; }
.site-footer { padding: 32px; color: #4b5563; border-top: 1px solid #e5e7eb; }
`;
