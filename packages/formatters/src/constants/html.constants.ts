export const HTML_REPORT_FILENAME = 'report.html';

export const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export const PNG_SIGNATURE = '89504e470d0a1a0a';
export const PNG_WIDTH_OFFSET = 16;
export const PNG_HEIGHT_OFFSET = 20;
export const PNG_MIN_HEADER_BYTES = 24;

export const HTML_SEVERITY_COLORS: Record<string, string> = {
  error: '#d92d20',
  warning: '#dc6803',
  info: '#1570ef',
};

export const HTML_REPORT_STYLES = `
:root { color-scheme: light dark; --bg: #ffffff; --fg: #101828; --muted: #667085; --line: #e4e7ec; --card: #f9fafb; }
@media (prefers-color-scheme: dark) { :root { --bg: #0c111d; --fg: #f5f5f6; --muted: #94969c; --line: #1f242f; --card: #161b26; } }
* { box-sizing: border-box; }
body { margin: 0; padding: 24px 16px 64px; background: var(--bg); color: var(--fg); font: 14px/1.5 system-ui, -apple-system, Segoe UI, sans-serif; }
main { max-width: 1200px; margin: 0 auto; }
h1 { font-size: 22px; margin: 0 0 4px; }
h2 { font-size: 17px; margin: 40px 0 8px; word-break: break-all; }
.summary, .meta { color: var(--muted); margin: 0 0 16px; }
.shot { position: relative; display: inline-block; max-width: 100%; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.shot img { display: block; max-width: 100%; height: auto; }
.shot.fixed { overflow: auto; }
.shot.fixed img { max-width: none; }
.box { position: absolute; border: 2px solid var(--sev); background: color-mix(in srgb, var(--sev) 12%, transparent); }
.pins { position: absolute; display: flex; gap: 2px; pointer-events: none; }
.pins.outside { justify-content: flex-end; padding-right: 2px; }
.pin { flex: none; height: 20px; min-width: 20px; padding: 0 5px; border-radius: 3px; background: var(--sev); color: #fff; font: 600 12px/20px system-ui, sans-serif; text-align: center; text-decoration: none; pointer-events: auto; }
ol.issues li:target { outline: 2px solid var(--sev); }
ol.issues { padding: 0; list-style: none; margin: 16px 0 0; }
ol.issues li { display: grid; grid-template-columns: 32px 1fr; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-left: 4px solid var(--sev); border-radius: 6px; background: var(--card); margin-bottom: 8px; }
.num { font-weight: 600; color: var(--sev); }
.rule { color: var(--muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.detail { color: var(--muted); margin-top: 2px; overflow-wrap: anywhere; }
.learn { color: inherit; text-decoration: underline; }
.rewrite del { color: #d92d20; }
.rewrite ins { color: #079455; text-decoration: none; }
.clean { padding: 16px; border: 1px solid var(--line); border-radius: 6px; background: var(--card); }
`;
