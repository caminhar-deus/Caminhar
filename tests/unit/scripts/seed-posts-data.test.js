import { describe, it, expect } from '@jest/globals';
import {
  SEED_POSTS,
  PUBLISHED_SEED_SLUGS,
  getPublishedSeedSlugs,
} from '../../../scripts/seed-posts-data.js';

describe('seed-posts-data.js — fonte única dos posts do seed', () => {
  it('declara os 8 posts do seed (7 publicados + 1 rascunho)', () => {
    expect(SEED_POSTS).toHaveLength(8);
    expect(SEED_POSTS.filter((post) => post.published)).toHaveLength(7);
    expect(SEED_POSTS.filter((post) => !post.published)).toHaveLength(1);
  });

  it('deriva os slugs publicados da lista, sem cópia manual', () => {
    expect(PUBLISHED_SEED_SLUGS).toEqual(getPublishedSeedSlugs());
    expect(PUBLISHED_SEED_SLUGS).toEqual(
      SEED_POSTS.filter((post) => post.published).map((post) => post.slug)
    );
    expect(PUBLISHED_SEED_SLUGS).toHaveLength(7);
  });

  it('inclui o post publicado que faltava no warm-up e exclui o rascunho', () => {
    // `o-caminho-da-fe` é publicado e estava fora da lista hardcoded do warm-up.
    expect(PUBLISHED_SEED_SLUGS).toContain('o-caminho-da-fe');
    expect(PUBLISHED_SEED_SLUGS).not.toContain('post-de-rascunho');
  });

  it('usa slugs únicos em kebab-case e rascunho sem imagem', () => {
    const slugs = SEED_POSTS.map((post) => post.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }

    const rascunho = SEED_POSTS.find((post) => post.slug === 'post-de-rascunho');
    expect(rascunho).toMatchObject({ published: false, imageUrl: null });
  });
});
