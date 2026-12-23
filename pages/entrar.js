import React, { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Button } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import { resolveNext } from '@/utils/resolve-next';
import { resolveRovingIndex } from '@/utils/keyboardNavigation';
import styles from './styles/CustomerPages.module.css';

const MODE_TABS = [
  { id: 'login', label: 'Já tenho conta' },
  { id: 'register', label: 'Criar conta' },
];

let googleScriptPromise = null;

function getGoogleClientId() {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '').trim();
}

function resolveGoogleButtonWidth(hostEl) {
  const measuredWidth = hostEl?.clientWidth || hostEl?.parentElement?.clientWidth || 0;
  if (measuredWidth > 0) {
    return Math.max(200, Math.min(400, Math.floor(measuredWidth)));
  }
  const viewportWidth =
    typeof window !== 'undefined' && Number.isFinite(window.innerWidth) && window.innerWidth > 0
      ? window.innerWidth
      : 0;
  if (viewportWidth > 0) {
    return Math.max(200, Math.min(360, Math.floor(viewportWidth - 96)));
  }
  return 320;
}

const GOOGLE_SCRIPT_TIMEOUT_MS = 10000;

function attachScriptListeners(scriptEl, resolve, reject) {
  let settled = false;
  let timeoutId = null;

  function cleanup() {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    scriptEl.removeEventListener('load', onLoad);
    scriptEl.removeEventListener('error', onError);
  }

  function onLoad() {
    if (settled) return;
    settled = true;
    cleanup();
    scriptEl.dataset.loaded = 'true';
    if (window.google?.accounts?.id) {
      resolve(window.google.accounts.id);
    } else {
      scriptEl.remove();
      reject(new Error('SDK do Google não inicializou corretamente.'));
    }
  }

  function onError() {
    if (settled) return;
    settled = true;
    cleanup();
    scriptEl.remove();
    reject(new Error('Não foi possível carregar o SDK do Google.'));
  }

  scriptEl.addEventListener('load', onLoad, { once: true });
  scriptEl.addEventListener('error', onError, { once: true });

  timeoutId = setTimeout(() => {
    if (settled) return;
    settled = true;
    cleanup();
    scriptEl.remove();
    reject(new Error('Tempo esgotado ao carregar o SDK do Google.'));
  }, GOOGLE_SCRIPT_TIMEOUT_MS);
}

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services disponível apenas no navegador.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (googleScriptPromise && !document.querySelector('script[data-google-gsi="true"]')) {
    googleScriptPromise = null;
  }
  if (!googleScriptPromise) {
    const currentPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-google-gsi="true"]');
      if (existing) {
        if (existing.dataset.loaded === 'true') {
          existing.remove();
        } else {
          attachScriptListeners(existing, resolve, reject);
          return;
        }
      }

      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.dataset.googleGsi = 'true';
      attachScriptListeners(script, resolve, reject);
      document.head.appendChild(script);
    }).finally(() => {
      if (googleScriptPromise === currentPromise) {
        googleScriptPromise = null;
      }
    });
    googleScriptPromise = currentPromise;
  }
  return googleScriptPromise;
}

async function fetchGoogleNonce() {
  const res = await fetch('/api/customer/auth?googleNonce=1', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Não foi possível preparar a autenticação com Google.');
  }
  const data = await res.json().catch(() => ({}));
  if (data?.authenticated) {
    return { authenticated: true, googleNonce: null };
  }
  if (typeof data?.googleNonce !== 'string' || !data.googleNonce.trim()) {
    throw new Error('Desafio de segurança do Google ausente.');
  }
  return { authenticated: false, googleNonce: data.googleNonce.trim() };
}

export default function EntrarPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [googleStatus, setGoogleStatus] = useState(() =>
    getGoogleClientId() ? 'loading' : 'unconfigured'
  );
  const [googleRetryCount, setGoogleRetryCount] = useState(0);

  const submittingRef = useRef(false);
  const googleButtonRef = useRef(null);
  const modeTabRefs = useRef({});
  const nextUrl = resolveNext(router?.query, '/minha-conta');
  const nextUrlRef = useRef(nextUrl);
  const routerRef = useRef(router);
  nextUrlRef.current = nextUrl;
  routerRef.current = router;

  useEffect(() => {
    let active = true;
    fetch('/api/customer/auth')
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.authenticated) {
          router.replace(nextUrl);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [nextUrl, router]);

  const handleGoogleCredentialResponse = useCallback(async (googleResponse) => {
    if (!googleResponse?.credential) {
      setErrorMessage(
        'Não foi possível obter a credencial do Google. Tente novamente ou use seu e-mail e senha.'
      );
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;
    setErrorMessage('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'google', credential: googleResponse.credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        submittingRef.current = false;
        setErrorMessage(data.message || 'Falha ao autenticar com Google.');
        setSubmitting(false);
        if (res.status !== 503 && res.status !== 429) {
          setGoogleRetryCount((c) => c + 1);
        }
        return;
      }
      await routerRef.current.push(nextUrlRef.current);
    } catch {
      submittingRef.current = false;
      setErrorMessage('Erro ao comunicar com o servidor durante o login com Google.');
      setSubmitting(false);
    }
  }, []);

  useEffect(() => {
    const googleClientId = getGoogleClientId();
    if (!googleClientId) {
      setGoogleStatus('unconfigured');
      return undefined;
    }

    let cancelled = false;
    setGoogleStatus('loading');

    Promise.all([loadGoogleIdentityScript(), fetchGoogleNonce()])
      .then(([googleId, nonceResult]) => {
        if (cancelled) return;
        if (nonceResult.authenticated) {
          routerRef.current.replace(nextUrlRef.current);
          return;
        }
        if (!googleButtonRef.current) return;

        googleId.initialize({
          client_id: googleClientId,
          callback: handleGoogleCredentialResponse,
          nonce: nonceResult.googleNonce,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        const buttonWidth = resolveGoogleButtonWidth(googleButtonRef.current);

        // Evita duplicação caso o React StrictMode re-execute o efeito em dev
        googleButtonRef.current.innerHTML = '';
        googleId.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          locale: 'pt-BR',
          width: buttonWidth,
        });

        setGoogleStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setGoogleStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [googleRetryCount, handleGoogleCredentialResponse]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setErrorMessage('');
    setSubmitting(true);

    try {
      const payload =
        mode === 'register'
          ? { action: 'register', name, email, phone, password }
          : { action: 'login', email, password };

      const response = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        submittingRef.current = false;
        setErrorMessage(data.message || 'Não foi possível concluir o acesso. Verifique os dados informados.');
        setSubmitting(false);
        return;
      }

      await router.push(nextUrl);
    } catch {
      submittingRef.current = false;
      setErrorMessage('Sem conexão com o servidor. Tente novamente em instantes.');
      setSubmitting(false);
    }
  };

  const selectAuthMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage('');
  };

  const handleModeTabKeyDown = (event, currentIndex) => {
    const nextIndex = resolveRovingIndex(currentIndex, MODE_TABS.length, event.key);
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextTabId = MODE_TABS[nextIndex].id;
    selectAuthMode(nextTabId);
    modeTabRefs.current[nextTabId]?.focus();
  };

  const isGoogleHostVisible = googleStatus !== 'unconfigured' && googleStatus !== 'error';
  const googleHostClassName = !isGoogleHostVisible
    ? styles.googleButtonHostHidden
    : submitting
      ? styles.googleButtonHostDisabled
      : styles.googleButtonHost;

  return (
    <div className={styles.pageWrapper}>
      <Head>
        <title>{`${mode === 'login' ? 'Entrar na Conta' : 'Criar Conta'} — O Caminhar com Deus`}</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>

      <main id="main-content" className={styles.narrowCard}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backLink}>
            <AppIcon name="chevronLeft" size={16} />
            Voltar ao site
          </Link>
        </div>

        <h1 className={styles.pageTitle}>
          {mode === 'login' ? 'Acesse sua conta' : 'Crie sua conta'}
        </h1>
        <p className={styles.pageSubtitle}>
          Acompanhe seus pedidos e compras diretas realizadas na aba Produtos Religiosos.
        </p>

        <div className={styles.modeTabs} role="tablist" aria-label="Opções de acesso">
          {MODE_TABS.map((tab, idx) => (
            <button
              key={tab.id}
              id={`tab-customer-${tab.id}`}
              ref={(el) => {
                modeTabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              aria-controls="panel-customer-auth"
              tabIndex={mode === tab.id ? 0 : -1}
              className={mode === tab.id ? styles.modeTabButtonActive : styles.modeTabButton}
              onClick={() => selectAuthMode(tab.id)}
              onKeyDown={(e) => handleModeTabKeyDown(e, idx)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          id="panel-customer-auth"
          role="tabpanel"
          aria-labelledby={`tab-customer-${mode}`}
        >
        {errorMessage && (
          <div id="customer-auth-error" className={styles.alertError} role="alert">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className={styles.formGroup}>
              <label htmlFor="customer-name" className={styles.label}>
                Nome completo
              </label>
              <input
                id="customer-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={errorMessage ? 'true' : undefined}
                aria-describedby={errorMessage ? 'customer-auth-error' : undefined}
                className={styles.input}
                placeholder="Ex.: Maria da Silva"
              />
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="customer-email" className={styles.label}>
              E-mail
            </label>
            <input
              id="customer-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errorMessage ? 'true' : undefined}
              aria-describedby={errorMessage ? 'customer-auth-error' : undefined}
              className={styles.input}
              placeholder="seuemail@exemplo.com"
            />
          </div>

          {mode === 'register' && (
            <div className={styles.formGroup}>
              <label htmlFor="customer-phone" className={styles.label}>
                Telefone / WhatsApp (opcional)
              </label>
              <input
                id="customer-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={errorMessage ? 'true' : undefined}
                aria-describedby={errorMessage ? 'customer-auth-error' : undefined}
                className={styles.input}
                placeholder="(11) 99999-9999"
              />
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="customer-password" className={styles.label}>
              Senha {mode === 'register' ? '(mínimo de 8 caracteres)' : ''}
            </label>
            <input
              id="customer-password"
              name="password"
              type="password"
              required
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={errorMessage ? 'true' : undefined}
              aria-describedby={errorMessage ? 'customer-auth-error' : undefined}
              className={styles.input}
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
          >
            {mode === 'login' ? 'Entrar' : 'Cadastrar e Continuar'}
          </Button>
        </form>
        </div>

        {googleStatus !== 'unconfigured' && <div className={styles.divider}>ou</div>}

        <div className={styles.googleSection}>
          <div
            ref={googleButtonRef}
            hidden={!isGoogleHostVisible}
            className={googleHostClassName}
            aria-busy={googleStatus === 'loading' || submitting}
            {...(submitting ? { inert: true } : {})}
          />

          {googleStatus === 'loading' && (
            <p className={styles.googleLoadingText} role="status">
              Carregando acesso com Google...
            </p>
          )}

          {googleStatus === 'error' && (
            <>
              <p className={styles.helperText} role="status">
                Não foi possível carregar o acesso com Google. Verifique sua conexão ou bloqueadores de script, ou use e-mail e senha acima.
              </p>
              <button
                type="button"
                onClick={() => {
                  setGoogleStatus('loading');
                  setGoogleRetryCount((c) => c + 1);
                }}
                disabled={submitting}
                className={styles.googleButton}
              >
                Tentar novamente com Google
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
