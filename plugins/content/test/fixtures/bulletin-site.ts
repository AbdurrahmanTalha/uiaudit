const navigation = (label: string): string =>
  `<nav><a href="dashboard.html">Dashboard</a> <a href="bulletins.html">${label}</a> <a href="help.html">Help</a></nav>`;

const page = (title: string, body: string, navLabel: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${navigation(navLabel)}<main>${body}</main></body></html>`;

export const BULLETIN_SITE = {
  dashboard: page('Dashboard', '<h1>Dashboard</h1><p>Check the OB before your shift starts.</p>', 'Bulletins'),
  bulletins: page('Operation Bulletins', '<h1>Operation Bulletins</h1><p>Read every update carefully.</p>', 'Bulletins'),
  help: page('Help', '<h1>Help</h1><p>Each Operation Bulletin (OB) lists the changes for your team.</p>', 'Bulletins'),
};

export const CONSISTENT_BULLETIN_SITE = {
  dashboard: page('Dashboard', '<h1>Dashboard</h1><p>Check the Operation Bulletin (OB) before your shift starts. The OB changes daily.</p>', 'Operation Bulletins'),
  bulletins: page('Operation Bulletins', '<h1>Operation Bulletins</h1><p>Read every update carefully.</p>', 'Operation Bulletins'),
  help: page('Help', '<h1>Help</h1><p>Each Operation Bulletin lists the changes for your team.</p>', 'Operation Bulletins'),
};
