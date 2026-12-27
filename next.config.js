/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configure runtime settings to avoid Edge Runtime warnings
  serverExternalPackages: ['bcryptjs', 'jsonwebtoken'],

  // Turbopack is the default builder since Next 16, so the `webpack()` block
  // that used to sit here (`resolve.fallback` silencing `fs`, `path`, `url` and
  // `crypto` for the client bundle) was being SILENTLY IGNORED: Turbopack never
  // reads a `webpack` config, and the build only succeeded because the npm
  // scripts passed `--turbo`. Drop the flag with the config still present and
  // `next build` aborts with:
  //   ERROR: This build is using Turbopack, with a 'webpack' config and no 'turbopack' config.
  // So the config was removed and replaced by the Turbopack-native equivalent
  // below, following `node_modules/next/dist/docs/.../upgrading/version-16.md`.
  //
  // READ THIS HONESTLY: this is defense in depth, NOT load-bearing. The guide
  // itself says "it is preferable to refactor your modules so that client code
  // doesn't ever import from modules using Node.js native modules" — and that
  // is already the case here: the build passes without any of these aliases
  // ever being applied, i.e. nothing in the client bundle needs them today.
  // They exist only so a FUTURE client-side import of one of these built-ins
  // degrades to an empty module instead of failing the bundle with
  // "Module not found". If a real need ever appears, fix the import first.
  //
  // Only the `browser` condition is supported by Turbopack conditional aliasing
  // (see `turbopack.md`), so server-side resolution keeps hitting the real
  // built-ins — same intent as the old `if (!isServer)`.
  turbopack: {
    resolveAlias: {
      fs: { browser: './utils/empty-browser-module.js' },
      path: { browser: './utils/empty-browser-module.js' },
      url: { browser: './utils/empty-browser-module.js' },
      crypto: { browser: './utils/empty-browser-module.js' },
    },
  },

  // `images.qualities` defaults to `[75]` since Next 16: `/_next/image` accepts
  // ONLY the listed qualities and answers 400 for anything else.
  // `components/Performance/ImageOptimized.js` ships `quality = 75`, i.e. it
  // worked by coincidence with the default, not by design. Declaring it here
  // makes the contract explicit — any new `quality` must be appended to this
  // array, otherwise the image optimizer rejects it with 400.
  images: {
    qualities: [75],
  },

  // `/uploads/*` era servido estaticamente de `public/`, mas `next start`
  // tira um snapshot de `public/` no início do processo: imagem enviada em
  // runtime recebia URL de sucesso que respondia 404 até o restart. Os
  // uploads agora vivem FORA de `public/` e são servidos por
  // `pages/api/uploads/[...path].js`.
  //
  // Como `rewrites()` padrão roda DEPOIS da checagem do filesystem
  // (afterFiles), o comportamento fica:
  //   - arquivo já conhecido em `public/uploads` (legado) -> servido pelo
  //     próprio Next, sem passar pela rota;
  //   - qualquer outro `/uploads/...` (novo ou gravação em runtime) -> rewrite
  //     -> rota, que lê o disco a cada request (sem snapshot) e ainda faz
  //     fallback para `public/uploads`.
  async rewrites() {
    return [
      {
        source: '/uploads/:path*',
        destination: '/api/uploads/:path*',
      },
    ];
  },

  // Configure headers for CORS and security
  async headers() {
    const primaryAllowedOrigin = (process.env.ALLOWED_ORIGINS || '').split(',')[0].trim();

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }
        ]
      },
      ...(primaryAllowedOrigin ? [{
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: primaryAllowedOrigin },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, X-API-Key, X-Idempotency-Key, X-Meli-Session-Id' },
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
        ],
      }] : []),
      // Cobre OS DOIS caminhos de `/uploads/*`. `headers` roda antes do
      // filesystem e do `afterFiles` rewrite (ordem de execução do Next 16.4.1),
      // então alcança também o arquivo legado em `public/uploads/`, servido
      // estaticamente e sem passar por `pages/api/uploads/[...path].js`.
      //
      // Sem isto, um `.svg` no diretório executaria script em navegação direta:
      // o CSP da aplicação é `<meta http-equiv>` (`pages/_document.js`) e não
      // vale para uma resposta servida como documento próprio. O `nosniff` vem
      // da regra global acima.
      {
        source: '/uploads/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; sandbox" },
        ],
      },
      {
        source: '/api/uploads/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; sandbox" },
        ],
      },
      {
        source: '/entrar',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
    ];
  },
};

const DEV_ORIGIN_HOST_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
const DEV_ORIGIN_WILDCARD_PATTERN =
  /^\*{1,2}\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function parseAllowedDevOrigins(rawValue = process.env.ALLOWED_DEV_ORIGINS) {
  if (typeof rawValue !== 'string' || !rawValue.trim()) {
    return [];
  }
  const seen = new Set();
  for (const rawEntry of rawValue.split(',')) {
    const trimmed = rawEntry.trim();
    if (!trimmed) continue;

    let candidate = trimmed;
    if (/^https?:\/\//i.test(candidate)) {
      try {
        candidate = new URL(candidate).hostname;
      } catch {
        continue;
      }
    } else {
      if (candidate.includes('://')) {
        continue;
      }
      const hostAndPort = candidate.split('/')[0].trim();
      if (hostAndPort.includes(':')) {
        const colonIdx = hostAndPort.indexOf(':');
        const portPart = hostAndPort.slice(colonIdx + 1);
        const portNum = Number(portPart);
        if (!/^\d{1,5}$/.test(portPart) || portNum < 1 || portNum > 65535) {
          continue;
        }
        candidate = hostAndPort.slice(0, colonIdx).trim();
      } else {
        candidate = hostAndPort;
      }
    }

    const normalized = candidate.toLowerCase();
    if (
      !normalized ||
      (!DEV_ORIGIN_HOST_PATTERN.test(normalized) &&
        !DEV_ORIGIN_WILDCARD_PATTERN.test(normalized))
    ) {
      continue;
    }
    seen.add(normalized);
  }
  return Array.from(seen);
}

const configuredDevOrigins = parseAllowedDevOrigins();
if (configuredDevOrigins.length > 0) {
  nextConfig.allowedDevOrigins = configuredDevOrigins;
}

export default nextConfig;
