// Immagini Open Graph generate alla build: una per pagina e una per articolo senza copertina.
// Un articolo nuovo ha la sua senza fare nulla.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { renderCard, type OgCard } from '../../lib/og';

export async function getStaticPaths() {
  const posts = await getCollection('posts');
  const pages: Record<string, OgCard> = {
    home: { title: 'andrea rapuzzi', subtitle: 'Consumer Experience Manager @Nestlé Waters' },
    blog: { title: 'blog', subtitle: 'Articoli di Andrea Rapuzzi' },
    portfolio: { title: 'side project', subtitle: 'Portfolio di Andrea Rapuzzi' },
  };
  return [
    ...Object.entries(pages).map(([name, card]) => ({
      params: { slug: `${name}.png` },
      props: { card },
    })),
    // Gli articoli con una copertina usano quella (image.ogUrl)
    ...posts
      .filter((post) => !post.data.image?.ogUrl)
      .map((post) => ({
        params: { slug: `posts/${post.id}.png` },
        props: { card: { title: post.data.title, subtitle: 'andrearapuzzi.com' } },
      })),
  ];
}

export const GET: APIRoute<{ card: OgCard }> = async ({ props }) =>
  new Response(new Uint8Array(await renderCard(props.card)), {
    headers: { 'Content-Type': 'image/png' },
  });
