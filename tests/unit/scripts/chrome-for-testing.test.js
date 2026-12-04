/** @jest-environment node */
import fs from 'fs';
import path from 'path';

import {
  CHROME_FOR_TESTING_VERSION,
  getChromeForTestingDownloadUrl,
  getChromeForTestingExecutable,
  getChromeForTestingTarget,
  isChromeForTestingInstalled,
  resolveChromeForTesting,
} from '../../../scripts/cypress/chrome-for-testing.js';

describe('scripts/cypress/chrome-for-testing', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('mapeia as plataformas publicadas para a pasta e o executável do zip', () => {
    expect(getChromeForTestingTarget('linux', 'x64')).toMatchObject({
      platform: 'linux64',
      folder: 'chrome-linux64',
      binary: 'chrome',
    });
    expect(getChromeForTestingTarget('darwin', 'arm64')).toMatchObject({
      platform: 'mac-arm64',
      folder: 'chrome-mac-arm64',
    });
    expect(getChromeForTestingTarget('win32', 'x64')).toMatchObject({
      platform: 'win64',
      folder: 'chrome-win64',
      binary: 'chrome.exe',
    });
  });

  test('recusa combinação de plataforma/arquitetura sem build publicado', () => {
    expect(() => getChromeForTestingTarget('freebsd', 'x64')).toThrow(/não é publicado/);
  });

  test('monta a URL oficial do bucket chrome-for-testing-public', () => {
    expect(getChromeForTestingDownloadUrl('1.2.3.4', 'linux', 'x64')).toBe(
      'https://storage.googleapis.com/chrome-for-testing-public/1.2.3.4/linux64/chrome-linux64.zip'
    );
    expect(getChromeForTestingDownloadUrl('1.2.3.4', 'darwin', 'arm64')).toBe(
      'https://storage.googleapis.com/chrome-for-testing-public/1.2.3.4/mac-arm64/chrome-mac-arm64.zip'
    );
  });

  test('resolve o executável dentro do cache local do projeto', () => {
    const linux = getChromeForTestingExecutable('1.2.3.4', 'linux', 'x64');
    expect(path.isAbsolute(linux)).toBe(true);
    expect(linux.endsWith(path.join('.cache', 'chrome-for-testing', '1.2.3.4', 'chrome-linux64', 'chrome'))).toBe(true);

    const mac = getChromeForTestingExecutable('1.2.3.4', 'darwin', 'arm64');
    expect(
      mac.endsWith(
        path.join(
          '.cache',
          'chrome-for-testing',
          '1.2.3.4',
          'chrome-mac-arm64',
          'Google Chrome for Testing.app',
          'Contents',
          'MacOS',
          'Google Chrome for Testing'
        )
      )
    ).toBe(true);
  });

  test('versão não instalada não é reportada como disponível', () => {
    expect(isChromeForTestingInstalled('0.0.0-nao-instalada', 'linux', 'x64')).toBe(false);
  });

  test('resolve devolve o caminho absoluto quando o executável existe', () => {
    jest.spyOn(fs, 'statSync').mockReturnValue({ isFile: () => true });

    expect(resolveChromeForTesting()).toBe(getChromeForTestingExecutable());
  });

  test('resolve devolve null quando o executável não existe', () => {
    jest.spyOn(fs, 'statSync').mockImplementation(() => {
      throw new Error('ENOENT');
    });

    expect(resolveChromeForTesting()).toBeNull();
  });

  test('a versão pinada tem formato de release do Chrome', () => {
    expect(CHROME_FOR_TESTING_VERSION).toMatch(/^\d+\.\d+\.\d+\.\d+$/);
  });
});
