import { withBase } from './paths';

/**
 * Rewrites internal app links (starting with `/chuong/`, `/chuyen-de/`, or `/`)
 * inside pre-rendered HTML snippets so they honor Astro's configured `base`,
 * and adds safe external link attributes to `https://` anchors.
 */
export function prepareHtml(html: string): string {
  if (!html) return '';
  return html.replace(/<a\s+([^>]*?)href="([^"]+)"([^>]*)>/gi, (full, pre, href, post) => {
    if (href.startsWith('http://') || href.startsWith('https://')) {
      const hasTarget = /target=/.test(pre + post);
      const hasRel = /rel=/.test(pre + post);
      const extra = `${hasTarget ? '' : ' target="_blank"'}${hasRel ? '' : ' rel="noopener noreferrer"'}`;
      return `<a ${pre}href="${href}"${post}${extra}>`;
    }
    if (href.startsWith('/')) {
      return `<a ${pre}href="${withBase(href)}"${post}>`;
    }
    return full;
  });
}
