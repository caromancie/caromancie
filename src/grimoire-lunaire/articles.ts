import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

export interface LunarArticle {
  slug: string;
  title: string;
  description: string;
  phase: string;
  cycles: string[];
  image: string;
  imageAlt: string;
  order: number;
}

export const cycles = [
  { slug: 'tous-les-cycles', label: 'Tous les cycles' },
  { slug: 'nouvelle-lune', label: 'Nouvelle Lune' },
  { slug: 'lune-croissante', label: 'Lune croissante' },
  { slug: 'pleine-lune', label: 'Pleine Lune' },
  { slug: 'lune-decroissante', label: 'Lune décroissante' },
] as const;

const modules = import.meta.glob<{ article: LunarArticle; default: AstroComponentFactory }>('./*.astro', { eager: true });
export const lunarArticles = Object.values(modules).map(module => ({ ...module.article, Content: module.default })).sort((a, b) => a.order - b.order);
