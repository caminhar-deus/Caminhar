#!/usr/bin/env node
/**
 * Instala o Chrome for Testing pinado em `scripts/cypress/chrome-for-testing.js`
 * dentro de `.cache/chrome-for-testing/<versão>/` (fora do Git).
 *
 * Uso:
 *   npm run cypress:install-browser
 *   node scripts/cypress/install-chrome-for-testing.js --force
 *
 * O download vem do bucket oficial (`chrome-for-testing-public`). O script é
 * idempotente: quando a versão instalada confere, não baixa de novo. A
 * instalação é montada numa pasta temporária e só é promovida para o destino
 * depois de o próprio executável responder `--version` com a versão esperada —
 * um zip truncado ou um cache parcial nunca viram "instalado".
 */
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

import {
  CHROME_FOR_TESTING_VERSION,
  getChromeForTestingCacheRoot,
  getChromeForTestingDownloadUrl,
  getChromeForTestingExecutable,
  getChromeForTestingInstallDir,
  getChromeForTestingTarget,
  isChromeForTestingInstalled,
} from './chrome-for-testing.js';

function log(message) {
  console.log(`▶ [chrome-for-testing] ${message}`);
}

/** Saída de `--version` do binário (stdout + stderr, numa linha só). */
function readBrowserVersion(executable) {
  const result = spawnSync(executable, ['--version'], { encoding: 'utf8' });

  if (result.error) {
    throw new Error(`Não foi possível executar "${executable}": ${result.error.message}`);
  }

  return `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
}

function assertExpectedVersion(executable, version) {
  const reported = readBrowserVersion(executable);

  if (!reported.includes(`Chrome for Testing ${version}`)) {
    throw new Error(
      `Binário inesperado em "${executable}": "${reported}" (esperado "Chrome for Testing ${version}").`
    );
  }

  return reported;
}

async function download(url, destination) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5 * 60 * 1000) });

  if (!response.ok || !response.body) {
    throw new Error(`Download falhou (HTTP ${response.status}): ${url}`);
  }

  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(destination));
}

function extract(zipPath, destination) {
  const isWindows = process.platform === 'win32';
  const command = isWindows ? 'tar' : 'unzip';
  const args = isWindows ? ['-xf', zipPath, '-C', destination] : ['-q', zipPath, '-d', destination];
  const result = spawnSync(command, args, { stdio: 'inherit' });

  if (result.error?.code === 'ENOENT') {
    throw new Error(`"${command}" não encontrado no PATH — é necessário para extrair o zip do Chrome for Testing.`);
  }

  if (result.status !== 0) {
    throw new Error(`Extração falhou (${command} saiu com código ${result.status}).`);
  }
}

async function main() {
  const force = process.argv.includes('--force');
  const version = CHROME_FOR_TESTING_VERSION;
  const { platform, folder, binary } = getChromeForTestingTarget();
  const executable = getChromeForTestingExecutable();
  const installDir = getChromeForTestingInstallDir();

  if (!force && isChromeForTestingInstalled()) {
    try {
      const reported = assertExpectedVersion(executable, version);
      log(`já instalado: ${reported} — ${executable}`);
      return;
    } catch (error) {
      // Cache parcial/corrompido (o caminho já é versionado): reinstala em vez
      // de falhar para sempre num snapshot inválido.
      log(`instalação existente inválida (${error.message}) — reinstalando.`);
    }
  }

  const url = getChromeForTestingDownloadUrl(version);
  const cacheRoot = getChromeForTestingCacheRoot();
  const tempDir = path.join(cacheRoot, `.tmp-${version}-${process.pid}`);
  const zipPath = path.join(tempDir, `chrome-${platform}.zip`);
  const stagingDir = `${installDir}.new-${process.pid}`;
  const previousDir = `${installDir}.old-${process.pid}`;

  fs.mkdirSync(cacheRoot, { recursive: true });
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });

  try {
    log(`baixando ${url}`);
    await download(url, zipPath);

    log('extraindo…');
    extract(zipPath, tempDir);

    const extractedDir = path.join(tempDir, folder);
    const reported = assertExpectedVersion(path.join(extractedDir, binary), version);

    // Só promove depois de validado. O staging é montado ao lado do destino e
    // trocado por `rename` no mesmo sistema de arquivos; se a troca falhar, a
    // instalação anterior volta ao lugar em vez de ser perdida.
    fs.rmSync(stagingDir, { recursive: true, force: true });
    fs.mkdirSync(stagingDir, { recursive: true });
    fs.renameSync(extractedDir, path.join(stagingDir, folder));

    fs.rmSync(previousDir, { recursive: true, force: true });
    if (fs.existsSync(installDir)) {
      fs.renameSync(installDir, previousDir);
    }

    try {
      fs.renameSync(stagingDir, installDir);
    } catch (error) {
      if (fs.existsSync(previousDir)) {
        fs.renameSync(previousDir, installDir);
      }
      throw error;
    }

    fs.rmSync(previousDir, { recursive: true, force: true });

    if (process.platform !== 'win32') {
      fs.chmodSync(getChromeForTestingExecutable(), 0o755);
    }

    log(`instalado: ${reported} — ${getChromeForTestingExecutable()}`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(`❌ [chrome-for-testing] ${error.message}`);
  process.exitCode = 1;
});
