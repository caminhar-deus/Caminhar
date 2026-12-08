#!/usr/bin/env node
import { loadEnv } from './utils/load-env.js';
import { query, closePool } from './db/connection.js';
import { SEED_POSTS } from './seed-posts-data.js';

loadEnv();

/** Colunas do `INSERT`, na ordem em que cada post é serializado. */
const COLUNAS = ['title', 'slug', 'excerpt', 'content', 'image_url', 'published'];

/**
 * Monta o `INSERT` de todos os posts do seed em **um único statement
 * parametrizado** (`ON CONFLICT (slug) DO NOTHING` preservado).
 *
 * Um statement só mantém a atomicidade do seed original: ou todos os posts
 * entram, ou nenhum. Os valores vão como parâmetros (`$1..$n`), sem interpolar
 * texto no SQL.
 *
 * Exportada para o teste conferir a grade de placeholders sem banco.
 *
 * @param {import('./seed-posts-data.js').SeedPost[]} [posts]
 * @returns {{ text: string, parametros: unknown[] }}
 */
export function buildSeedInsert(posts = SEED_POSTS) {
  const placeholders = posts
    .map((_, indice) => {
      const base = indice * COLUNAS.length;
      const campos = COLUNAS.map((__, coluna) => `$${base + coluna + 1}`);
      return `(${campos.join(', ')})`;
    })
    .join(', ');

  const parametros = posts.flatMap((post) => [
    post.title,
    post.slug,
    post.excerpt,
    post.content,
    post.imageUrl,
    post.published,
  ]);

  return {
    text: `INSERT INTO posts (${COLUNAS.join(', ')}) VALUES ${placeholders} ON CONFLICT (slug) DO NOTHING;`,
    parametros,
  };
}

export default async function seedPostRecords() {
  try {
    console.log('🌱 Inserindo posts de teste...');

    const { text, parametros } = buildSeedInsert();
    await query(text, parametros);

    console.log('✅ Posts de teste inseridos com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao inserir posts:', error.message);
    throw error;
  }
}

// Uso como CLI: só neste caminho fechamos o pool e sinalizamos exit code.
// `main()` é exportada e a guarda não usa `await` — top-level await em arquivo
// compilado como CommonJS pelo Babel do Jest é `SyntaxError`, e o teste precisa
// importar este módulo para exercitar o seed.
export async function main() {
  try {
    await seedPostRecords();
  } catch (error) {
    console.error('❌ Erro fatal ao semear posts:', error.message);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed-posts.js')) {
  main();
}
