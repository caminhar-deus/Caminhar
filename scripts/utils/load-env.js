import fs from 'fs';
import dotenv from 'dotenv';

/**
 * Carrega variáveis de ambiente priorizando .env.local (comum em projetos Next.js).
 * Única fonte de verdade para carregamento de env em scripts.
 *
 * @returns {void}
 */
export function loadEnv() {
  // `quiet: true` suprime o banner `◇ injected env (N) from .env` que o
  // dotenv 18 escreve em `console.error`. A carga de variáveis é a mesma;
  // só o relatório é omitido. Sem isso, todo script/teste que importa a
  // migração 018 polui a saída do Jest e da CI (ADR-0020/ADR-0049).
  if (fs.existsSync('.env.local')) {
    dotenv.config({ path: '.env.local', quiet: true });
  }
  dotenv.config({ quiet: true });
}

/**
 * Valida se DATABASE_URL está definida.
 * Dispara erro com mensagem clara se não estiver.
 *
 * @returns {void}
 * @throws {Error} Se DATABASE_URL não estiver definida.
 */
export function requireDatabaseUrl() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL não definida. Verifique se o arquivo .env ou .env.local existe e contém a variável.'
    );
  }
}