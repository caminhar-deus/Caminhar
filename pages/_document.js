import { Html, Head, Main, NextScript } from 'next/document';
import { siteConfig } from '../lib/seo/config';
import { extractCriticalCSS } from '../components/Performance/CriticalCSS';

/**
 * Documento HTML customizado e otimizado
 * 
 * Inclui:
 * - Preconnect para domínios críticos
 * - DNS prefetch
 * - CSS crítico inline (cacheado em nível de módulo)
 * - Meta tags de segurança e performance
 */

// CSS crítico cacheado em nível de módulo para evitar
// reprocessamento em cada requisição SSR (performance)
let cachedCriticalCSS = null;

export default function Document() {
  if (!cachedCriticalCSS) {
    cachedCriticalCSS = extractCriticalCSS();
  }

  return (
    <Html lang={siteConfig.language}>
      <Head>
        {/* Preconnect crítico — domínios globais usados em toda a aplicação */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.youtube.com" />
        <link rel="preconnect" href="https://img.youtube.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://open.spotify.com" />
        <link rel="preconnect" href="https://i.scdn.co" crossOrigin="anonymous" />

        {/* DNS Prefetch com fallback para navegadores que não suportam preconnect */}
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://www.youtube.com" />
        <link rel="dns-prefetch" href="https://img.youtube.com" />
        <link rel="dns-prefetch" href="https://open.spotify.com" />
        <link rel="dns-prefetch" href="https://i.scdn.co" />

        {/* Google Fonts com font-display: swap para evitar FOIT */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap"
        />

        {/* CSS Crítico Inline */}
        <style dangerouslySetInnerHTML={{ __html: cachedCriticalCSS }} id="critical-css" />

        {/* Meta tags de segurança */}
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        
        {/* Content Security Policy (ajuste conforme necessário) */}
        <meta 
          httpEquiv="Content-Security-Policy" 
          content="
            default-src 'self';
            script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.youtube.com https://open.spotify.com https://sdk.mercadopago.com https://*.mercadopago.com https://*.mercadopago.com.br https://*.mercadolibre.com https://http2.mlstatic.com https://accounts.google.com/gsi/client;
            style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style;
            font-src 'self' https://fonts.gstatic.com;
            img-src 'self' data: https: blob: https://img.youtube.com https://i.scdn.co https://*.googleusercontent.com;
            media-src 'self' https: blob:;
            connect-src 'self' https: https://accounts.google.com/gsi/;
            frame-src 'self' https://www.youtube.com https://open.spotify.com https://*.youtube.com https://*.mercadopago.com https://*.mercadopago.com.br https://*.mercadolibre.com https://*.mlstatic.com https://accounts.google.com/gsi/;
            object-src 'none';
            base-uri 'self';
            form-action 'self';
            upgrade-insecure-requests;
          "
        />

        {/* Permissions Policy */}
        <meta 
          httpEquiv="Permissions-Policy" 
          content="
            accelerometer=(),
            camera=(),
            geolocation=(),
            gyroscope=(self),
            magnetometer=(),
            microphone=(),
            usb=()
          "
        />

        {/* Favicon básico */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        
        {/* Theme Color para navegadores */}
        <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#171717" media="(prefers-color-scheme: dark)" />

        {/* Meta tags Apple */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={siteConfig.shortName} />
        
        {/* Meta tags Microsoft */}
        <meta name="application-name" content={siteConfig.name} />
        <meta name="msapplication-tooltip" content={siteConfig.description} />
        <meta name="msapplication-starturl" content="/" />
        <meta name="msapplication-navbutton-color" content="#fafafa" />

        {/* Canonical base */}
        <link rel="canonical" href={siteConfig.url} />
      </Head>
      
      <body>
        <Main />
        <NextScript />
        
        {/* Script para remover CSS crítico após carregamento */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Remove critical CSS after fonts and main CSS load
                window.addEventListener('load', function() {
                  setTimeout(function() {
                    var style = document.getElementById('critical-css');
                    if (style) {
                      style.remove();
                    }
                  }, 100);
                });
                
                // Performance marks
                if (window.performance && window.performance.mark) {
                  performance.mark('document_loaded');
                }
              })();
            `,
          }}
        />
      </body>
    </Html>
  );
}
