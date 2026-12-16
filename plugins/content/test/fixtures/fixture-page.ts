export const fixturePage = (title: string, body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

export const bulletinNavigation = (label: string): string =>
  `<nav><a href="dashboard.html">Dashboard</a> <a href="bulletins.html">${label}</a> <a href="help.html">Help</a></nav>`;

export const bulletinPage = (title: string, main: string, navLabel: string): string =>
  fixturePage(title, `${bulletinNavigation(navLabel)}<main>${main}</main>`);
