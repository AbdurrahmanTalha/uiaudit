import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { defineFormatter, type IBox, type IFormatterContext, type IIssue, type ILintResult } from '@uiaudit/core';
import { HTML_REPORT_FILENAME, HTML_REPORT_STYLES, HTML_SEVERITY_COLORS } from '../constants/index';
import type { IEmbeddedImage, IImageSize, IIssueGroup } from '../types/index';
import {
  embedImage,
  escapeHtml,
  groupIssues,
  issueCountText,
  issueDetail,
  nonEmptyGroups,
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

const issueBoxes = (issue: IIssue, number: number, size: IImageSize | null): string[] =>
  issue.location.boxes.map(
    (box) =>
      `<div class="box" style="${severityStyle(issue)};${boxPosition(box, size)}" title="${escapeHtml(
        `${number}. ${issue.message}`,
      )}"><span>${number}</span></div>`,
  );

const screenshotFigure = (image: IEmbeddedImage | null, issues: IIssue[]): string => {
  if (!image) {
    return '';
  }

  const boxes = issues.flatMap((issue, index) => issueBoxes(issue, index + 1, image.size));
  const sizing = image.size ? '' : ' fixed';

  return `<div class="shot${sizing}"><img src="${image.dataUri}" alt="Screenshot">${boxes.join('')}</div>`;
};

const rewriteHtml = (issue: IIssue): string =>
  issue.rewrite
    ? `<div class="detail rewrite"><del>${escapeHtml(issue.rewrite.before)}</del> → <ins>${escapeHtml(issue.rewrite.after)}</ins></div>`
    : '';

const issueItem = (issue: IIssue, number: number): string => {
  const detail = issueDetail(issue);

  return [
    `<li style="${severityStyle(issue)}">`,
    `<span class="num">${number}</span>`,
    '<div>',
    `<div><strong>${escapeHtml(issue.severity)}</strong> ${escapeHtml(issue.message)} <span class="rule">${escapeHtml(issue.ruleId)}</span></div>`,
    rewriteHtml(issue),
    detail && !issue.rewrite ? `<div class="detail">${escapeHtml(detail)}</div>` : '',
    issue.why ? `<div class="detail">${escapeHtml(issue.why)}</div>` : '',
    '</div>',
    '</li>',
  ].join('');
};

const groupSection = (group: IIssueGroup, searchDirs: string[]): string => {
  const image = group.page ? embedImage(group.page.screenshot, searchDirs) : null;
  const title = group.page?.title ? `<p class="meta">${escapeHtml(group.page.title)}</p>` : '';

  return [
    '<section>',
    `<h2>${escapeHtml(group.label)}</h2>`,
    title,
    screenshotFigure(image, group.issues),
    `<ol class="issues">${group.issues.map((issue, index) => issueItem(issue, index + 1)).join('')}</ol>`,
    '</section>',
  ].join('\n');
};

const headline = (result: ILintResult): string =>
  result.issues.length === 0 ? 'No issues' : issueCountText(result.issues);

export const renderHtml = (result: ILintResult, ctx: IFormatterContext): string => {
  const searchDirs = [ctx.cwd, ...(ctx.outDir ? [resolve(ctx.cwd, ctx.outDir)] : [])];
  const groups = nonEmptyGroups(groupIssues(result, ctx.cwd));

  const body = groups.length
    ? groups.map((group) => groupSection(group, searchDirs)).join('\n')
    : '<p class="clean">No issues found.</p>';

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
