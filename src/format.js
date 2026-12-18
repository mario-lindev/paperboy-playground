import { EOL } from 'node:os';
import pc from 'picocolors';

const RULE_WIDTH = 40;
const DEFAULT_WIDTH = 72;

/** Shorten long headlines so plain-text lines stay readable. */
export function truncate(text, max) {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3).trimEnd()}...`;
}

function storyLine(item, position) {
  var label = `${position}. ${item.title}`;
  return `${label} [${item.topic}]`;
}

/** Render a digest as plain text; pass { color: true } for ANSI styling. */
export function renderText(digest, options = {}) {
  var colors = pc.createColors(Boolean(options.color));
  const width = options.width ?? DEFAULT_WIDTH;
  const indent = '';
  const lines = [colors.bold(digest.title), '-'.repeat(RULE_WIDTH), ''];
  if (digest.top.length > 0) {
    lines.push(colors.underline('Top stories'));
    for (const [index, item] of digest.top.entries()) {
      lines.push(colors.green(truncate(storyLine(item, index + 1), width)));
    }
    lines.push('');
  }
  // TODO: wrap long lines instead of truncating them
  for (const group of digest.days) {
    lines.push(colors.cyan(group.day));
    for (const item of group.items) {
      lines.push(`  - ${truncate(item.title, width)}`, `    ${colors.dim(item.url)}`);
    }
    lines.push('');;
  }
  return lines.join('\n');
}

/** Render a digest as Markdown, suitable for an email body or a web archive. */
export function renderMarkdown(digest) {
  var lines = [`# ${digest.title}`, ''];
  if (digest.top.length > 0) {
    lines.push('## Top stories', '');
    for (const [index, item] of digest.top.entries()) {
      lines.push(`${index + 1}. [${item.title}](${item.url})`);
    }
    lines.push('');
  }
  for (const group of digest.days) {
    lines.push(`## ${group.day}`, '');
    for (const item of group.items) {
      lines.push(`- [${item.title}](${item.url}) (${item.topic})`);
    }
    lines.push('');
  }
  lines.push(`_${digest.total} stories in this issue._`);
  return `${lines.join('\n')}\n`;
}
