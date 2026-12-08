/**
 * Fonte única dos posts do seed de desenvolvimento (`scripts/seed-posts.js`).
 *
 * Módulo **sem efeitos colaterais**: não carrega `.env`, não abre pool e não
 * executa nada no import. Ele existe para que o seed (que insere) e o
 * `scripts/warm-routes.js` (que pré-aquece `/blog/<slug>`) leiam a **mesma**
 * lista, em vez de manter duas cópias que divergem quando um slug muda.
 *
 * @module seed-posts-data
 */

/**
 * @typedef {Object} SeedPost
 * @property {string} title
 * @property {string} slug
 * @property {string} excerpt
 * @property {string} content
 * @property {string|null} imageUrl
 * @property {boolean} published
 */

/** @type {SeedPost[]} */
export const SEED_POSTS = [
  {
    title: 'Bem-vindo ao Caminhar com Deus',
    slug: 'bem-vindo-ao-caminhar-com-deus',
    excerpt: 'Este é o primeiro post do nosso blog. Aqui compartilharemos reflexões e estudos.',
    content:
      'Seja bem-vindo ao nosso blog! Este espaço foi criado para compartilhar a palavra de Deus, reflexões diárias e estudos bíblicos para edificar a sua vida.',
    imageUrl: 'https://images.unsplash.com/photo-1491841550275-ad7854e35ca6?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'A Importância da Oração',
    slug: 'a-importancia-da-oracao',
    excerpt: 'Descubra como a oração pode transformar a sua vida e fortalecer sua fé.',
    content:
      'A oração é a chave para uma vida espiritual plena. É através dela que nos conectamos com o Criador, apresentamos nossas gratidões e petições.',
    imageUrl: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'Fé em Tempos Difíceis',
    slug: 'fe-em-tempos-dificeis',
    excerpt: 'Como manter a fé quando enfrentamos tribulações e desafios no dia a dia.',
    content:
      'A fé é a certeza daquilo que esperamos e a prova das coisas que não vemos. Em tempos difíceis, nossa fé é testada e fortalecida.',
    imageUrl: 'https://images.unsplash.com/photo-1504052434568-70ad5836ab65?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'O Poder da Gratidão',
    slug: 'o-poder-da-gratidao',
    excerpt: 'A gratidão transforma nossa perspectiva e nos aproxima de Deus.',
    content:
      'Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco. A gratidão abre portas e renova nossa alma.',
    imageUrl: 'https://images.unsplash.com/photo-1528716321680-815a08120ed7?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'Versículos para Meditar',
    slug: 'versiculos-para-meditar',
    excerpt: 'Seleção de versículos bíblicos para fortalecer sua meditação diária.',
    content:
      'Meditar na palavra de Deus é fonte de sabedoria e paz. Selecionamos alguns versículos para sua reflexão diária.',
    imageUrl: 'https://images.unsplash.com/photo-1490126125528-a0ceb6870e6f?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'Propósito e Vocação',
    slug: 'proposito-e-vocacao',
    excerpt: 'Descubra seu propósito em Deus e viva uma vida com significado.',
    content:
      'Cada um de nós foi criado com um propósito único por Deus. Descobrir e viver esse propósito é a chave para uma vida plena.',
    imageUrl: 'https://images.unsplash.com/photo-1438232997411-2b5670c75c7d?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'O Caminho da Fé',
    slug: 'o-caminho-da-fe',
    excerpt: 'Reflexões sobre o caminho da fé e como perseverar nas promessas de Deus.',
    content:
      'O caminho da fé nem sempre é fácil, mas é o caminho que nos leva à presença de Deus. Persevere nas promessas dEle.',
    imageUrl: 'https://images.unsplash.com/photo-1491841550275-ad7854e35ca6?auto=format&fit=crop&w=800&q=80',
    published: true,
  },
  {
    title: 'Post de Rascunho',
    slug: 'post-de-rascunho',
    excerpt: 'Este é um exemplo de post que ainda não foi publicado.',
    content: 'Conteúdo do rascunho...',
    imageUrl: null,
    published: false,
  },
];

/**
 * Slugs publicados — os únicos que `pages/blog/[slug].js` serve e,
 * portanto, os únicos que fazem sentido pré-aquecer.
 *
 * Derivado (não copiado) de `SEED_POSTS`: incluir, renomear ou despublicar um
 * post do seed atualiza o warm-up no mesmo passo.
 *
 * @returns {string[]}
 */
export function getPublishedSeedSlugs() {
  return SEED_POSTS.filter((post) => post.published).map((post) => post.slug);
}

/** @type {string[]} Slugs publicados do seed, na ordem de `SEED_POSTS`. */
export const PUBLISHED_SEED_SLUGS = getPublishedSeedSlugs();
