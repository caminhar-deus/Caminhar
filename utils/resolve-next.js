/**
 * @module utils/resolve-next
 */

/**
 * Resolve o destino pós-login a partir de ?next= / ?returnUrl=.
 * Validação por resolução de URL (não por substring): o candidato precisa
 * começar com "/", não conter "//", "://", caracteres de controle (CRLF etc.)
 * nem "\\", ao resolver contra um host fixo precisa manter a mesma origem e
 * o pathname não pode conter colchetes literais ("[" / "]") ou codificados
 * ("%5B" / "%5D"), evitando navegação em templates dinâmicos do Pages Router
 * como "/checkout/[id]" ou "/blog/[slug]".
 * Qualquer outro valor cai para defaultPath (evita open redirect e erros de rota).
 */
export function resolveNext(query, defaultPath = '/admin') {
  const first = (value) => (Array.isArray(value) ? value[0] : value);
  const candidate = first(query?.next) || first(query?.returnUrl);
  if (typeof candidate !== 'string') return defaultPath;
  if (
    !candidate.startsWith('/') ||
    candidate.includes('//') ||
    candidate.includes('://') ||
    // eslint-disable-next-line no-control-regex -- rejeição deliberada de controles (CRLF etc.)
    /[\x00-\x1F\x7F\\]/.test(candidate)
  ) {
    return defaultPath;
  }
  try {
    const resolved = new URL(candidate, 'https://x.local');
    if (
      resolved.origin !== 'https://x.local' ||
      /[[\]]/.test(resolved.pathname) ||
      /%5[bd]/i.test(resolved.pathname)
    ) {
      return defaultPath;
    }
    return candidate;
  } catch {
    return defaultPath;
  }
}
