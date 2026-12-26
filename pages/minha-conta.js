import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Button } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import { resolveOrderDateTime } from '@/utils/format-order-date';
import { refreshCustomerSession } from '@/utils/customerSessionRefresh';
import {
  TRANSIENT_PAYMENT_STATUSES,
  formatGatewayPaymentDetail,
  getPaymentFeedback,
  normalizeMercadoPagoTicketUrl,
  sanitizeExternalHttpsUrl,
} from '../lib/payment/payment-status-messages.js';
import styles from './styles/CustomerPages.module.css';

const PAYMENT_STATUS_LABELS = {
  approved: { label: 'Pagamento aprovado', badgeClass: 'badgeSuccess' },
  pending: { label: 'Aguardando pagamento', badgeClass: 'badgeWarning' },
  in_process: { label: 'Em análise', badgeClass: 'badgeInfo' },
  authorized: { label: 'Autorizado', badgeClass: 'badgeInfo' },
  rejected: { label: 'Pagamento recusado', badgeClass: 'badgeError' },
  cancelled: { label: 'Cancelado', badgeClass: 'badgeError' },
  refunded: { label: 'Reembolsado', badgeClass: 'badgeInfo' },
  charged_back: { label: 'Contestado', badgeClass: 'badgeError' },
};

const ORDER_STATUS_LABELS = {
  awaiting_payment: { label: 'Aguardando pagamento', badgeClass: 'badgeWarning' },
  paid: { label: 'Pago', badgeClass: 'badgeSuccess' },
  preparing: { label: 'Em separação', badgeClass: 'badgeInfo' },
  shipped: { label: 'Enviado', badgeClass: 'badgeInfo' },
  delivered: { label: 'Entregue', badgeClass: 'badgeSuccess' },
  cancelled: { label: 'Cancelado', badgeClass: 'badgeError' },
};

const PAYMENT_METHOD_LABELS = {
  pix: 'PIX',
  debit_card: 'Cartão de débito',
  credit_card: 'Cartão de crédito',
  ticket: 'Boleto bancário',
  boleto: 'Boleto bancário',
  bolbradesco: 'Boleto bancário',
};

const POST_PAYMENT_ORDER_STATUSES = new Set(['paid', 'preparing', 'shipped', 'delivered']);

function resolveTrackingCodeDisplay(trackingCode, orderStatus) {
  const trimmedCode = typeof trackingCode === 'string' ? trackingCode.trim() : '';
  if (trimmedCode) {
    return trimmedCode;
  }
  if (orderStatus === 'cancelled') {
    return '';
  }
  if (POST_PAYMENT_ORDER_STATUSES.has(orderStatus)) {
    return 'Aguardando postagem';
  }
  return 'Aguardando pagamento';
}

export default function MinhaContaPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const authRes = await fetch('/api/customer/auth');
      const authData = await authRes.json().catch(() => ({}));
      if (authRes.status === 429 || authRes.status >= 500) {
        setError(
          authData?.message ||
            'Não foi possível verificar sua sessão no momento. Tente novamente em instantes.'
        );
        return;
      }
      if (!authRes.ok || !authData.authenticated) {
        router.replace('/entrar?next=/minha-conta');
        return;
      }
      setCustomer(authData.customer);

      let ordersRes = await fetch('/api/customer/orders');
      if (ordersRes.status === 401) {
        const refreshResult = await refreshCustomerSession();
        if (refreshResult.status === 'refreshed') {
          if (refreshResult.customer) {
            setCustomer(refreshResult.customer);
          }
          ordersRes = await fetch('/api/customer/orders');
          if (ordersRes.status === 401) {
            router.replace('/entrar?next=/minha-conta');
            return;
          }
        } else if (refreshResult.status === 'unauthenticated') {
          router.replace('/entrar?next=/minha-conta');
          return;
        } else {
          setError(refreshResult.message);
          return;
        }
      }

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrders(ordersData.orders || []);
      } else {
        const ordersData = await ordersRes.json().catch(() => ({}));
        setError(
          ordersRes.status === 429 && ordersData?.message
            ? ordersData.message
            : 'Não foi possível carregar o histórico de compras.'
        );
      }
    } catch {
      setError('Sem conexão ao consultar seus pedidos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setError('');
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const clientMessage =
          res.status >= 400 && res.status < 500 && data?.message ? data.message : null;
        setError(clientMessage || 'Não foi possível encerrar a sessão. Tente novamente.');
        return;
      }
      setCustomer(null);
      setOrders([]);
      router.push('/');
    } catch {
      setError('Sem conexão ao encerrar a sessão. Tente novamente.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Head>
        <title>Minha Conta — O Caminhar com Deus</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>

      <a href="#main-content" className="skip-link">
        Pular para o conteúdo principal
      </a>

      <main id="main-content" className={styles.container}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backLink}>
            <AppIcon name="chevronLeft" size={16} />
            Voltar ao site
          </Link>
          {customer && (
            <Button
              variant="secondary"
              size="md"
              className={styles.touchButton}
              onClick={handleLogout}
              loading={loggingOut}
              disabled={loggingOut}
            >
              <AppIcon name="logout" size={16} />
              Sair da conta
            </Button>
          )}
        </div>

        <div className={styles.sectionCard}>
          <h1 className={styles.pageTitle}>Minha Conta</h1>
          {customer ? (
            <p className={styles.pageSubtitle}>
              Olá, <strong>{customer.name}</strong> ({customer.email}). Aqui você acompanha suas compras diretas realizadas no site.
            </p>
          ) : loading ? (
            <p className={styles.pageSubtitle} role="status">Carregando informações da sua conta...</p>
          ) : (
            <p className={styles.pageSubtitle}>Acompanhe aqui suas compras diretas realizadas no site.</p>
          )}
          {customer?.google_linked && (
            <div className={styles.accountMethodRow}>
              <span className={styles.badgeInfo}>Conta vinculada ao Google</span>
              {!customer.has_password && (
                <span className={styles.accountMethodHint}>
                  O acesso a esta conta é feito pelo botão &ldquo;Continuar com o Google&rdquo;.
                </span>
              )}
            </div>
          )}

          <div className={styles.alertInfo}>
            <strong>Importante:</strong> Esta área exibe exclusivamente as compras internas realizadas diretamente na modalidade{' '}
            <strong>Venda direta</strong> da aba Produtos Religiosos (processadas via Mercado Pago). Compras realizadas por links de lojas parceiras (Mercado Livre, Shopee e Amazon) são administradas e rastreadas diretamente nas respectivas plataformas.
          </div>
        </div>

        <section className={styles.sectionCard} aria-labelledby="orders-heading">
          <div className={styles.sectionHeaderRow}>
            <h2 id="orders-heading" className={styles.sectionTitle}>
              Minhas Compras Internas
            </h2>
            <Button
              variant="secondary"
              size="md"
              className={styles.touchButton}
              onClick={loadAccountData}
              disabled={loading}
            >
              <AppIcon name="refresh" size={16} />
              Atualizar status
            </Button>
          </div>

          {loading && (
            <p className={styles.pageSubtitle} role="status">
              Carregando seus pedidos...
            </p>
          )}
          {error && (
            <div className={styles.alertError} role="alert">
              {error}
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <p className={styles.pageSubtitle}>
              Você ainda não possui compras internas registradas. Visite a aba{' '}
              <Link href="/" className={styles.inlineLink}>
                Produtos Religiosos
              </Link>{' '}
              para conhecer nossos itens de venda direta.
            </p>
          )}

          {!loading &&
            orders.map((order) => {
              const payBadge = PAYMENT_STATUS_LABELS[order.payment_status] || {
                label: order.payment_status,
                badgeClass: 'badgeInfo',
              };
              const orderBadge = ORDER_STATUS_LABELS[order.order_status] || {
                label: order.order_status,
                badgeClass: 'badgeInfo',
              };
              const addr = order.delivery_address || {};
              const payload = order.payment_payload || {};
              const methodLabel = PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method;
              const gatewayDetail = formatGatewayPaymentDetail(payload);
              const feedback = getPaymentFeedback(order);
              const orderDate = resolveOrderDateTime(order.created_at);
              const cancellationDate =
                order.order_status === 'cancelled'
                  ? resolveOrderDateTime(order.cancelled_at) || resolveOrderDateTime(order.updated_at)
                  : null;
              const paymentDate =
                order.order_status === 'paid'
                  ? resolveOrderDateTime(order.paid_at) || resolveOrderDateTime(order.updated_at)
                  : null;
              const trackingDisplay = resolveTrackingCodeDisplay(order.tracking_code, order.order_status);
              const alertClass =
                feedback.tone === 'success'
                  ? styles.alertSuccess
                  : feedback.tone === 'error'
                    ? styles.alertError
                    : feedback.tone === 'warning'
                      ? styles.alertWarning
                      : styles.alertInfo;

              return (
                <article key={order.id} className={styles.orderCard} aria-label={`Pedido #${order.id}`}>
                  <div className={styles.orderHeader}>
                    <div>
                      <strong>Pedido #{order.id}</strong> — {order.product_name}
                    </div>
                    <div className={styles.badgeGroup}>
                      <span className={styles[payBadge.badgeClass]}>{payBadge.label}</span>
                      <span className={styles[orderBadge.badgeClass]}>{orderBadge.label}</span>
                    </div>
                  </div>

                  <div className={styles.orderDetailsGrid}>
                    <div className={`${styles.orderDetailItem} ${styles.orderQuantityItem}`}>
                      <strong className={styles.orderDetailLabel}>Quantidade:</strong> {order.quantity} un. ({order.formatted_unit_price} cada)
                    </div>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Frete:</strong> {order.formatted_shipping_cost}
                    </div>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Total:</strong> {order.formatted_total_amount}
                    </div>
                    <div className={`${styles.orderDetailItem} ${styles.orderPaymentMethodItem}`}>
                      <strong className={styles.orderDetailLabel}>Forma de pagamento:</strong>{' '}
                      {methodLabel}
                      {gatewayDetail &&
                      gatewayDetail.toLowerCase() !== String(methodLabel || '').toLowerCase()
                        ? ` (${gatewayDetail})`
                        : ''}
                    </div>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Código de rastreio:</strong>
                      {trackingDisplay && ` ${trackingDisplay}`}
                    </div>
                  </div>

                  <div className={styles.orderDatesRow}>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Data do pedido:</strong>{' '}
                      {orderDate ? (
                        <time dateTime={orderDate.iso} className={styles.orderDateValue}>
                          {orderDate.formatted}
                        </time>
                      ) : (
                        '-'
                      )}
                    </div>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Data do cancelamento:</strong>
                      {cancellationDate && (
                        <>
                          {' '}
                          <time dateTime={cancellationDate.iso} className={styles.orderDateValue}>
                            {cancellationDate.formatted}
                          </time>
                        </>
                      )}
                    </div>
                    <div className={styles.orderDetailItem}>
                      <strong className={styles.orderDetailLabel}>Data do pagamento:</strong>
                      {paymentDate && (
                        <>
                          {' '}
                          <time dateTime={paymentDate.iso} className={styles.orderDateValue}>
                            {paymentDate.formatted}
                          </time>
                        </>
                      )}
                    </div>
                  </div>

                  {addr.street && (
                    <p className={styles.orderAddress}>
                      <strong className={styles.orderDetailLabel}>Endereço de entrega:</strong> {addr.street}, {addr.number}
                      {addr.complement ? ` (${addr.complement})` : ''} — {addr.neighborhood}, {addr.city}/{addr.state} — CEP {addr.cep}
                    </p>
                  )}

                  <div className={`${alertClass} ${styles.mt4}`}>
                    {feedback.description}
                  </div>

                  {order.payment_status === 'pending' && payload.qr_code && (
                    <div className={styles.pixBox}>
                      {payload.qr_code_base64 && (
                        <img
                          src={`data:image/png;base64,${payload.qr_code_base64}`}
                          alt={`QR Code PIX do pedido #${order.id}`}
                          className={styles.qrImage}
                        />
                      )}
                      <strong>PIX Copia e Cola (pendente):</strong>
                      <div className={styles.codeBox}>{payload.qr_code}</div>
                      {payload.ticket_url && (
                        <a
                          href={normalizeMercadoPagoTicketUrl(payload.ticket_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.actionLink}
                        >
                          <AppIcon name="externalLink" size={16} />
                          Abrir comprovante/QR no Mercado Pago
                        </a>
                      )}
                    </div>
                  )}

                  {order.payment_status === 'pending' &&
                    (payload.ticket_url || payload.digitable_line) &&
                    (order.payment_method === 'ticket' ||
                      order.payment_method === 'bolbradesco' ||
                      order.payment_method === 'boleto') && (
                    <div className={styles.pixBox}>
                      <strong>Boleto bancário:</strong>
                      {payload.digitable_line && (
                        <div className={`${styles.codeBox} ${styles.mt4}`}>{payload.digitable_line}</div>
                      )}
                      {payload.ticket_url && (
                        <a
                          href={normalizeMercadoPagoTicketUrl(payload.ticket_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.actionLink}
                        >
                          <AppIcon name="externalLink" size={16} />
                          Abrir boleto para pagamento
                        </a>
                      )}
                    </div>
                  )}

                  {TRANSIENT_PAYMENT_STATUSES.has(order.payment_status) &&
                    payload.status_detail === 'pending_challenge' && (() => {
                      const safeThreeDsUrl = sanitizeExternalHttpsUrl(payload.three_ds_url);
                      return (
                        <div className={styles.pixBox}>
                          <strong>Verificação de Segurança 3DS pendente:</strong>
                          <p className={styles.mt4}>
                            Este pagamento aguarda a conclusão da autenticação 3DS junto ao banco emissor.
                          </p>
                          {safeThreeDsUrl && (
                            <a
                              href={safeThreeDsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.actionLink}
                            >
                              <AppIcon name="externalLink" size={16} />
                              Concluir verificação 3DS
                            </a>
                          )}
                        </div>
                      );
                    })()}
                </article>
              );
            })}
        </section>
      </main>
    </div>
  );
}
