import { NAV_LABELS } from '../constants/index.js';
import type { IPageDraft, ISiteDraft, TPageId } from '../types/index.js';
import { baseCss } from './base-css.js';

const HERO_IMAGE_SOURCE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160'%3E%3Crect width='320' height='160' fill='%23dbeafe'/%3E%3C/svg%3E";

const PAGE_TITLES: Record<TPageId, string> = { home: 'Care close to home', services: 'Our services', contact: 'Contact us' };

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const navLink = (pageId: TPageId): string => `<a href="${pageId}.html">${NAV_LABELS[pageId]}</a>`;

const header = (site: ISiteDraft, page: IPageDraft): string => `
  <header class="site-header">
    <a class="logo" href="home.html">${escapeHtml(site.theme.name)}</a>
    <nav class="site-nav" aria-label="Main">${page.navOrder.map(navLink).join('')}</nav>
  </header>`;

const extraParagraph = (page: IPageDraft): string => page.extras.map((html) => `<p class="extra">${html}</p>`).join('\n    ');

const heroImage = (page: IPageDraft): string =>
  page.imageAlt === null
    ? `<img class="hero-image" src="${HERO_IMAGE_SOURCE}">`
    : `<img class="hero-image" src="${HERO_IMAGE_SOURCE}" alt="${escapeHtml(page.imageAlt)}">`;

const homeMain = (page: IPageDraft): string => `
    <h1>${escapeHtml(page.copy.heading ?? '')}</h1>
    ${heroImage(page)}
    <p class="lead">${escapeHtml(page.copy.intro ?? '')}</p>
    <p><a id="cta" class="btn btn-primary" href="services.html">${escapeHtml(page.copy.cta ?? '')}</a></p>
    <section id="news">
      <h2>Latest news</h2>
      <div class="card-list">
        <div class="card"><p>${escapeHtml(page.copy.news1 ?? '')}</p></div>
        <div class="card"><p>${escapeHtml(page.copy.news2 ?? '')}</p></div>
        <div class="card"><p>${escapeHtml(page.copy.news3 ?? '')}</p></div>
      </div>
      ${extraParagraph(page)}
    </section>`;

const serviceCard = (name: string): string => `
        <div class="card service-card">
          <h2>${escapeHtml(name)}</h2>
          <p>Short visits with friendly staff.</p>
          <button class="btn btn-secondary" type="button">Book ${escapeHtml(name.toLowerCase())}</button>
        </div>`;

const servicesMain = (page: IPageDraft): string => `
    <h1>${escapeHtml(page.copy.heading ?? '')}</h1>
    <p class="lead">${escapeHtml(page.copy.intro ?? '')}</p>
    <div class="card-list">${[page.copy.service1, page.copy.service2, page.copy.service3].map((name) => serviceCard(name ?? '')).join('')}
    </div>
    ${extraParagraph(page)}
    <p class="cta-row"><a class="btn btn-primary contact-cta" href="contact.html">${escapeHtml(page.copy.cta ?? '')}</a></p>`;

const nameField = (page: IPageDraft): string =>
  page.nameFieldLabelled
    ? '<div class="field"><label for="name">Your name</label><input id="name" name="name" type="text"></div>'
    : '<div class="field"><input id="name" name="name" type="text" placeholder="Your name"></div>';

const contactMain = (page: IPageDraft): string => `
    <h1>${escapeHtml(page.copy.heading ?? '')}</h1>
    <p class="lead">${escapeHtml(page.copy.intro ?? '')}</p>
    ${extraParagraph(page)}
    <form>
      ${nameField(page)}
      <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email"></div>
      <div class="field"><label for="message">Message</label><textarea id="message" name="message" rows="4"></textarea></div>
      <button class="btn btn-primary" type="submit">${escapeHtml(page.copy.submit ?? '')}</button>
    </form>`;

const MAIN_RENDERERS: Record<TPageId, (page: IPageDraft) => string> = {
  home: homeMain,
  services: servicesMain,
  contact: contactMain,
};

export const renderPage = (site: ISiteDraft, page: IPageDraft): string => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(PAGE_TITLES[page.id])} - ${escapeHtml(site.theme.name)}</title>
  <style>${baseCss(site.theme)}${page.css.join('\n')}</style>
</head>
<body>${header(site, page)}
  <main>${MAIN_RENDERERS[page.id](page)}
  </main>
  <footer class="site-footer">${escapeHtml(site.theme.name)}, 1 High Street</footer>
</body>
</html>
`;
