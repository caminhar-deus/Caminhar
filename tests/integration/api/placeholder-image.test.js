import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { createMocks } from 'node-mocks-http';

jest.mock('fs', () => ({
  promises: {
    readdir: jest.fn(),
    readFile: jest.fn(),
    stat: jest.fn(),
  }
}));

jest.mock('../../../lib/domain/settings.js', () => ({
  getSetting: jest.fn(),
}));

jest.mock('../../../lib/infra/db.js', () => require('../../mocks/db-module').mockDb());

jest.mock('../../../lib/cache/cache.js', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(false),
}));

jest.mock('../../../lib/infra/logger.js', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    success: jest.fn(),
  },
}));

const MOCK_STATS = { mtime: new Date('2026-01-01T00:00:00.000Z'), mtimeMs: 1767225600000 };

describe('API - Placeholder Image (/api/placeholder-image)', () => {
  let handler;
  let fsPromises;
  let getSetting;
  let logger;

  // Recarrega o módulo em cada teste para isolar estado entre cenários.
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    handler = require('../../../pages/api/placeholder-image.js').default;
    fsPromises = require('fs').promises;
    getSetting = require('../../../lib/domain/settings.js').getSetting;
    logger = require('../../../lib/infra/logger.js').logger;
  });

  it('deve retornar a imagem configurada no banco de dados', async () => {
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce(MOCK_STATS);
    fsPromises.readFile.mockResolvedValueOnce(Buffer.from('image-data'));

    const { req, res } = createMocks();
    await handler(req, res);

    expect(res._getStatusCode()).toBe(200);
    expect(res.getHeader('Content-Type')).toBe('image/jpeg');
    // Cache moderado e SEM immutable: a URL é estável mas o conteúdo muda
    // quando o banner é trocado no painel
    expect(res.getHeader('Cache-Control')).toBe('public, max-age=300');
    expect(res.getHeader('Last-Modified')).toBe(MOCK_STATS.mtime.toUTCString());
    expect(res._getBuffer()).toEqual(Buffer.from('image-data'));
  });

  it('não tem cache em memória: duas chamadas seguidas refletem a setting atualizada', async () => {
    // Causa-raiz do banner desatualizado: o módulo guardava o filename por
    // 5 min e a invalidação de settings não o alcançava
    getSetting.mockResolvedValueOnce('/uploads/hero-image-antiga.jpg');
    fsPromises.stat.mockResolvedValueOnce(MOCK_STATS);
    fsPromises.readFile.mockResolvedValueOnce(Buffer.from('antiga'));

    getSetting.mockResolvedValueOnce('/uploads/hero-image-nova.jpg');
    fsPromises.stat.mockResolvedValueOnce(MOCK_STATS);
    fsPromises.readFile.mockResolvedValueOnce(Buffer.from('nova'));

    const primeira = createMocks();
    await handler(primeira.req, primeira.res);
    const segunda = createMocks();
    await handler(segunda.req, segunda.res);

    expect(primeira.res._getBuffer()).toEqual(Buffer.from('antiga'));
    expect(segunda.res._getBuffer()).toEqual(Buffer.from('nova'));
  });

  it('deve responder 304 quando o navegador já possui a versão (If-None-Match)', async () => {
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce(MOCK_STATS);

    const { req, res } = createMocks({ headers: { 'if-none-match': '"hero-image-123.jpg"' } });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(304);
    expect(fsPromises.readFile).not.toHaveBeenCalled();
  });

  it('deve ignorar erro no banco e tentar ler o diretório (fallback 1)', async () => {
    getSetting.mockRejectedValueOnce(new Error('DB falhou'));
    fsPromises.readdir.mockResolvedValueOnce(['hero-image-1.png', 'hero-image-2.webp']);
    fsPromises.stat.mockResolvedValueOnce(MOCK_STATS);
    fsPromises.readFile.mockResolvedValueOnce(Buffer.from('webp-data'));
    
    const { req, res } = createMocks();
    await handler(req, res);
    
    expect(res._getStatusCode()).toBe(200);
    expect(logger.warn).toHaveBeenCalledWith('Placeholder', 'Não foi possível ler a configuração do banco:', expect.any(String));
    expect(res.getHeader('Content-Type')).toBe('image/webp');
  });

  it('deve retornar 405 para métodos diferentes de GET e HEAD', async () => {
    const { req, res } = createMocks({ method: 'POST' });
    await handler(req, res);

    expect(res._getStatusCode()).toBe(405);
  });

  it('deve retornar o SVG padrão se não houver configuração nem arquivo na pasta (fallback 2)', async () => {
    getSetting.mockResolvedValueOnce(null);
    fsPromises.readdir.mockRejectedValueOnce(new Error('Dir não existe'));
    
    const { req, res } = createMocks();
    await handler(req, res);
    
    expect(res._getStatusCode()).toBe(200);
    expect(res.getHeader('Content-Type')).toBe('image/svg+xml');
    expect(res._getData()).toContain('<svg');
  });

  it('deve responder HEAD sem corpo e com Content-Length para arquivo e SVG, e aplicar rate limit 429', async () => {
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce({ ...MOCK_STATS, size: 42 });
    const headFile = createMocks({ method: 'HEAD' });
    await handler(headFile.req, headFile.res);
    expect(headFile.res._getStatusCode()).toBe(200);
    expect(headFile.res.getHeader('Content-Length')).toBe(42);
    expect(headFile.res._getData()).toBe('');
    expect(fsPromises.readFile).not.toHaveBeenCalled();

    getSetting.mockResolvedValueOnce(null);
    fsPromises.readdir.mockRejectedValueOnce(new Error('Dir não existe'));
    const headSvg = createMocks({ method: 'HEAD' });
    await handler(headSvg.req, headSvg.res);
    expect(headSvg.res._getStatusCode()).toBe(200);
    expect(headSvg.res.getHeader('Content-Length')).toBeGreaterThan(0);
    expect(headSvg.res._getData()).toBe('');

    const { checkRateLimit } = require('../../../lib/cache/cache.js');
    checkRateLimit.mockResolvedValueOnce(true);
    const limited = createMocks({ method: 'GET' });
    await handler(limited.req, limited.res);
    expect(limited.res._getStatusCode()).toBe(429);
  });

  it('o handler não devolve valor (undefined) e envia binário por res.end (nunca res.send) nos 5 caminhos', async () => {
    const buildNodeLikeRes = () => {
      const headers = {};
      return {
        statusCode: 200,
        headers,
        body: undefined,
        ended: false,
        sendCalls: 0,
        setHeader(k, v) {
          headers[k.toLowerCase()] = v;
        },
        getHeader(k) {
          return headers[k.toLowerCase()];
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
        },
        send(payload) {
          this.sendCalls += 1;
          this.body = payload;
        },
        end(payload) {
          this.ended = true;
          if (payload !== undefined) this.body = payload;
          return this; // Espelha Node ServerResponse.prototype.end (retorna object `this`)
        },
      };
    };

    // 1. GET arquivo binário
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce({ ...MOCK_STATS, size: 10 });
    fsPromises.readFile.mockResolvedValueOnce(Buffer.from('bin-data'));
    const resGetFile = buildNodeLikeRes();
    await expect(handler({ method: 'GET', headers: {}, socket: {} }, resGetFile)).resolves.toBeUndefined();
    expect(resGetFile.statusCode).toBe(200);
    expect(resGetFile.ended).toBe(true);
    expect(resGetFile.sendCalls).toBe(0);
    expect(resGetFile.body).toEqual(Buffer.from('bin-data'));

    // 2. HEAD arquivo
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce({ ...MOCK_STATS, size: 10 });
    const resHeadFile = buildNodeLikeRes();
    await expect(handler({ method: 'HEAD', headers: {}, socket: {} }, resHeadFile)).resolves.toBeUndefined();
    expect(resHeadFile.statusCode).toBe(200);
    expect(resHeadFile.ended).toBe(true);
    expect(resHeadFile.body).toBeUndefined();

    // 3. GET If-None-Match -> 304
    getSetting.mockResolvedValueOnce('/uploads/hero-image-123.jpg');
    fsPromises.stat.mockResolvedValueOnce({ ...MOCK_STATS, size: 10 });
    const res304 = buildNodeLikeRes();
    await expect(
      handler({ method: 'GET', headers: { 'if-none-match': '"hero-image-123.jpg"' }, socket: {} }, res304)
    ).resolves.toBeUndefined();
    expect(res304.statusCode).toBe(304);
    expect(res304.ended).toBe(true);

    // 4. GET SVG fallback
    getSetting.mockResolvedValueOnce(null);
    fsPromises.readdir.mockRejectedValueOnce(new Error('Dir não existe'));
    const resGetSvg = buildNodeLikeRes();
    await expect(handler({ method: 'GET', headers: {}, socket: {} }, resGetSvg)).resolves.toBeUndefined();
    expect(resGetSvg.statusCode).toBe(200);
    expect(resGetSvg.sendCalls).toBe(0);
    expect(resGetSvg.body).toContain('<svg');

    // 5. HEAD SVG fallback
    getSetting.mockResolvedValueOnce(null);
    fsPromises.readdir.mockRejectedValueOnce(new Error('Dir não existe'));
    const resHeadSvg = buildNodeLikeRes();
    await expect(handler({ method: 'HEAD', headers: {}, socket: {} }, resHeadSvg)).resolves.toBeUndefined();
    expect(resHeadSvg.statusCode).toBe(200);
    expect(resHeadSvg.ended).toBe(true);
    expect(resHeadSvg.body).toBeUndefined();
  });
});