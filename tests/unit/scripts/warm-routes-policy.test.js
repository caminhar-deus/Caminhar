import { describe, it, expect } from '@jest/globals';
import {
  EXPECTED_MISSING_SLUGS,
  isNextJsDefault404,
  isSsrNotFound,
  classifySlugResponse,
} from '../../../scripts/warm-routes-policy.js';

describe('warm-routes-policy.js — classificação das respostas do warm-up', () => {
  it('reconhece as três formas de 404 do Next.js/Turbopack', () => {
    expect(isNextJsDefault404('<title>404: This page could not be found</title>')).toBe(true);
    expect(isNextJsDefault404('{"statusCode":404}')).toBe(true);
    expect(isNextJsDefault404('<p>This page could not be found.</p>')).toBe(true);
    expect(isNextJsDefault404('{"notFound":true}')).toBe(false);
  });

  it('reconhece as formas de notFound do SSR', () => {
    expect(isSsrNotFound('{"notFound":true}')).toBe(true);
    expect(isSsrNotFound('{"notFound": true}')).toBe(true);
    expect(isSsrNotFound('<script>self.__next_f.push([1,"_notFound"])</script>')).toBe(true);
    expect(isSsrNotFound('404: This page could not be found')).toBe(false);
  });

  it('só aceita 404 SSR como esperado para o slug declarado', () => {
    expect(EXPECTED_MISSING_SLUGS).toEqual(['post-inexistente']);

    expect(classifySlugResponse({
      status: 404,
      body: '{"notFound":true}',
      slug: 'post-inexistente',
    })).toBe('expected-missing');

    expect(classifySlugResponse({
      status: 404,
      body: '{"notFound":true}',
      slug: 'post-inexistente',
      seedSlugs: ['bem-vindo-ao-caminhar-com-deus'],
    })).toBe('expected-missing');
  });

  it('separa slug do seed ausente (reprova) de fixture ausente (avisa)', () => {
    const seedSlugs = ['bem-vindo-ao-caminhar-com-deus'];

    expect(classifySlugResponse({
      status: 404,
      body: '{"notFound":true}',
      slug: 'bem-vindo-ao-caminhar-com-deus',
      seedSlugs,
    })).toBe('missing');

    // `mulher-virtuosa` é fixture de spec, não post do seed de desenvolvimento:
    // derrubar o warm-up por ela bloquearia a suíte inteira por uma fixture que
    // o E2E isolado semeia sozinho.
    expect(classifySlugResponse({
      status: 404,
      body: '{"notFound":true}',
      slug: 'mulher-virtuosa',
      seedSlugs,
    })).toBe('fixture-missing');

    expect(classifySlugResponse({
      status: 404,
      body: '{"notFound":true}',
      slug: 'slug-customizado-via-flag',
    })).toBe('fixture-missing');
  });

  it('distingue 200, Turbopack, 404 desconhecido e outros status', () => {
    expect(classifySlugResponse({ status: 200, slug: 'qualquer' })).toBe('ok');
    expect(classifySlugResponse({
      status: 404,
      body: '404: This page could not be found',
      slug: 'qualquer',
    })).toBe('turbopack');
    expect(classifySlugResponse({
      status: 404,
      body: 'erro genérico sem assinatura conhecida',
      slug: 'qualquer',
    })).toBe('unknown');
    expect(classifySlugResponse({ status: 500, slug: 'qualquer' })).toBe('other');
  });
});
