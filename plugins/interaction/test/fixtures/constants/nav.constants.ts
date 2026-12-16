export const NAV_CSS =
  'body { margin: 0; } header { height: 64px; display: flex; align-items: center; gap: 16px; padding: 0 24px; }';

export const STANDARD_HEADER =
  '<header><nav><a href="#home">Home</a> <a href="#pricing">Pricing</a> <a href="#docs">Docs</a></nav></header>';

export const SHIFTED_HEADER = `<div style="height:40px">Banner</div>${STANDARD_HEADER}`;

export const REORDERED_HEADER =
  '<header><nav><a href="#docs">Docs</a> <a href="#home">Home</a> <a href="#pricing">Pricing</a></nav></header>';

export const PAGE_BODY = '<main><h1>Content</h1><p>Body text</p></main>';
