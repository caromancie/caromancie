import type { APIRoute } from 'astro';
import { articles } from '../grimoire/articles';
import { lunarArticles } from '../grimoire-lunaire/articles';

export const GET: APIRoute = ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc></url><url><loc>${new URL('/numerologie/', site)}</loc></url><url><loc>${new URL('/cartomancie/', site)}</loc></url><url><loc>${new URL('/lithotherapie/', site)}</loc></url><url><loc>${new URL('/phases-lunaires/', site)}</loc></url><url><loc>${new URL('/grimoire/', site)}</loc></url>${articles.map(article => `<url><loc>${new URL(`/grimoire/${article.slug}/`, site)}</loc></url>`).join('')}<url><loc>${new URL('/grimoire-lunaire/', site)}</loc></url>${lunarArticles.map(article => `<url><loc>${new URL(`/grimoire-lunaire/${article.slug}/`, site)}</loc></url>`).join('')}<url><loc>${new URL('/videos/', site)}</loc></url><url><loc>${new URL('/boutique/', site)}</loc></url><url><loc>${new URL('/contact/', site)}</loc></url></urlset>`,
  { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
);
