// Content for /llms.txt (an index, https://llmstxt.org) and /llms-full.txt (the
// same pages in full). Both are built from the docs collection and the AGENTS.md
// each SDK package ships, so there is no second copy to keep in sync.
import { getCollection, type CollectionEntry } from 'astro:content';
import trendyolAgents from '../../../sdks/trendyol/AGENTS.md?raw';
import hepsiburadaAgents from '../../../sdks/hepsiburada/AGENTS.md?raw';
import n11Agents from '../../../sdks/n11/AGENTS.md?raw';

const REPO = 'https://github.com/zanaat-dev/lonca';

export const intro = `# Lonca

> Type-safe TypeScript SDKs for the Turkish e-commerce marketplaces Trendyol, Hepsiburada and n11. Unofficial, MIT-licensed, Node.js 22 or newer.

Install the marketplace package you need together with \`@lonca/core\`, for example \`npm install @lonca/trendyol @lonca/core\`. Each SDK package ships an \`AGENTS.md\` with the rules that prevent the common mistakes; read it before writing code.
`;

export const agentGuides = [
  { pkg: '@lonca/trendyol', dir: 'sdks/trendyol', text: trendyolAgents },
  { pkg: '@lonca/hepsiburada', dir: 'sdks/hepsiburada', text: hepsiburadaAgents },
  { pkg: '@lonca/n11', dir: 'sdks/n11', text: n11Agents },
].map((g) => ({
  ...g,
  href: `https://raw.githubusercontent.com/zanaat-dev/lonca/main/${g.dir}/AGENTS.md`,
}));

export const optionalLinks = [
  { title: 'API reference', href: '/api/readme/', note: 'every exported function, class and type' },
  {
    title: 'OpenAPI specs',
    href: `${REPO}/tree/main/specs`,
    note: 'per-service OpenAPI documents',
  },
  { title: 'Release notes', href: '/en/changelog/', note: 'every release since 1.0' },
];

/** Hand-written pages; the generated API reference is linked, not inlined. */
export async function loadPages(): Promise<{
  guides: CollectionEntry<'docs'>[];
  start: CollectionEntry<'docs'>[];
}> {
  const pages = (await getCollection('docs', (e) => !e.id.startsWith('api') && !e.data.draft)).sort(
    (a, b) => a.id.localeCompare(b.id),
  );
  return {
    guides: pages.filter((e) => e.id.startsWith('guides/')),
    start: pages.filter((e) => !e.id.startsWith('guides/')),
  };
}

export const absolute = (path: string, site: URL) => new URL(path, site).href;

export const text = (body: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
