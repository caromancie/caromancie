import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

export interface LunarArticle {
  slug: string;
  title: string;
  description: string;
  phase: string;
  image: string;
  imageAlt: string;
  order: number;
}

const modules = import.meta.glob<{ article: LunarArticle; default: AstroComponentFactory }>('./*.astro', { eager: true });
export const lunarArticles = Object.values(modules).map(module => ({ ...module.article, Content: module.default })).sort((a, b) => a.order - b.order);
