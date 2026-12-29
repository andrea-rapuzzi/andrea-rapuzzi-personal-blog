// Immagini Open Graph generate alla build: una per pagina e una per articolo.
// Un articolo nuovo ha la sua senza fare nulla.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { renderCard, renderCover, type OgCard } from '../../lib/og';

type Entry = { card: OgCard } | { cover: string };

export async function getStaticPaths() {
  const posts = await getCollection('posts');
  const pages: Record<string, OgCard> = {
    home: { title: 'andrea rapuzzi', subtitle: 'CX Lead @Nestlé Waters' },
    blog: { title: 'blog', subtitle: 'Articoli di Andrea Rapuzzi', theme: 'pale' },
    portfolio: { title: 'side project', subtitle: 'Portfolio di Andrea Rapuzzi', theme: 'yellow' },
  };
  return [
    ...Object.entries(pages).map(([name, card]) => ({
      params: { slug: `${name}.png` },
      props: { card } as Entry,
    })),
    ...posts.map((post) => {
      const cover = post.data.image?.ogUrl;
      return {
        params: { slug: `posts/${post.id}.${cover ? 'jpg' : 'png'}` },
        props: (cover
          ? { cover }
          : { card: { title: post.data.title, subtitle: 'andrearapuzzi.com' } }) as Entry,
      };
    }),
  ];
}

export const GET: APIRoute<Entry> = async ({ props }) => {
  const isCover = 'cover' in props;
  const body = isCover ? await renderCover(props.cover) : await renderCard(props.card);
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': isCover ? 'image/jpeg' : 'image/png' },
  });
};
