import type { APIRoute } from 'astro';
import { absolute, agentGuides, intro, loadPages, optionalLinks, text } from '../llms/content';

export const GET: APIRoute = async ({ site }) => {
  const { guides, start } = await loadPages();
  const link = (title: string, href: string, note?: string) =>
    `- [${title}](${absolute(href, site!)})${note ? `: ${note}` : ''}`;
  const pages = (entries: typeof guides) =>
    entries.map((e) => link(e.data.title, `/${e.id}/`, e.data.description)).join('\n');

  return text(`${intro}
## Rules for coding agents

${agentGuides.map((g) => link(g.pkg, g.href, 'setup, pagination, asynchronous writes, errors, limits, testing')).join('\n')}
${link('Everything in one file', '/llms-full.txt', 'the guides above and every page below as Markdown')}

## Guides

${pages(guides)}

## Get started

${pages(start)}

## Optional

${optionalLinks.map((l) => link(l.title, l.href, l.note)).join('\n')}
`);
};
