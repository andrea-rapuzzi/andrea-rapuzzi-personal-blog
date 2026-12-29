import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;

const escapeAttr = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Articolo completo, cover inclusa. I lettori RSS non risolvono i percorsi relativi: li rende assoluti.
function fullContent({ data, rendered }: Post, origin: string) {
  const { url, alt = '' } = data.image ?? {};
  const cover = url ? `<p><img src="${escapeAttr(url)}" alt="${escapeAttr(alt)}"></p>` : '';
  return (cover + (rendered?.html ?? '')).replace(/(\s(?:src|href)=")\/(?!\/)/g, `$1${origin}/`);
}

export async function GET(context: APIContext) {
  const site = context.site!;
  const posts = (await getCollection('posts')).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  return rss({
    title: 'Andrea Rapuzzi',
    description: 'Appunti e riflessioni di Andrea Rapuzzi su lavoro, tecnologia, AI e progetti personali.',
    site,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>it</language><atom:link href="${new URL('rss.xml', site)}" rel="self" type="application/rss+xml" />`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      link: `/posts/${post.id}/`,
      pubDate: post.data.pubDate,
      categories: post.data.tags,
      content: fullContent(post, site.origin),
    })),
  });
}
