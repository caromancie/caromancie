import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
export const categories = ['Les expériences', 'Les petits rituels', 'Les traditions et croyances', 'Les découvertes', 'Le bien-être et la connaissance de soi', 'Cycles & Énergies'] as const;
export interface Article { slug: string; title: string; description: string; category: string; image: string; imageAlt: string; order: number; }
const modules = import.meta.glob<{ article: Article; default: AstroComponentFactory }>('./*.astro', { eager: true });
export const entries = Object.values(modules).map(module => ({ ...module.article, Content: module.default })).sort((a, b) => a.order - b.order);
export const articles = entries;
