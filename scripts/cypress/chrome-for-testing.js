/**
 * Chrome for Testing: versão pinada, alvo de plataforma e resolução do
 * executável instalado localmente.
 *
 * Motivo: o Cypress 16.x deprecia o Electron como navegador de teste e o
 * `cypress.config.js` fixa o Chrome for Testing em `defaultBrowser`. O binário
 * é baixado por `npm run cypress:install-browser` para
 * `.cache/chrome-for-testing/<versão>/` (fora do Git), de modo que a suíte rode
 * no mesmo navegador na máquina local e na CI.
 *
 * Sem `import.meta.url`: o projeto transforma ESM para CJS no Jest/Babel e
 * `import.meta` quebra nesse caminho — mesmo motivo do `ROOT = process.cwd()`
 * de `scripts/e2e-isolated.js`. `npm run` e o próprio Cypress executam com o
 * cwd na raiz do projeto.
 */
import fs from 'fs';
import path from 'path';

/** Versão pinada: um bump aqui invalida o cache e o download automaticamente. */
export const CHROME_FOR_TESTING_VERSION = '158.0.8127.107';

const CACHE_ROOT = path.join(process.cwd(), '.cache', 'chrome-for-testing');

/**
 * Combinações suportadas, com o identificador de plataforma publicado pelo
 * Chrome for Testing (`linux64`, `mac-arm64`, …) e o caminho do executável
 * dentro da pasta `chrome-<plataforma>/` do zip.
 */
const TARGETS = {
  'linux-x64': { platform: 'linux64', binary: 'chrome' },
  'linux-arm64': { platform: 'linux-arm64', binary: 'chrome' },
  'darwin-x64': {
    platform: 'mac-x64',
    binary: path.join('Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
  },
  'darwin-arm64': {
    platform: 'mac-arm64',
    binary: path.join('Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
  },
  'win32-x64': { platform: 'win64', binary: 'chrome.exe' },
  'win32-ia32': { platform: 'win32', binary: 'chrome.exe' },
};

/** Raiz do cache local dos binários (`.cache` está no `.gitignore`). */
export function getChromeForTestingCacheRoot() {
  return CACHE_ROOT;
}

/** Pasta de instalação de uma versão: `<cache>/<versão>/<pasta-da-plataforma>/`. */
export function getChromeForTestingInstallDir(version = CHROME_FOR_TESTING_VERSION) {
  return path.join(CACHE_ROOT, version);
}

/**
 * Resolve o alvo publicado pelo Chrome for Testing para a plataforma atual.
 *
 * @throws {Error} quando a combinação plataforma/arquitetura não tem build.
 */
export function getChromeForTestingTarget(platform = process.platform, arch = process.arch) {
  const key = `${platform}-${arch}`;
  const target = TARGETS[key];

  if (!target) {
    throw new Error(
      `Chrome for Testing não é publicado para "${key}". Alvos suportados: ${Object.keys(TARGETS).join(', ')}.`
    );
  }

  return { key, ...target, folder: `chrome-${target.platform}` };
}

/** Caminho absoluto do executável do Chrome for Testing instalado localmente. */
export function getChromeForTestingExecutable(
  version = CHROME_FOR_TESTING_VERSION,
  platform = process.platform,
  arch = process.arch
) {
  const { folder, binary } = getChromeForTestingTarget(platform, arch);
  return path.join(getChromeForTestingInstallDir(version), folder, binary);
}

/** URL oficial do zip da versão/plataforma (bucket `chrome-for-testing-public`). */
export function getChromeForTestingDownloadUrl(
  version = CHROME_FOR_TESTING_VERSION,
  platform = process.platform,
  arch = process.arch
) {
  const { platform: targetPlatform } = getChromeForTestingTarget(platform, arch);
  return `https://storage.googleapis.com/chrome-for-testing-public/${version}/${targetPlatform}/chrome-${targetPlatform}.zip`;
}

/** `true` quando o executável da versão pinada já está no cache local. */
export function isChromeForTestingInstalled(
  version = CHROME_FOR_TESTING_VERSION,
  platform = process.platform,
  arch = process.arch
) {
  const executable = getChromeForTestingExecutable(version, platform, arch);

  try {
    return fs.statSync(executable).isFile();
  } catch {
    return false;
  }
}

/**
 * Executável pronto para o `defaultBrowser`, ou `null` quando ainda não foi
 * instalado (o `cypress.config.js` transforma isso num erro orientativo).
 */
export function resolveChromeForTesting() {
  return isChromeForTestingInstalled() ? getChromeForTestingExecutable() : null;
}
