import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Button } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import {
  MIN_PAYMENT_METHOD_AMOUNTS,
  TRANSIENT_PAYMENT_STATUSES,
  getPaymentFeedback,
  formatCpfCnpj,
  isDebitCardEnabled,
  isValidCpfCnpjDigits,
  normalizeMercadoPagoTicketUrl,
  sanitizeExternalHttpsUrl,
} from '../../lib/payment/payment-status-messages.js';
import { resolveRovingIndex } from '../../utils/keyboardNavigation';
import { refreshCustomerSession } from '../../utils/customerSessionRefresh';
import styles from '../styles/CustomerPages.module.css';

const LOCAL_FALLBACK_INSTALLMENTS = [
  { installments: 1, recommended_message: '1x sem juros' },
  { installments: 2, recommended_message: '2x sem juros' },
  { installments: 3, recommended_message: '3x sem juros' },
];

const SDK_DEFAULT_INSTALLMENTS = [{ installments: 1, recommended_message: '1x à vista' }];

function resolveValidCheckoutProductId(rawId) {
  const candidate = Array.isArray(rawId) ? rawId[0] : rawId;
  if (candidate === undefined || candidate === null) return null;
  const trimmed = String(candidate).trim();
  return /^[1-9]\d*$/.test(trimmed) ? trimmed : null;
}

function buildSafeCheckoutNextPath(...candidates) {
  for (const candidate of candidates) {
    const validId = resolveValidCheckoutProductId(candidate);
    if (validId) return `/checkout/${validId}`;
  }
  return '/minha-conta';
}

function isIncompatibleCardType(selectedMethod, detectedType) {
  const normalizedSelected = String(selectedMethod || '').trim().toLowerCase();
  const normalizedDetected = String(detectedType || '').trim().toLowerCase();
  if (!normalizedDetected) return false;
  return (
    (normalizedSelected === 'debit_card' && normalizedDetected === 'credit_card') ||
    (normalizedSelected === 'credit_card' && normalizedDetected === 'debit_card')
  );
}

function getMpPublicKey() {
  return process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || '';
}

function generateCheckoutIdempotencyKey() {
  if (typeof globalThis?.crypto?.randomUUID === 'function') {
    return `chk_${globalThis.crypto.randomUUID()}`;
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

let mpSdkLoaderPromise = null;
let mpSdkInstance = null;
let mpSdkInstanceKey = '';
let mpSdkConstructorRef = null;

function loadMercadoPagoSdk() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Mercado Pago SDK disponível apenas no navegador.'));
  }
  if (window.MercadoPago) {
    return Promise.resolve(window.MercadoPago);
  }
  if (!mpSdkLoaderPromise) {
    mpSdkLoaderPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-mp-sdk="v2"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.MercadoPago));
        existing.addEventListener('error', () => {
          mpSdkLoaderPromise = null;
          reject(new Error('Falha ao carregar o SDK do Mercado Pago.'));
        });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://sdk.mercadopago.com/js/v2';
      script.async = true;
      script.dataset.mpSdk = 'v2';
      script.onload = () => {
        if (window.MercadoPago) resolve(window.MercadoPago);
        else {
          mpSdkLoaderPromise = null;
          reject(new Error('SDK do Mercado Pago não inicializou corretamente.'));
        }
      };
      script.onerror = () => {
        mpSdkLoaderPromise = null;
        reject(new Error('Não foi possível carregar o SDK do Mercado Pago.'));
      };
      document.head.appendChild(script);
    });
  }
  return mpSdkLoaderPromise;
}

async function getMercadoPagoInstance(publicKey) {
  const MercadoPago = await loadMercadoPagoSdk();
  if (
    !mpSdkInstance ||
    mpSdkInstanceKey !== publicKey ||
    mpSdkConstructorRef !== MercadoPago
  ) {
    mpSdkInstance = new MercadoPago(publicKey, {
      locale: 'pt-BR',
    });
    mpSdkInstanceKey = publicKey;
    mpSdkConstructorRef = MercadoPago;
  }
  return mpSdkInstance;
}

function loadMercadoPagoSecurityScript() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  if (document.querySelector('script[data-mp-security="v2"]')) {
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://www.mercadopago.com/v2/security.js';
  script.async = true;
  script.setAttribute('view', 'checkout');
  script.dataset.mpSecurity = 'v2';
  document.head.appendChild(script);
}

function getMercadoPagoDeviceSessionId() {
  if (typeof window === 'undefined') {
    return '';
  }
  const raw =
    typeof window.MP_DEVICE_SESSION_ID === 'string' ? window.MP_DEVICE_SESSION_ID.trim() : '';
  return /^[A-Za-z0-9._:-]{4,256}$/.test(raw) ? raw : '';
}

const MP_CARD_ERROR_CODE_MESSAGES = {
  '205': 'Número do cartão inválido. Confira os dígitos informados.',
  E301: 'Número do cartão inválido. Confira os dígitos informados.',
  '208': 'Mês de validade do cartão inválido.',
  '209': 'Ano de validade do cartão inválido.',
  '325': 'Mês de validade do cartão inválido.',
  '326': 'Ano de validade do cartão inválido.',
  '224': 'Código de segurança (CVV) inválido.',
  E302: 'Código de segurança (CVV) inválido.',
  '212': 'Tipo de documento (CPF/CNPJ) inválido.',
  '214': 'Informe o CPF ou CNPJ do titular do cartão.',
  '322': 'Tipo de documento (CPF/CNPJ) inválido.',
  '324': 'CPF ou CNPJ do titular recusado pelo Mercado Pago. Confira os dígitos informados.',
  '221': 'Informe o nome impresso no cartão.',
  '316': 'Nome impresso no cartão inválido.',
};

function extractCheckoutErrorMessage(err) {
  if (!err) {
    return 'Falha de comunicação ao processar o pagamento. Tente novamente.';
  }
  if (typeof err === 'string') {
    if (err.includes('SSL certificate is required')) {
      return 'Para pagamentos com cartão em ambiente de testes sem HTTPS, acesse via http://localhost:3000 (ou utilize conexão segura HTTPS).';
    }
    return err;
  }
  if (Array.isArray(err) && err.length > 0) {
    const first = err[0];
    const code = String(first?.code || '').trim();
    if (code && MP_CARD_ERROR_CODE_MESSAGES[code]) {
      return MP_CARD_ERROR_CODE_MESSAGES[code];
    }
    return (
      first?.description ||
      first?.message ||
      'Os dados do cartão foram recusados na validação do Mercado Pago. Confira os campos informados.'
    );
  }
  if (typeof err === 'object') {
    if (Array.isArray(err.cause) && err.cause.length > 0) {
      return extractCheckoutErrorMessage(err.cause);
    }
    if (typeof err.message === 'string' && err.message.trim()) {
      return extractCheckoutErrorMessage(err.message);
    }
  }
  return 'Falha de comunicação ao processar o pagamento. Tente novamente.';
}

async function tokenizeCardWithMercadoPago(mp, publicKey, cardPayload) {
  try {
    return await mp.createCardToken(cardPayload);
  } catch (sdkErr) {
    const rawMsg = typeof sdkErr === 'string' ? sdkErr : String(sdkErr?.message || '');
    const isNonProduction = process.env.NODE_ENV !== 'production';
    const isLocalHttpOrigin =
      typeof window !== 'undefined' &&
      window.location?.protocol === 'http:' &&
      (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1');

    if (
      rawMsg.includes('SSL certificate is required') &&
      isNonProduction &&
      isLocalHttpOrigin &&
      publicKey
    ) {
      const tokenUrl = `https://api.mercadopago.com/v1/card_tokens?public_key=${encodeURIComponent(publicKey)}`;
      const tokenRes = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          card_number: cardPayload.cardNumber,
          expiration_month: parseInt(cardPayload.cardExpirationMonth, 10),
          expiration_year: parseInt(cardPayload.cardExpirationYear, 10),
          security_code: cardPayload.securityCode,
          cardholder: {
            name: cardPayload.cardholderName,
            identification: {
              type: cardPayload.identificationType,
              number: cardPayload.identificationNumber,
            },
          },
        }),
      });
      const tokenJson = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenJson?.id) {
        throw tokenJson?.cause || tokenJson?.message || sdkErr;
      }
      return tokenJson;
    }
    throw sdkErr;
  }
}

function formatCardNumberInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function parseCardExpiry(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length !== 4 && digits.length !== 6) return null;
  const month = parseInt(digits.slice(0, 2), 10);
  const rawYear = digits.slice(2);
  const yearNum = rawYear.length === 2 ? 2000 + parseInt(rawYear, 10) : parseInt(rawYear, 10);
  if (Number.isNaN(month) || month < 1 || month > 12 || Number.isNaN(yearNum)) return null;
  const now = new Date();
  if (yearNum < now.getFullYear()) return null;
  if (yearNum === now.getFullYear() && month < now.getMonth() + 1) return null;
  return {
    month: String(month).padStart(2, '0'),
    year: String(yearNum),
  };
}

const PAYMENT_METHODS = [
  { id: 'pix', label: 'PIX (aprovação imediata)', icon: 'zap' },
  { id: 'credit_card', label: 'Cartão de crédito', icon: 'creditCard' },
  { id: 'debit_card', label: 'Cartão de débito', icon: 'creditCard' },
  { id: 'ticket', label: 'Boleto bancário', icon: 'fileText' },
];

function formatBrl(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
}

function estimateShipping(product, quantity) {
  if (!product || product.shipping_type === 'free') return 0;
  const base = Number(product.shipping_cost || 0);
  if (product.shipping_type === 'fixed') return base;
  if (product.shipping_type === 'calculated') {
    const start = base > 0 ? base : 19.9;
    return Number((start + Math.max(0, Number(quantity || 1) - 1) * 4.5).toFixed(2));
  }
  return 0;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { id } = router?.query || {};

  const [customer, setCustomer] = useState(null);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setErrorRaw] = useState('');
  const [errorAction, setErrorAction] = useState(null);
  const [invalidField, setInvalidField] = useState('');
  const setError = useCallback((message, action = null) => {
    setErrorRaw(message || '');
    setErrorAction(message ? action : null);
    setInvalidField('');
  }, []);
  const setValidationError = useCallback((message, fieldId = '') => {
    setErrorRaw(message || '');
    setErrorAction(null);
    setInvalidField(message ? fieldId : '');
  }, []);

  const [quantity, setQuantity] = useState(1);
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [payerDocument, setPayerDocument] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardSecurityCode, setCardSecurityCode] = useState('');
  const [installments, setInstallments] = useState('1');
  const [detectedCardMethod, setDetectedCardMethod] = useState(null);
  const [installmentOptions, setInstallmentOptions] = useState(() =>
    getMpPublicKey() ? SDK_DEFAULT_INSTALLMENTS : LOCAL_FALLBACK_INSTALLMENTS
  );
  const [copiedField, setCopiedField] = useState('');

  const debitCardEnabled = isDebitCardEnabled(process.env.NEXT_PUBLIC_MP_ENABLE_DEBIT_CARD);
  const availablePaymentMethods = useMemo(
    () =>
      debitCardEnabled
        ? PAYMENT_METHODS
        : PAYMENT_METHODS.filter((method) => method.id !== 'debit_card'),
    [debitCardEnabled]
  );

  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [statusCheckMessage, setStatusCheckMessage] = useState('');
  const checkoutAttemptKeyRef = useRef('');
  const paymentRadioRefs = useRef({});

  useEffect(() => {
    checkoutAttemptKeyRef.current = generateCheckoutIdempotencyKey();
  }, [id, quantity, paymentMethod]);

  useEffect(() => {
    if (getMpPublicKey()) {
      loadMercadoPagoSecurityScript();
    }
  }, []);

  const clearSensitiveCardFields = useCallback(() => {
    setCardNumber('');
    setCardExpiry('');
    setCardSecurityCode('');
    setDetectedCardMethod(null);
    setInstallments('1');
    setInstallmentOptions(
      getMpPublicKey() ? SDK_DEFAULT_INSTALLMENTS : LOCAL_FALLBACK_INSTALLMENTS
    );
  }, []);

  useEffect(() => {
    if (!debitCardEnabled && paymentMethod === 'debit_card') {
      clearSensitiveCardFields();
      setPaymentMethod('pix');
    }
  }, [debitCardEnabled, paymentMethod, clearSensitiveCardFields]);

  const verifyOrderStatus = useCallback(
    async ({ silent = false } = {}) => {
      if (!completedOrder?.id) return;
      if (!silent) {
        setVerifyingPayment(true);
        setStatusCheckMessage('');
      }
      try {
        const forceSuffix = silent ? '' : '&force=1';
        const orderQueryUrl = `/api/customer/orders?orderId=${encodeURIComponent(
          completedOrder.id
        )}${forceSuffix}`;
        let res = await fetch(orderQueryUrl);

        if (res.status === 401) {
          const nextPath = buildSafeCheckoutNextPath(router.query?.id, product?.id, id);
          const loginPath = `/entrar?next=${encodeURIComponent(nextPath)}`;
          const refreshResult = await refreshCustomerSession();

          if (refreshResult.status === 'refreshed') {
            res = await fetch(orderQueryUrl);
            if (res.status === 401) {
              await router.replace(loginPath);
              return;
            }
          } else if (refreshResult.status === 'unauthenticated') {
            await router.replace(loginPath);
            return;
          } else {
            if (!silent) {
              setStatusCheckMessage(refreshResult.message);
            }
            return;
          }
        }

        if (!res.ok) {
          if (!silent) {
            setStatusCheckMessage('Não foi possível consultar o status agora. Tente em instantes.');
          }
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (data?.order) {
          setCompletedOrder(data.order);
          const nextStatus = data.order.payment_status || 'pending';
          if (!silent && TRANSIENT_PAYMENT_STATUSES.has(nextStatus)) {
            setStatusCheckMessage(
              'Pagamento ainda pendente de confirmação no Mercado Pago. Se você acabou de pagar, aguarde alguns segundos e tente novamente.'
            );
          } else if (!TRANSIENT_PAYMENT_STATUSES.has(nextStatus)) {
            setStatusCheckMessage('');
          }
        }
      } catch {
        if (!silent) {
          setStatusCheckMessage('Falha de conexão ao verificar pagamento.');
        }
      } finally {
        if (!silent) {
          setVerifyingPayment(false);
        }
      }
    },
    [completedOrder?.id, id, product?.id, router]
  );

  useEffect(() => {
    if (!completedOrder?.id) return undefined;
    const status = completedOrder.payment_status || 'pending';
    const isTransient = TRANSIENT_PAYMENT_STATUSES.has(status);
    const shouldAutoPoll =
      isTransient && (completedOrder.payment_method === 'pix' || status !== 'pending');
    if (!shouldAutoPoll) return undefined;

    let attempts = 0;
    const MAX_POLL_ATTEMPTS = 36;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      attempts += 1;
      verifyOrderStatus({ silent: true });
      if (attempts >= MAX_POLL_ATTEMPTS) {
        clearInterval(timer);
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [completedOrder?.id, completedOrder?.payment_status, completedOrder?.payment_method, verifyOrderStatus]);

  useEffect(() => {
    if (!router.isReady) return;
    const validProductId = resolveValidCheckoutProductId(id);
    if (!validProductId) {
      setProduct(null);
      setError(
        'Endereço de checkout inválido. Acesse a aba Produtos Religiosos e clique em "Comprar" no produto desejado.'
      );
      setLoading(false);
      return;
    }

    let active = true;
    async function loadCheckoutContext() {
      setLoading(true);
      setError('');
      try {
        const authRes = await fetch('/api/customer/auth');
        const authData = await authRes.json().catch(() => ({}));
        if (authRes.status === 429 || authRes.status >= 500) {
          if (active) {
            setError(
              authData?.message ||
                'Não foi possível verificar sua sessão no momento. Tente novamente em instantes.'
            );
          }
          return;
        }
        if (!authRes.ok || !authData.authenticated) {
          router.replace(`/entrar?next=${encodeURIComponent(`/checkout/${validProductId}`)}`);
          return;
        }
        if (!active) return;
        setCustomer(authData.customer);

        const defaultAddr = authData.customer?.default_address;
        if (defaultAddr) {
          setCep(defaultAddr.cep || '');
          setStreet(defaultAddr.street || '');
          setNumber(defaultAddr.number || '');
          setComplement(defaultAddr.complement || '');
          setNeighborhood(defaultAddr.neighborhood || '');
          setCity(defaultAddr.city || '');
          setStateUf(defaultAddr.state || '');
        }

        const prodRes = await fetch(`/api/checkout?productId=${encodeURIComponent(validProductId)}`);
        const prodData = await prodRes.json().catch(() => ({}));
        if (!prodRes.ok || !prodData.product) {
          setError(prodData.message || 'Produto indisponível para compra direta.');
          setLoading(false);
          return;
        }
        if (active) {
          setProduct(prodData.product);
        }
      } catch {
        if (active) {
          setError('Erro de conexão ao carregar o checkout.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCheckoutContext();
    return () => {
      active = false;
    };
  }, [id, router, router.isReady]);

  const shippingValue = useMemo(() => estimateShipping(product, quantity), [product, quantity]);
  const subtotalValue = useMemo(() => Number(product?.price || 0) * Number(quantity || 1), [product, quantity]);
  const totalValue = useMemo(() => subtotalValue + shippingValue, [subtotalValue, shippingValue]);
  const cardBin = useMemo(() => {
    const digits = cardNumber.replace(/\D/g, '');
    return digits.length >= 6 ? digits.slice(0, 6) : '';
  }, [cardNumber]);

  useEffect(() => {
    const isCard = paymentMethod === 'credit_card' || paymentMethod === 'debit_card';
    const mpPublicKey = getMpPublicKey();
    if (!isCard || !mpPublicKey || !cardBin) {
      setDetectedCardMethod(null);
      setInstallments('1');
      setInstallmentOptions(
        mpPublicKey ? SDK_DEFAULT_INSTALLMENTS : LOCAL_FALLBACK_INSTALLMENTS
      );
      return undefined;
    }

    let active = true;
    setInstallments('1');
    setInstallmentOptions(SDK_DEFAULT_INSTALLMENTS);

    async function detectBinDetails() {
      try {
        const mp = await getMercadoPagoInstance(mpPublicKey);
        if (!active) return;
        const pmResponse = await mp.getPaymentMethods({ bin: cardBin });
        const results = pmResponse?.results || [];
        if (!active || results.length === 0) return;

        const desiredType = paymentMethod === 'debit_card' ? 'debit_card' : 'credit_card';
        const exactMatch = results.find((r) => r.payment_type_id === desiredType);
        const fallbackPrepaid =
          paymentMethod === 'debit_card'
            ? results.find((r) => r.payment_type_id === 'prepaid_card')
            : null;
        const chosen = exactMatch || fallbackPrepaid || results[0];

        setDetectedCardMethod({
          id: chosen.id,
          name: chosen.name,
          paymentTypeId: chosen.payment_type_id,
          issuerId: chosen.issuer?.id || null,
          typeMismatch: Boolean(desiredType && chosen.payment_type_id !== desiredType),
        });

        if (
          paymentMethod === 'credit_card' &&
          totalValue >= MIN_PAYMENT_METHOD_AMOUNTS.credit_card &&
          typeof mp.getInstallments === 'function'
        ) {
          try {
            const instResult = await mp.getInstallments({
              amount: String(totalValue.toFixed(2)),
              bin: cardBin,
              paymentTypeId: chosen.payment_type_id || 'credit_card',
            });
            const costs = instResult?.[0]?.payer_costs;
            if (active && Array.isArray(costs) && costs.length > 0) {
              const mapped = costs.slice(0, 12).map((c) => ({
                installments: c.installments,
                recommended_message: c.recommended_message || `${c.installments}x`,
              }));
              setInstallmentOptions(mapped);
              setInstallments((prev) =>
                mapped.some((o) => String(o.installments) === String(prev))
                  ? prev
                  : String(mapped[0].installments)
              );
            }
          } catch {
            // Mantém opções padrão de parcelamento se consulta falhar
          }
        }
      } catch {
        // Ignora erro silencioso de detecção de BIN até o envio
      }
    }

    detectBinDetails();
    return () => {
      active = false;
    };
  }, [cardBin, paymentMethod, totalValue]);

  const handleCopyText = async (key, text) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedField(key);
        setTimeout(() => setCopiedField(''), 2500);
      }
    } catch {
      setCopiedField('');
    }
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;

    setError('');
    const requiredAddressChecks = [
      ['checkout-cep', cep.replace(/\D/g, '').length >= 8],
      ['checkout-state', stateUf.trim().length === 2],
      ['checkout-street', street.trim().length >= 2],
      ['checkout-number', Boolean(number.trim())],
      ['checkout-neighborhood', neighborhood.trim().length >= 2],
      ['checkout-city', city.trim().length >= 2],
    ];
    const invalidAddressEntry = requiredAddressChecks.find(([, valid]) => !valid);
    if (invalidAddressEntry) {
      setValidationError(
        'Preencha todos os campos obrigatórios do endereço de entrega (CEP, UF, rua, número, bairro e cidade).',
        invalidAddressEntry[0]
      );
      return;
    }

    const docDigits = payerDocument.replace(/\D/g, '');
    if (!isValidCpfCnpjDigits(docDigits)) {
      setValidationError(
        'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para emitir a cobrança.',
        'payer-document'
      );
      return;
    }

    const minAmount = MIN_PAYMENT_METHOD_AMOUNTS[paymentMethod] || 0.01;
    if (totalValue < minAmount) {
      const methodLabel =
        paymentMethod === 'ticket'
          ? 'Boleto Bancário'
          : paymentMethod === 'debit_card'
          ? 'Cartão de Débito'
          : 'Cartão de Crédito';
      setError(
        `O valor total do pedido (${formatBrl(totalValue)}) é inferior ao mínimo exigido pelo Mercado Pago para ${methodLabel} (${formatBrl(minAmount)}). Selecione PIX (mínimo de R$ 0,01) ou aumente a quantidade/valor do produto.`
      );
      return;
    }

    const isCard = paymentMethod === 'credit_card' || paymentMethod === 'debit_card';
    const cardDigits = cardNumber.replace(/\D/g, '');
    const parsedExpiry = isCard ? parseCardExpiry(cardExpiry) : null;
    const cvvDigits = cardSecurityCode.replace(/\D/g, '');

    if (isCard) {
      if (!cardHolderName.trim()) {
        setValidationError('Informe o nome impresso no cartão.', 'card-holder');
        return;
      }
      if (cardDigits.length < 13 || cardDigits.length > 19) {
        setValidationError('Número do cartão inválido. Confira os dígitos informados.', 'card-number');
        return;
      }
      if (!parsedExpiry) {
        setValidationError('Validade do cartão inválida ou expirada (use MM/AA).', 'card-expiry');
        return;
      }
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        setValidationError('Código de segurança (CVV) inválido.', 'card-cvv');
        return;
      }
    }

    setSubmitting(true);
    try {
      let paymentDetails = {
        payerDocument: docDigits,
      };

      if (isCard) {
        const mpPublicKey = getMpPublicKey();
        if (mpPublicKey) {
          const mp = await getMercadoPagoInstance(mpPublicKey);

          let methodId = detectedCardMethod?.id;
          let paymentTypeId = detectedCardMethod?.paymentTypeId;
          let issuerId = detectedCardMethod?.issuerId;
          if (!methodId) {
            const pmResponse = await mp.getPaymentMethods({ bin: cardDigits.slice(0, 6) });
            const results = pmResponse?.results || [];
            const desiredType = paymentMethod === 'debit_card' ? 'debit_card' : 'credit_card';
            const chosen =
              results.find((r) => r.payment_type_id === desiredType) ||
              (paymentMethod === 'debit_card'
                ? results.find((r) => r.payment_type_id === 'prepaid_card')
                : null) ||
              results[0];
            if (!chosen?.id) {
              throw new Error(
                'Não foi possível identificar a bandeira do cartão no Mercado Pago. Confira o número digitado.'
              );
            }
            methodId = chosen.id;
            paymentTypeId = chosen.payment_type_id || null;
            issuerId = chosen.issuer?.id || null;
          }

          if (isIncompatibleCardType(paymentMethod, paymentTypeId)) {
            setValidationError(
              'Este cartão pertence a outra modalidade (crédito/débito). Selecione a opção correspondente antes de continuar.',
              'card-number'
            );
            setSubmitting(false);
            return;
          }

          const tokenData = await tokenizeCardWithMercadoPago(mp, mpPublicKey, {
            cardNumber: cardDigits,
            cardholderName: cardHolderName.trim(),
            cardExpirationMonth: parsedExpiry.month,
            cardExpirationYear: parsedExpiry.year,
            securityCode: cvvDigits,
            identificationType: docDigits.length > 11 ? 'CNPJ' : 'CPF',
            identificationNumber: docDigits,
          });

          if (!tokenData?.id) {
            throw new Error('Não foi possível gerar o token seguro do cartão no Mercado Pago.');
          }

          paymentDetails = {
            payerDocument: docDigits,
            cardHolderName: cardHolderName.trim(),
            lastFourDigits: cardDigits.slice(-4),
            token: tokenData.id,
            paymentMethodId: methodId,
            paymentTypeId: paymentTypeId || undefined,
            issuerId: issuerId || undefined,
            installments: paymentMethod === 'debit_card' ? 1 : Number(installments) || 1,
          };
        } else {
          // Fallback local para testes automatizados / desenvolvimento sem chave pública MP
          paymentDetails = {
            payerDocument: docDigits,
            cardHolderName: cardHolderName.trim(),
            lastFourDigits: cardDigits.slice(-4),
            paymentMethodId: paymentMethod === 'debit_card' ? 'debelo' : 'visa',
            installments: paymentMethod === 'debit_card' ? 1 : Number(installments) || 1,
          };
        }
      }

      const idempotencyKey =
        checkoutAttemptKeyRef.current || generateCheckoutIdempotencyKey();
      checkoutAttemptKeyRef.current = idempotencyKey;

      const checkoutPayload = {
        productId: product.id,
        quantity,
        deliveryAddress: {
          cep,
          street,
          number,
          complement,
          neighborhood,
          city,
          state: stateUf.toUpperCase(),
        },
        paymentMethod,
        paymentDetails,
      };

      const deviceSessionId = getMercadoPagoDeviceSessionId();
      const postCheckout = () =>
        fetch('/api/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': idempotencyKey,
            ...(deviceSessionId ? { 'X-Meli-Session-Id': deviceSessionId } : {}),
          },
          body: JSON.stringify(checkoutPayload),
        });

      let response = await postCheckout();
      let data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        const nextPath = buildSafeCheckoutNextPath(router.query?.id, product?.id, id);
        const loginPath = `/entrar?next=${encodeURIComponent(nextPath)}`;
        const refreshResult = await refreshCustomerSession();

        if (refreshResult.status === 'refreshed') {
          response = await postCheckout();
          data = await response.json().catch(() => ({}));
          if (response.status === 401) {
            await router.replace(loginPath);
            return;
          }
          // Repetição concluída: segue para o tratamento normal abaixo.
        } else if (refreshResult.status === 'unauthenticated') {
          await router.replace(loginPath);
          return;
        } else {
          setError(refreshResult.message);
          return;
        }
      }

      if (!response.ok) {
        const isConflict = response.status === 409;
        const isServiceUnavailable = response.status === 503;
        if (response.status >= 400 && response.status < 500 && !isConflict) {
          checkoutAttemptKeyRef.current = generateCheckoutIdempotencyKey();
        }

        if (isConflict) {
          setError(
            data?.message ||
              'Pedido em processamento. Aguarde alguns segundos e consulte Minha Conta antes de tentar novamente.',
            { href: '/minha-conta', label: 'Ir para Minha Conta' }
          );
          return;
        }

        if (isServiceUnavailable) {
          setError(
            data?.message ||
              'Não foi possível confirmar o registro do pedido agora. Consulte Minha Conta antes de tentar novamente.',
            { href: '/minha-conta', label: 'Consultar Minha Conta' }
          );
          return;
        }

        setError(data?.message || 'Não foi possível concluir o pedido. Verifique os campos informados.');
        return;
      }

      clearSensitiveCardFields();
      checkoutAttemptKeyRef.current = generateCheckoutIdempotencyKey();
      setStatusCheckMessage('');
      setCompletedOrder(data.order);
    } catch (submitError) {
      setError(extractCheckoutErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const selectPaymentMethod = (nextMethodId) => {
    if (nextMethodId !== paymentMethod) {
      clearSensitiveCardFields();
    }
    setPaymentMethod(nextMethodId);
    setError('');
  };

  const handlePaymentMethodKeyDown = (event, currentIndex) => {
    const nextIndex = resolveRovingIndex(
      currentIndex,
      availablePaymentMethods.length,
      event.key,
      { includeVertical: true }
    );
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextMethod = availablePaymentMethods[nextIndex];
    selectPaymentMethod(nextMethod.id);
    paymentRadioRefs.current[nextMethod.id]?.focus();
  };

  const getFieldA11yProps = (fieldId, helperId) => {
    const isInvalid = Boolean(error && invalidField === fieldId);
    const describedBy = [helperId, isInvalid ? 'checkout-form-error' : null]
      .filter(Boolean)
      .join(' ');
    return {
      ...(isInvalid ? { 'aria-invalid': 'true' } : {}),
      ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    };
  };

  return (
    <div className={styles.pageWrapper}>
      <Head>
        <title>Finalizar Compra — O Caminhar com Deus</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>

      <main id="main-content" className={styles.container}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backLink}>
            <AppIcon name="chevronLeft" size={16} />
            Voltar para Produtos Religiosos
          </Link>
          {customer && (
            <Link href="/minha-conta" className={styles.backLink}>
              Minha Conta ({customer.name})
            </Link>
          )}
        </div>

        {loading && (
          <div className={styles.sectionCard}>
            <h1 className={styles.pageTitle}>Finalizar Compra</h1>
            <p className={styles.pageSubtitle} role="status">
              Preparando seu checkout seguro...
            </p>
          </div>
        )}

        {!loading && error && !product && (
          <div className={styles.sectionCard}>
            <h1 className={styles.pageTitle}>Não foi possível carregar o checkout</h1>
            <div className={styles.alertError} role="alert">
              <span>{error}</span>
              {errorAction?.href && (
                <>
                  {' '}
                  <Link href={errorAction.href} className={styles.inlineLink}>
                    {errorAction.label || 'Minha Conta'}
                  </Link>
                </>
              )}
            </div>
            <Link href="/" className={styles.backLink}>
              Voltar para a vitrine
            </Link>
          </div>
        )}

        {!loading && completedOrder && (() => {
          const feedback = getPaymentFeedback(completedOrder);
          const alertClass =
            feedback.tone === 'success'
              ? styles.alertSuccess
              : feedback.tone === 'error'
                ? styles.alertError
                : feedback.tone === 'warning'
                  ? styles.alertWarning
                  : styles.alertInfo;

          const isFailed =
            completedOrder.payment_status === 'rejected' ||
            completedOrder.payment_status === 'cancelled';
          const isTransient = TRANSIENT_PAYMENT_STATUSES.has(completedOrder.payment_status);

          return (
            <div className={styles.sectionCard}>
              <h1 className={styles.pageTitle}>Resumo do Pagamento (Mercado Pago)</h1>
              <p className={styles.pageSubtitle}>
                Produto: <strong>{completedOrder.product_name}</strong> ({completedOrder.quantity} un.) — Total:{' '}
                <strong>{completedOrder.formatted_total_amount}</strong>
              </p>

              <div className={alertClass} role={isFailed ? 'alert' : 'status'}>
                <h2 className={styles.alertTitle}>{feedback.title}</h2>
                <div className={styles.mt4}>{feedback.description}</div>
              </div>

              {completedOrder.payment_method === 'pix' &&
                completedOrder.payment_status === 'pending' &&
                completedOrder.payment_payload?.qr_code && (
                  <div className={styles.pixBox}>
                    <h2 className={styles.sectionTitle}>Pague via PIX</h2>
                    {completedOrder.payment_payload.qr_code_base64 && (
                      <img
                        src={`data:image/png;base64,${completedOrder.payment_payload.qr_code_base64}`}
                        alt="QR Code PIX para pagamento do pedido"
                        className={styles.qrImage}
                      />
                    )}
                    <p className={styles.pageSubtitle}>
                      Escaneie o QR Code ou copie o código PIX Copia e Cola abaixo e pague no aplicativo do seu banco:
                    </p>
                    <div className={styles.codeBox}>{completedOrder.payment_payload.qr_code}</div>
                    <div className={styles.actionRow}>
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        className={styles.touchButton}
                        onClick={() => handleCopyText('pix', completedOrder.payment_payload.qr_code)}
                      >
                        <AppIcon name="clipboard" size={16} />
                        {copiedField === 'pix' ? 'Código PIX copiado!' : 'Copiar código PIX'}
                      </Button>
                      {completedOrder.payment_payload.ticket_url && (
                        <a
                          href={normalizeMercadoPagoTicketUrl(completedOrder.payment_payload.ticket_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.actionLink}
                        >
                          <AppIcon name="externalLink" size={16} />
                          Abrir comprovante/QR no Mercado Pago
                        </a>
                      )}
                    </div>
                  </div>
                )}

              {completedOrder.payment_method === 'ticket' &&
                completedOrder.payment_status === 'pending' && (
                  <div className={styles.pixBox}>
                    <h2 className={styles.sectionTitle}>Boleto Bancário Gerado</h2>
                    {completedOrder.payment_payload?.digitable_line && (
                      <>
                        <p className={styles.pageSubtitle}>Linha digitável do boleto:</p>
                        <div className={styles.codeBox}>{completedOrder.payment_payload.digitable_line}</div>
                      </>
                    )}
                    <div className={styles.actionRow}>
                      {completedOrder.payment_payload?.digitable_line && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="md"
                          className={styles.touchButton}
                          onClick={() =>
                            handleCopyText('boleto', completedOrder.payment_payload.digitable_line)
                          }
                        >
                          <AppIcon name="clipboard" size={16} />
                          {copiedField === 'boleto' ? 'Linha copiada!' : 'Copiar linha digitável'}
                        </Button>
                      )}
                      {completedOrder.payment_payload?.ticket_url && (
                        <a
                          href={normalizeMercadoPagoTicketUrl(completedOrder.payment_payload.ticket_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.actionLink}
                        >
                          <AppIcon name="externalLink" size={16} />
                          Abrir boleto para pagamento
                        </a>
                      )}
                    </div>
                  </div>
                )}

              {TRANSIENT_PAYMENT_STATUSES.has(completedOrder.payment_status) &&
                completedOrder.payment_payload?.status_detail === 'pending_challenge' && (() => {
                  const safeThreeDsUrl = sanitizeExternalHttpsUrl(
                    completedOrder.payment_payload?.three_ds_url
                  );
                  return (
                    <div className={styles.pixBox}>
                      <h2 className={styles.sectionTitle}>Verificação de Segurança 3DS</h2>
                      <p className={styles.pageSubtitle}>
                        Seu banco solicitou a conclusão da autenticação 3DS para confirmar este pagamento.
                      </p>
                      {safeThreeDsUrl && (
                        <div className={styles.actionRow}>
                          <a
                            href={safeThreeDsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.actionLink}
                          >
                            <AppIcon name="externalLink" size={16} />
                            Concluir verificação 3DS no banco
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {statusCheckMessage && (
                <div className={`${styles.alertInfo} ${styles.mt4}`} role="status">
                  {statusCheckMessage}
                </div>
              )}

              <div className={styles.actionRow}>
                {isTransient && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    className={styles.touchButton}
                    loading={verifyingPayment}
                    onClick={() => verifyOrderStatus({ silent: false })}
                  >
                    <AppIcon name="refresh" size={16} />
                    Verificar pagamento agora
                  </Button>
                )}
                {isFailed && (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    className={styles.touchButton}
                    onClick={() => {
                      clearSensitiveCardFields();
                      checkoutAttemptKeyRef.current = generateCheckoutIdempotencyKey();
                      setCompletedOrder(null);
                      setStatusCheckMessage('');
                      setError('');
                    }}
                  >
                    <AppIcon name="refresh" size={16} />
                    Tentar outro meio de pagamento
                  </Button>
                )}
                <Link href="/minha-conta" className={styles.backLink}>
                  Acompanhar meu pedido em Minha Conta
                </Link>
              </div>
            </div>
          );
        })()}

        {!loading && product && !completedOrder && (
          <form onSubmit={handleCheckoutSubmit} noValidate className={styles.checkoutGrid}>
            <div>
              <section className={styles.sectionCard} aria-labelledby="shipping-heading">
                <h1 id="shipping-heading" className={styles.sectionTitle}>
                  1. Endereço de Entrega
                </h1>

                <div className={styles.formGrid}>
                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-cep" className={styles.label}>
                      CEP
                    </label>
                    <input
                      id="checkout-cep"
                      name="cep"
                      type="text"
                      required
                      inputMode="numeric"
                      autoComplete="postal-code"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      placeholder="00000-000"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-cep')}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-state" className={styles.label}>
                      Estado (UF)
                    </label>
                    <input
                      id="checkout-state"
                      name="state"
                      type="text"
                      required
                      maxLength={2}
                      autoComplete="address-level1"
                      value={stateUf}
                      onChange={(e) => setStateUf(e.target.value)}
                      placeholder="SP"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-state')}
                    />
                  </div>

                  <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                    <label htmlFor="checkout-street" className={styles.label}>
                      Rua / Logradouro
                    </label>
                    <input
                      id="checkout-street"
                      name="street"
                      type="text"
                      required
                      autoComplete="address-line1"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Rua Exemplo"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-street')}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-number" className={styles.label}>
                      Número
                    </label>
                    <input
                      id="checkout-number"
                      name="number"
                      type="text"
                      required
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      placeholder="123"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-number')}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-complement" className={styles.label}>
                      Complemento (opcional)
                    </label>
                    <input
                      id="checkout-complement"
                      name="complement"
                      type="text"
                      autoComplete="address-line2"
                      value={complement}
                      onChange={(e) => setComplement(e.target.value)}
                      placeholder="Apto, Bloco..."
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-neighborhood" className={styles.label}>
                      Bairro
                    </label>
                    <input
                      id="checkout-neighborhood"
                      name="neighborhood"
                      type="text"
                      required
                      autoComplete="address-level3"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="Centro"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-neighborhood')}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="checkout-city" className={styles.label}>
                      Cidade
                    </label>
                    <input
                      id="checkout-city"
                      name="city"
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="São Paulo"
                      className={styles.input}
                      {...getFieldA11yProps('checkout-city')}
                    />
                  </div>
                </div>
              </section>

              <section className={styles.sectionCard} aria-labelledby="payment-heading">
                <h2 id="payment-heading" className={styles.sectionTitle}>
                  2. Forma de Pagamento (Mercado Pago)
                </h2>

                <div className={styles.formGroup}>
                  <label htmlFor="payer-document" className={styles.label}>
                    CPF ou CNPJ do titular / pagador
                  </label>
                  <input
                    id="payer-document"
                    name="payer_document"
                    type="text"
                    required
                    inputMode="numeric"
                    value={payerDocument}
                    onChange={(e) => setPayerDocument(formatCpfCnpj(e.target.value))}
                    className={styles.input}
                    placeholder="000.000.000-00"
                    autoComplete="off"
                    {...getFieldA11yProps('payer-document', 'payer-document-helper')}
                  />
                  <span id="payer-document-helper" className={styles.helperText}>
                    Obrigatório pelo Mercado Pago para emissão de boleto, PIX e validação antifraude do cartão.
                  </span>
                </div>

                <div className={styles.paymentMethodGrid} role="radiogroup" aria-label="Forma de pagamento">
                  {availablePaymentMethods.map((pm, idx) => (
                    <button
                      key={pm.id}
                      ref={(el) => {
                        paymentRadioRefs.current[pm.id] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === pm.id}
                      tabIndex={paymentMethod === pm.id ? 0 : -1}
                      className={
                        paymentMethod === pm.id ? styles.paymentMethodOptionActive : styles.paymentMethodOption
                      }
                      onClick={() => selectPaymentMethod(pm.id)}
                      onKeyDown={(e) => handlePaymentMethodKeyDown(e, idx)}
                    >
                      <AppIcon name={pm.icon} size={18} />
                      {pm.label}
                    </button>
                  ))}
                </div>

                {debitCardEnabled && paymentMethod === 'debit_card' && (
                  <div className={`${styles.alertInfo} ${styles.mt3}`} role="note">
                    Cartão de débito online na Orders API (Elo e débito virtual Caixa, ou cartão pré-pago)
                    depende de habilitação comercial do emissor e da conta recebedora. Caso o banco não
                    autorize, utilize PIX ou cartão de crédito.
                  </div>
                )}

                {totalValue < (MIN_PAYMENT_METHOD_AMOUNTS[paymentMethod] || 0.01) && (() => {
                  const minRequired = MIN_PAYMENT_METHOD_AMOUNTS[paymentMethod] || 0.01;
                  const unitPrice = Number(product.price || 0);
                  const minUnitsNeeded = unitPrice > 0 ? Math.ceil(minRequired / unitPrice) : 0;
                  const canAdjustQuantity = minUnitsNeeded > 1 && minUnitsNeeded <= Number(product.stock || 0);
                  return (
                    <div className={`${styles.alertWarning} ${styles.mt3}`} role="status">
                      <div>
                        <strong>Valor mínimo do Mercado Pago para esta modalidade: {formatBrl(minRequired)}</strong>
                        <div className={styles.mt4}>
                          O total atual ({formatBrl(totalValue)}) está abaixo do mínimo exigido pelo Mercado Pago para{' '}
                          {paymentMethod === 'ticket' ? 'Boleto Bancário' : 'pagamento com cartão'}. Para concluir com{' '}
                          {formatBrl(totalValue)}, selecione <strong>PIX</strong>, altere o valor do produto no painel ou ajuste a quantidade.
                        </div>
                        {canAdjustQuantity && (
                          <div className={styles.mt3}>
                            <Button
                              type="button"
                              variant="secondary"
                              size="md"
                              className={styles.touchButton}
                              onClick={() => {
                                setQuantity(minUnitsNeeded);
                                setError('');
                              }}
                            >
                              Ajustar quantidade para {minUnitsNeeded} un. ({formatBrl(minUnitsNeeded * unitPrice)})
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {(paymentMethod === 'credit_card' || paymentMethod === 'debit_card') && (
                  <div className={styles.formGrid}>
                    <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                      <label htmlFor="card-holder" className={styles.label}>
                        Nome impresso no cartão
                      </label>
                      <input
                        id="card-holder"
                        name="card_holder"
                        type="text"
                        required
                        autoComplete="cc-name"
                        value={cardHolderName}
                        onChange={(e) => setCardHolderName(e.target.value)}
                        className={styles.input}
                        placeholder="Como está no cartão"
                        {...getFieldA11yProps('card-holder')}
                      />
                    </div>
                    <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                      <label htmlFor="card-number" className={styles.label}>
                        Número do cartão
                      </label>
                      <input
                        id="card-number"
                        name="card_number"
                        type="text"
                        required
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                        className={styles.input}
                        placeholder="0000 0000 0000 0000"
                        {...getFieldA11yProps(
                          'card-number',
                          detectedCardMethod ? 'card-number-helper' : null
                        )}
                      />
                      {detectedCardMethod && (
                        <span id="card-number-helper" className={styles.helperText} role="status">
                          Bandeira identificada: <strong>{detectedCardMethod.name}</strong> ({detectedCardMethod.id})
                          {detectedCardMethod.typeMismatch
                            ? ' — Atenção: este BIN foi identificado como outra modalidade no Mercado Pago.'
                            : ''}
                        </span>
                      )}
                    </div>
                    <div className={styles.formGroup}>
                      <label htmlFor="card-expiry" className={styles.label}>
                        Validade (MM/AA)
                      </label>
                      <input
                        id="card-expiry"
                        name="card_expiry"
                        type="text"
                        required
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        className={styles.input}
                        placeholder="11/30"
                        {...getFieldA11yProps('card-expiry')}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label htmlFor="card-cvv" className={styles.label}>
                        Código de segurança (CVV)
                      </label>
                      <input
                        id="card-cvv"
                        name="card_cvv"
                        type="password"
                        required
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="cc-csc"
                        value={cardSecurityCode}
                        onChange={(e) =>
                          setCardSecurityCode(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        className={styles.input}
                        placeholder="123"
                        {...getFieldA11yProps('card-cvv')}
                      />
                    </div>
                    {paymentMethod === 'credit_card' && (
                      <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                        <label htmlFor="card-installments" className={styles.label}>
                          Parcelas
                        </label>
                        <select
                          id="card-installments"
                          name="installments"
                          value={installments}
                          onChange={(e) => setInstallments(e.target.value)}
                          className={styles.select}
                        >
                          {installmentOptions.map((opt) => (
                            <option key={opt.installments} value={String(opt.installments)}>
                              {opt.recommended_message}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            <aside className={styles.sectionCard} aria-label="Resumo do pedido">
              <h2 className={styles.sectionTitle}>Resumo do Pedido</h2>
              <p className={styles.summaryProductName}>
                {product.name}
              </p>

              <div className={styles.formGroup}>
                <label htmlFor="checkout-quantity" className={styles.label}>
                  Quantidade (Disponível: {product.stock})
                </label>
                <input
                  id="checkout-quantity"
                  name="quantity"
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.min(Math.max(1, parseInt(e.target.value, 10) || 1), Math.max(1, product.stock)))
                  }
                  className={styles.input}
                />
              </div>

              <div className={styles.summaryRow}>
                <span>Valor unitário:</span>
                <span>{product.formatted_price}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Subtotal ({quantity} un.):</span>
                <span>{formatBrl(subtotalValue)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Frete ({product.shipping_type === 'free' ? 'Grátis' : 'Entrega'}):</span>
                <span>{shippingValue === 0 ? 'Grátis' : formatBrl(shippingValue)}</span>
              </div>

              <div className={styles.summaryTotal}>
                <span>Total a pagar:</span>
                <span>{formatBrl(totalValue)}</span>
              </div>

              {error && (
                <div id="checkout-form-error" className={`${styles.alertError} ${styles.mt4}`} role="alert">
                  <span>{error}</span>
                  {errorAction?.href && (
                    <>
                      {' '}
                      <Link href={errorAction.href} className={styles.inlineLink}>
                        {errorAction.label || 'Minha Conta'}
                      </Link>
                    </>
                  )}
                </div>
              )}

              <div className={styles.mt6}>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={product.stock <= 0}
                >
                  Confirmar e Pagar
                </Button>
              </div>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
