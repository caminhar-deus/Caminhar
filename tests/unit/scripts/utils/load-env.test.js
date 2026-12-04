/** @jest-environment node */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { jest, describe, it, expect, beforeAll, beforeEach, afterEach } from '@jest/globals';

/**
 * Testes de comportamento REAL de `scripts/utils/load-env.js`.
 *
 * Não mocka `dotenv` nem `fs`: o banner `◇ injected env (N) from .env` é
 * emitido pelo próprio dotenv em `console.error` (dotenv 18), então só um
 * teste com o módulo real prova que `quiet: true` o remove. O cwd é trocado
 * para um diretório temporário para não ler o `.env` do repositório.
 */
describe('load-env.js — Carregamento de ambiente', () => {
  let loadEnv;
  let requireDatabaseUrl;
  let originalCwd;
  let originalDatabaseUrl;
  let tmpDir;

  beforeAll(async () => {
    const mod = await import('../../../../scripts/utils/load-env.js');
    loadEnv = mod.loadEnv;
    requireDatabaseUrl = mod.requireDatabaseUrl;
  });

  beforeEach(() => {
    originalCwd = process.cwd();
    originalDatabaseUrl = process.env.DATABASE_URL;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caminhar-load-env-'));
    process.chdir(tmpDir);
    delete process.env.LOAD_ENV_PROBE;
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.LOAD_ENV_PROBE;
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
  });

  describe('loadEnv()', () => {
    it('carrega .env.local antes de .env e preserva a precedência do .env.local', () => {
      fs.writeFileSync(path.join(tmpDir, '.env.local'), 'LOAD_ENV_PROBE=local\n');
      fs.writeFileSync(path.join(tmpDir, '.env'), 'LOAD_ENV_PROBE=env\n');

      loadEnv();

      expect(process.env.LOAD_ENV_PROBE).toBe('local');
    });

    it('carrega .env quando .env.local não existe', () => {
      fs.writeFileSync(path.join(tmpDir, '.env'), 'LOAD_ENV_PROBE=env\n');

      loadEnv();

      expect(process.env.LOAD_ENV_PROBE).toBe('env');
    });

    it('não emite o banner do dotenv em console.error/console.log e ainda injeta o .env', () => {
      fs.writeFileSync(path.join(tmpDir, '.env'), 'LOAD_ENV_PROBE=quiet\n');
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

      try {
        loadEnv();

        expect(process.env.LOAD_ENV_PROBE).toBe('quiet');
        expect(errorSpy).not.toHaveBeenCalled();
        expect(logSpy).not.toHaveBeenCalled();
      } finally {
        errorSpy.mockRestore();
        logSpy.mockRestore();
      }
    });
  });

  describe('requireDatabaseUrl()', () => {
    it('não deve lançar erro se DATABASE_URL estiver definida', () => {
      process.env.DATABASE_URL = 'postgres://user:pass@localhost:5432/db';
      expect(() => requireDatabaseUrl()).not.toThrow();
    });

    it('deve lançar erro se DATABASE_URL não estiver definida', () => {
      delete process.env.DATABASE_URL;
      expect(() => requireDatabaseUrl()).toThrow('DATABASE_URL não definida');
    });

    it('deve lançar erro se DATABASE_URL estiver vazia', () => {
      process.env.DATABASE_URL = '';
      expect(() => requireDatabaseUrl()).toThrow('DATABASE_URL não definida');
    });
  });
});
