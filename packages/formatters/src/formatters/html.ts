import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { defineFormatter, type IBox, type IFormatterContext, type IIssue, type ILintResult } from '@uiaudit/core';
import {
  CAPTURE_FAILED_TEXT,
  HTML_REPORT_FILENAME,
  HTML_REPORT_STYLES,
  HTML_SEVERITY_COLORS,
} from '../constants/index';
import type { IEmbeddedImage, IImageSize, IIssueGroup, INumberedIssue, IPlacedMarker } from '../types/index';
import {
  embedImage,
  escapeHtml,
  groupIssues,
  hasCaptureFailures,
  issueCountText,
  issueDetail,
  issueDocsUrl,
  nonEmptyGroups,
  placeMarkers,
  relativeToCwd,
  runFacts,
} from '../utils/index';

const severityStyle = (issue: IIssue): string =>
  `--sev: ${HTML_SEVERITY_COLORS[issue.severity] ?? HTML_SEVERITY_COLORS.info}`;

const percent = (value: number, total: number): string => `${((value / total) * 100).toFixed(4)}%`;

const boxPosition = (box: IBox, size: IImageSize | null): string =>
  size
    ? `left:${percent(box.x, size.width)};top:${percent(box.y, size.height)};width:${percent(box.w, size.width)};height:${percent(box.h, size.height)}`
    : `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;

const issueAnchor = (groupNumber: number, issueNumber: number): string => `issue-${groupNumber}-${issueNumber}`;

const pinLink = ({ issue, number }: INumberedIssue, groupNumber: number): string =>
  `<a class="pin" href="#${issueAnchor(groupNumber, number)}" style="${severityStyle(issue)}" title="${escapeHtml(
    `${number}. ${issue.message}`,
  )}">${number}</a>`;

const markerBox = (marker: IPlacedMarker, size: IImageSize | null): string =>
  marker.issues
    .slice(0, 1)
    .map(({ issue }) => `<div class="box" style="${severityStyle(issue)};${boxPosition(marker.box, size)}"></div>`)
    .join('');

const markerPins = (marker: IPlacedMarker, size: IImageSize | null, groupNumber: number): string => {
  const side = marker.pins.x < marker.box.x ? ' outside' : '';
  const pins = marker.issues.map((entry) => pinLink(entry, groupNumber)).join('');

  return `<div class="pins${side}" style="${boxPosition(marker.pins, size)}">${pins}</div>`;
};

const screenshotFigure = (image: IEmbeddedImage | null, issues: IIssue[], groupNumber: number): string => {
  if (!image) {
    return '';
  }

  const markers = placeMarkers(issues);
  const boxes = markers.map((marker) => markerBox(marker, image.size));
  const pins = markers.map((marker) => markerPins(marker, image.size, groupNumber));
  const sizing = image.size ? '' : ' fixed';

  return `<div class="shot${sizing}"><img src="${image.dataUri}" alt="Screenshot">${[...boxes, ...pins].join('')}</div>`;
};

const rewriteHtml = (issue: IIssue): string =>
  issue.rewrite
    ? `<div class="detail rewrite"><del>${escapeHtml(issue.rewrite.before)}</del> → <ins>${escapeHtml(issue.rewrite.after)}</ins></div>`
    : '';

const learnMoreLink = (docsUrl: string | null): string =>
  docsUrl
    ? `<div class="detail"><a class="learn" href="${escapeHtml(docsUrl)}" target="_blank" rel="noreferrer">Learn more</a></div>`
    : '';

const issueItem = (issue: IIssue, number: number, groupNumber: number, docsUrl: string | null): string => {
  const detail = issueDetail(issue);

  return [
    `<li id="${issueAnchor(groupNumber, number)}" style="${severityStyle(issue)}">`,
    `<span class="num">${number}</span>`,
    '<div>',
    `<div><strong>${escapeHtml(issue.severity)}</strong> ${escapeHtml(issue.message)} <span class="rule">${escapeHtml(issue.ruleId)}</span></div>`,
    rewriteHtml(issue),
    detail && !issue.rewrite ? `<div class="detail">${escapeHtml(detail)}</div>` : '',
    issue.why ? `<div class="detail">${escapeHtml(issue.why)}</div>` : '',
    learnMoreLink(docsUrl),
    '</div>',
    '</li>',
  ].join('');
};

const groupSection = (group: IIssueGroup, groupNumber: number, result: ILintResult, searchDirs: string[]): string => {
  const image = group.page ? embedImage(group.page.screenshot, searchDirs) : null;
  const title = group.page?.title ? `<p class="meta">${escapeHtml(group.page.title)}</p>` : '';

  return [
    '<section>',
    `<h2>${escapeHtml(group.label)}</h2>`,
    title,
    screenshotFigure(image, group.issues, groupNumber),
    `<ol class="issues">${group.issues.map((issue, index) => issueItem(issue, index + 1, groupNumber, issueDocsUrl(issue, result))).join('')}</ol>`,
    '</section>',
  ].join('\n');
};

const headline = (result: ILintResult): string => {
  const failure = hasCaptureFailures(result) ? [CAPTURE_FAILED_TEXT] : [];
  const issues = result.issues.length > 0 ? [issueCountText(result.issues)] : [];
  const parts = [...issues, ...failure];

  return parts.length > 0 ? parts.join(' · ') : 'No issues';
};

const noticeList = (result: ILintResult): string =>
  result.notices.map((notice) => `<p class="meta">${escapeHtml(notice)}</p>`).join('\n');

export const renderHtml = (result: ILintResult, ctx: IFormatterContext): string => {
  const searchDirs = [ctx.cwd, ...(ctx.outDir ? [resolve(ctx.cwd, ctx.outDir)] : [])];
  const groups = nonEmptyGroups(groupIssues(result, ctx.cwd));

  const body = groups.length
    ? groups.map((group, index) => groupSection(group, index + 1, result, searchDirs)).join('\n')
    : `<p class="clean">${hasCaptureFailures(result) ? CAPTURE_FAILED_TEXT : 'No issues found'}.</p>`;

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>uiaudit report</title>',
    `<style>${HTML_REPORT_STYLES}</style>`,
    '</head>',
    '<body>',
    '<main>',
    '<h1>uiaudit report</h1>',
    `<p class="summary">${escapeHtml([headline(result), ...runFacts(result)].join(' · '))}</p>`,
    noticeList(result),
    body,
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
};

const writeReport = async (html: string, ctx: IFormatterContext, outDir: string): Promise<string> => {
  const dir = resolve(ctx.cwd, outDir);

  await mkdir(dir, { recursive: true });

  const path = join(dir, HTML_REPORT_FILENAME);

  await writeFile(path, html, 'utf8');

  return `HTML report written to ${relativeToCwd(path, ctx.cwd)}`;
};

export const html = defineFormatter({
  id: 'html',
  format: (result, ctx) => {
    const page = renderHtml(result, ctx);

    return ctx.outDir ? writeReport(page, ctx, ctx.outDir) : page;
  },
});
