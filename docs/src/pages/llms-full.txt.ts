import type { APIRoute } from 'astro';
import { absolute, agentGuides, intro, loadPages, text } from '../llms/content';

export const GET: APIRoute = async ({ site }) => {
  const { guides, start } = await loadPages();
  const pages = [...start, ...guides].map((e) => {
    // Root-relative links mean nothing outside the site.
    const body = (e.body ?? '').replace(/\]\((\/[^)]*)\)/g, (_, p) => `](${absolute(p, site!)})`);
    return `# ${e.data.title}\n\nSource: ${absolute(`/${e.id}/`, site!)}\n\n${body.trim()}`;
  });
  return text(
    [intro.trim(), ...agentGuides.map((g) => g.text.trim()), ...pages].join('\n\n---\n\n') + '\n',
  );
};
