import React, { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { z } from 'zod';
import toast from 'react-hot-toast';
import AdminCrudBase from './AdminCrudBase';
import TextField from './fields/TextField';
import TextAreaField from './fields/TextAreaField';
import ToggleField from './fields/ToggleField';
import ImageUploadField from './fields/ImageUploadField';
import { Button, Modal, Pagination } from '@/components/UI';
import { AppIcon } from '@/components/UI/icons';
import { handleReorder } from '@/utils/reorder';
import { exportToCSV } from '@/utils/csvExport';
import { formatOrderDateTime, resolveOrderDateTime } from '@/utils/format-order-date';
import { notifyAdminUnauthorized } from '@/utils/adminSession';
import { resolveRovingIndex } from '@/utils/keyboardNavigation';
import { normalizePrice } from '@/lib/api/utils';
import { formatGatewayPaymentDetail } from '@/lib/payment/payment-status-messages';
import crudStyles from './styles/crud.module.css';
import salesStyles from './styles/AdminSales.module.css';

const SALES_SUBTABS = ['orders', 'internal-products'];

const FINANCIAL_MISMATCH_REASON_LABELS = {
  external_reference_mismatch: 'referência externa divergente',
  currency_mismatch: 'moeda diferente de BRL',
  total_amount_invalid: 'valor total inválido no gateway',
  total_amount_mismatch: 'valor total divergente do pedido',
  paid_amount_invalid: 'valor pago inválido no gateway',
  paid_amount_below_expected: 'valor pago menor que o valor do pedido',
  paid_amount_mismatch: 'valor pago divergente do valor do pedido',
};

function ShippingTypeSelect({ name, label, value, onChange, hint }) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className={salesStyles.fieldWrapper}>
      <label htmlFor={name} className={salesStyles.fieldLabel}>
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value || 'free'}
        onChange={onChange}
        aria-describedby={hintId}
        className={salesStyles.filterSelect}
      >
        <option value="free">Frete grátis</option>
        <option value="fixed">Valor fixo</option>
        <option value="calculated">Calculado no checkout</option>
      </select>
      {hint && <span id={hintId} className={salesStyles.fieldHint}>{hint}</span>}
    </div>
  );
}

ShippingTypeSelect.propTypes = {
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  hint: PropTypes.string,
};

const internalProductSchema = z.object({
  name: z.string().min(1, 'Nome do produto é obrigatório'),
  image_url: z.string().min(1, 'Ao menos uma imagem é obrigatória'),
  description: z.string().optional(),
  price: z.preprocess(
    (value) => normalizePrice(value),
    z
      .number({ required_error: 'Valor é obrigatório', invalid_type_error: 'Valor inválido — use um preço como 89,90' })
      .positive('Valor deve ser maior que zero')
  ),
  stock: z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? 0 : Number(value)),
    z.number({ invalid_type_error: 'Estoque inválido' }).int('Estoque deve ser inteiro').min(0, 'Estoque não pode ser negativo')
  ),
  shipping_type: z.enum(['free', 'fixed', 'calculated']).optional(),
  shipping_cost: z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? 0 : normalizePrice(value)),
    z
      .number({ invalid_type_error: 'Valor de frete inválido — use um valor como 15,90' })
      .min(0, 'Custo de frete não pode ser negativo')
  ),
  category: z.string().trim().max(100, 'Categoria deve ter no máximo 100 caracteres').optional(),
  published: z.boolean().optional(),
});

const internalProductFields = [
  {
    name: 'name',
    component: TextField,
    label: 'Nome do Produto (Venda Interna)',
    required: true,
    placeholder: 'Ex: Terço de Madeira Artesanal',
    gridColumn: 'span 2',
  },
  {
    name: 'price',
    component: TextField,
    label: 'Valor Unitário (R$)',
    required: true,
    placeholder: 'Ex: R$ 49,90',
    gridColumn: 'span 1',
  },
  {
    name: 'stock',
    component: TextField,
    type: 'number',
    label: 'Estoque Disponível',
    required: true,
    placeholder: 'Ex: 10',
    gridColumn: 'span 1',
  },
  {
    name: 'shipping_type',
    component: ShippingTypeSelect,
    label: 'Modalidade de Frete',
    hint: 'Define como o frete é calculado no checkout do site público.',
    gridColumn: 'span 1',
  },
  {
    name: 'shipping_cost',
    component: TextField,
    label: 'Valor Base de Frete (R$)',
    placeholder: 'Ex: R$ 15,00 (0 para grátis)',
    gridColumn: 'span 1',
  },
  {
    name: 'image_url',
    component: ImageUploadField,
    label: 'Imagens do Produto',
    required: true,
    multiple: true,
    uploadType: 'product',
    placeholder: 'Cole as URLs (uma por linha) ou envie imagens pelo botão',
    hint: 'A primeira imagem será a capa na vitrine.',
    gridColumn: 'span 2',
  },
  {
    name: 'description',
    component: TextAreaField,
    label: 'Descrição',
    rows: 4,
    placeholder: 'Detalhes sobre o produto vendido pelo site...',
    gridColumn: 'span 2',
  },
  {
    name: 'category',
    component: TextField,
    label: 'Categoria',
    placeholder: 'Ex: geral, livros, terços',
    hint: 'Usada pelo filtro de categoria da vitrine. Sem categoria, o produto fica em "geral".',
    gridColumn: 'span 2',
  },
  {
    name: 'published',
    component: ToggleField,
    label: 'Produto Publicado',
    description: 'Desmarque para manter o produto como Rascunho (oculto da vitrine pública).',
    activeLabel: 'Publicado',
    inactiveLabel: 'Rascunho',
    gridColumn: 'span 2',
  },
];

const internalProductColumns = [
  { key: 'id', header: 'ID', width: '60px' },
  { key: 'published', header: 'Status', width: '120px' },
  {
    key: 'image_preview',
    header: 'Imagem',
    width: '80px',
    render: (item) => {
      const firstImage = item.image_url ? item.image_url.split('\n')[0].trim() : null;
      return firstImage ? (
        <img src={firstImage} alt="" className={crudStyles.cellThumb} />
      ) : (
        <span className={crudStyles.mutedText}>Sem foto</span>
      );
    },
  },
  { key: 'name', header: 'Produto Interno', render: (item) => <strong>{item.name}</strong> },
  {
    key: 'price',
    header: 'Valor',
    format: (value) =>
      value ? `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-',
  },
  {
    key: 'stock',
    header: 'Estoque',
    render: (item) => (
      <span className={Number(item.stock) > 0 ? salesStyles.badgeApproved : salesStyles.badgeRejected}>
        {Number(item.stock || 0)} un.
      </span>
    ),
  },
  {
    key: 'shipping_type',
    header: 'Frete',
    format: (value) => {
      if (value === 'fixed') return 'Fixo';
      if (value === 'calculated') return 'Calculado';
      return 'Grátis';
    },
  },
];

const initialInternalProductFormData = {
  name: '',
  image_url: '',
  description: '',
  price: '',
  stock: '0',
  shipping_type: 'free',
  shipping_cost: '0,00',
  category: '',
  published: false,
};

const PAYMENT_STATUS_OPTIONS = [
  { value: '', label: 'Todos os pagamentos' },
  { value: 'approved', label: 'Aprovado' },
  { value: 'pending', label: 'Aguardando pagamento' },
  { value: 'in_process', label: 'Em análise' },
  { value: 'authorized', label: 'Autorizado' },
  { value: 'rejected', label: 'Recusado' },
  { value: 'cancelled', label: 'Cancelado' },
  { value: 'refunded', label: 'Reembolsado' },
  { value: 'charged_back', label: 'Contestado' },
];

const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'Todas as situações' },
  { value: 'awaiting_payment', label: 'Aguardando pagamento' },
  { value: 'paid', label: 'Pago' },
  { value: 'preparing', label: 'Em separação' },
  { value: 'shipped', label: 'Enviado' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'cancelled', label: 'Cancelado' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: '', label: 'Todas as formas' },
  { value: 'pix', label: 'PIX' },
  { value: 'debit_card', label: 'Cartão de débito' },
  { value: 'credit_card', label: 'Cartão de crédito' },
  { value: 'ticket', label: 'Boleto bancário' },
];

function getPaymentMethodLabel(method) {
  if (!method) return '-';
  if (method === 'bolbradesco' || method === 'boleto') return 'Boleto bancário';
  const found = PAYMENT_METHOD_OPTIONS.find((opt) => opt.value === method);
  return found ? found.label : method;
}

function getPaymentBadge(status) {
  if (status === 'approved') return { label: 'Aprovado', cls: salesStyles.badgeApproved };
  if (status === 'pending') return { label: 'Aguardando pagamento', cls: salesStyles.badgePending };
  if (status === 'in_process') return { label: 'Em análise', cls: salesStyles.badgeInfo };
  if (status === 'authorized') return { label: 'Autorizado', cls: salesStyles.badgeInfo };
  if (status === 'rejected') return { label: 'Recusado', cls: salesStyles.badgeRejected };
  if (status === 'cancelled') return { label: 'Cancelado', cls: salesStyles.badgeRejected };
  if (status === 'charged_back') return { label: 'Contestado', cls: salesStyles.badgeRejected };
  if (status === 'refunded') return { label: 'Reembolsado', cls: salesStyles.badgeInfo };
  return { label: status || '-', cls: salesStyles.badgeInfo };
}

function getOrderBadge(status) {
  const found = ORDER_STATUS_OPTIONS.find((o) => o.value === status);
  const label = found ? found.label : status || '-';
  if (status === 'paid' || status === 'delivered') return { label, cls: salesStyles.badgeApproved };
  if (status === 'awaiting_payment') return { label, cls: salesStyles.badgePending };
  if (status === 'cancelled') return { label, cls: salesStyles.badgeRejected };
  return { label, cls: salesStyles.badgeInfo };
}

function invalidateDashboardStatsCache() {
  try {
    sessionStorage.removeItem('admin_dashboard_stats');
  } catch {
    // sessionStorage pode estar indisponível; ignora erro de limpeza de cache
  }
}

export default function AdminSales({ readOnly = false, initialSubTab = 'orders' }) {
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(null);
  const hasOrdersCountRef = useRef(false);
  const subTabRefs = useRef({});
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalOrderStatus, setModalOrderStatus] = useState('awaiting_payment');
  const [modalTrackingCode, setModalTrackingCode] = useState('');
  const [modalRefundPayment, setModalRefundPayment] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [syncingOrders, setSyncingOrders] = useState(false);
  const [expiringOrders, setExpiringOrders] = useState(false);
  const selectedOrderGatewayDetail = formatGatewayPaymentDetail(selectedOrder?.payment_payload);
  const selectedOrderCreatedAt = resolveOrderDateTime(selectedOrder?.created_at);
  const selectedOrderPaidAt = resolveOrderDateTime(selectedOrder?.paid_at);
  const selectedOrderCancelledAt = resolveOrderDateTime(selectedOrder?.cancelled_at);

  const fetchOrders = useCallback(async ({ explicitSync = false } = {}) => {
    if (explicitSync) {
      setSyncingOrders(true);
    } else {
      setLoadingOrders(true);
    }
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search) params.set('search', search);
      if (paymentStatus) params.set('paymentStatus', paymentStatus);
      if (orderStatus) params.set('orderStatus', orderStatus);
      if (paymentMethod) params.set('paymentMethod', paymentMethod);
      if (explicitSync) params.set('sync', '1');

      const res = await fetch(`/api/admin/orders?${params.toString()}`, {
        credentials: 'include',
      });
      if (res?.status === 401 && notifyAdminUnauthorized('expired')) {
        return;
      }
      if (res.ok) {
        const data = await res.json();
        hasOrdersCountRef.current = true;
        setOrders(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalOrders(data.pagination?.total ?? 0);
        if (explicitSync) {
          const updatedCount = Number(data.syncedCount || 0);
          if (updatedCount > 0) {
            invalidateDashboardStatsCache();
          }
          toast.success(
            updatedCount > 0
              ? `${updatedCount} pedido(s) atualizado(s) com o Mercado Pago.`
              : 'Todos os pedidos desta página já estão sincronizados.'
          );
        }
      } else {
        toast.error('Erro ao carregar os pedidos internos.');
      }
    } catch {
      toast.error('Falha de conexão ao buscar pedidos.');
    } finally {
      setLoadingOrders(false);
      setSyncingOrders(false);
    }
  }, [page, search, paymentStatus, orderStatus, paymentMethod]);

  useEffect(() => {
    if (activeSubTab === 'orders') {
      fetchOrders();
    }
  }, [activeSubTab, fetchOrders]);

  // Pré-carrega apenas a contagem da subaba Pedidos quando o painel abre em Produtos Internos
  useEffect(() => {
    if (activeSubTab === 'orders' || hasOrdersCountRef.current) {
      return undefined;
    }

    let cancelled = false;

    const preloadOrdersCount = async () => {
      try {
        const res = await fetch('/api/admin/orders?page=1&limit=1&sync=0', {
          credentials: 'include',
        });
        if (cancelled) return;
        if (res?.status === 401 && notifyAdminUnauthorized('expired')) {
          return;
        }
        if (!res.ok) return;

        const data = await res.json();
        if (cancelled) return;
        hasOrdersCountRef.current = true;
        setTotalOrders(data.pagination?.total ?? 0);
      } catch {
        // Falha silenciosa para não exibir toast intrusivo enquanto opera em Produtos Internos
      }
    };

    preloadOrdersCount();

    return () => {
      cancelled = true;
    };
  }, [activeSubTab]);

  const openManageOrder = (order) => {
    setSelectedOrder(order);
    setModalOrderStatus(order.order_status || 'awaiting_payment');
    setModalTrackingCode(order.tracking_code || '');
    setModalRefundPayment(false);
  };

  const closeManageOrderModal = () => {
    setSelectedOrder(null);
    setModalRefundPayment(false);
  };

  const handleSaveOrderUpdate = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      const requestBody = {
        id: selectedOrder.id,
        order_status: modalOrderStatus,
        tracking_code: modalTrackingCode,
      };
      if (modalRefundPayment) {
        requestBody.refund_payment = true;
      }

      const res = await fetch('/api/admin/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      if (res?.status === 401 && notifyAdminUnauthorized('expired')) {
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Não foi possível atualizar o pedido.');
        setSavingOrder(false);
        return;
      }
      invalidateDashboardStatsCache();
      toast.success(
        modalRefundPayment
          ? `Pedido #${selectedOrder.id} estornado no Mercado Pago e cancelado com sucesso!`
          : `Pedido #${selectedOrder.id} atualizado com sucesso!`
      );
      closeManageOrderModal();
      fetchOrders();
    } catch {
      toast.error('Erro ao salvar alterações do pedido.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleExpireAbandonedOrders = async () => {
    setExpiringOrders(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'expire_abandoned' }),
      });
      if (res?.status === 401 && notifyAdminUnauthorized('expired')) {
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.message || 'Não foi possível expirar os pedidos vencidos. Tente novamente em instantes.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      const expiredCount = Number(data.expiredCount || 0);
      const reconciledToPaidCount = Number(data.reconciledToPaidCount || 0);
      const reconciledTerminalCount = Number(data.reconciledTerminalCount || 0);
      const keptPendingCount = Number(data.keptPendingCount || 0);
      const errorCount = Number(data.errorCount || 0);
      const skipped = data.skipped === true;
      const lockOccupied = skipped && data.reason === 'lock_not_acquired';
      if (skipped && !lockOccupied) {
        toast.error('A varredura de pedidos vencidos não foi executada agora. Tente novamente em instantes.', { duration: 10000 });
        return;
      }
      if (lockOccupied) {
        toast.error('A varredura de pedidos vencidos já está em andamento. Tente novamente em instantes.', { duration: 10000 });
        return;
      }
      const hasStateChange = expiredCount > 0 || reconciledToPaidCount > 0 || reconciledTerminalCount > 0;
      const parts = [];
      if (expiredCount > 0) parts.push(`${expiredCount} pedido(s) vencido(s) expirado(s)`);
      if (reconciledToPaidCount > 0) parts.push(`${reconciledToPaidCount} pedido(s) reconciliado(s) para pago`);
      if (reconciledTerminalCount > 0) parts.push(`${reconciledTerminalCount} pedido(s) reconciliado(s) com status final no Mercado Pago`);
      if (keptPendingCount > 0) parts.push(`${keptPendingCount} pedido(s) mantido(s) em análise no Mercado Pago`);
      const summaryText = parts.join('; ');
      const hasRelevantOutcome = hasStateChange || keptPendingCount > 0;
      if (hasStateChange) {
        invalidateDashboardStatsCache();
        fetchOrders();
      }
      if (hasRelevantOutcome && errorCount === 0) {
        toast.success(`Varredura concluída: ${summaryText}.`);
      } else if (hasRelevantOutcome && errorCount > 0) {
        toast.error(`Varredura concluída com pendências: ${summaryText}. Alguns pedidos não puderam ser verificados e seguem aguardando pagamento. Tente novamente em instantes.`, { duration: 10000 });
      } else if (!hasRelevantOutcome && errorCount > 0) {
        toast.error('Não foi possível concluir a varredura de pedidos vencidos. Tente novamente em instantes.', { duration: 10000 });
      } else {
        toast.success('Nenhum pedido vencido aguardando pagamento foi encontrado.');
      }
    } catch {
      toast.error('Falha de conexão ao expirar os pedidos vencidos. Tente novamente em instantes.');
    } finally {
      setExpiringOrders(false);
    }
  };

  const handleExportOrdersCsv = () => {
    const exportColumns = [
      { key: 'id', header: 'ID' },
      { key: 'customer_name', header: 'Cliente' },
      { key: 'customer_email', header: 'E-mail' },
      { key: 'product_name', header: 'Produto' },
      { key: 'quantity', header: 'Quantidade' },
      { key: 'formatted_total_amount', header: 'Total' },
      { key: 'payment_method_label', header: 'Forma Pagto' },
      { key: 'payment_status', header: 'Status Pagto' },
      { key: 'order_status', header: 'Status Pedido' },
      { key: 'mp_payment_id', header: 'ID Mercado Pago' },
      { key: 'tracking_code', header: 'Rastreio' },
      {
        key: 'created_at',
        header: 'Data do Pedido',
        format: (value) => formatOrderDateTime(value),
      },
      {
        key: 'paid_at',
        header: 'Data do Pagamento',
        format: (value) => formatOrderDateTime(value),
      },
      {
        key: 'cancelled_at',
        header: 'Data do Cancelamento',
        format: (value) => formatOrderDateTime(value),
      },
    ];
    const formattedData = orders.map((order) => ({
      ...order,
      payment_method_label: getPaymentMethodLabel(order.payment_method),
    }));
    exportToCSV({
      data: formattedData,
      columns: exportColumns,
      filename: 'pedidos_vendas_internas',
      onEmpty: () => toast.error('Não há pedidos para exportar.'),
    });
  };

  const handleSubTabKeyDown = (event, currentIndex) => {
    const nextIndex = resolveRovingIndex(currentIndex, SALES_SUBTABS.length, event.key);
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextSubTab = SALES_SUBTABS[nextIndex];
    setActiveSubTab(nextSubTab);
    subTabRefs.current[nextSubTab]?.focus();
  };

  const selectedOrderMissingMpId = Boolean(
    selectedOrder &&
      selectedOrder.payment_status === 'approved' &&
      !selectedOrder.mp_payment_id &&
      modalOrderStatus === 'cancelled'
  );
  const modalOrderStatusDescribedBy =
    [
      selectedOrder?.order_status === 'cancelled' ? 'modal-order-status-hint' : null,
      selectedOrderMissingMpId ? 'modal-order-status-refund-note' : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={salesStyles.salesContainer}>
      <div className={salesStyles.subTabsBar} role="tablist" aria-label="Subabas de Gestão de Vendas">
        <button
          id="sales-tab-orders"
          ref={(el) => {
            subTabRefs.current.orders = el;
          }}
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'orders'}
          aria-controls="sales-panel-orders"
          tabIndex={activeSubTab === 'orders' ? 0 : -1}
          className={activeSubTab === 'orders' ? salesStyles.subTabButtonActive : salesStyles.subTabButton}
          onClick={() => setActiveSubTab('orders')}
          onKeyDown={(e) => handleSubTabKeyDown(e, 0)}
        >
          <AppIcon name="shoppingBag" size={16} />
          {totalOrders === null ? 'Pedidos' : `Pedidos (${totalOrders})`}
        </button>
        <button
          id="sales-tab-internal-products"
          ref={(el) => {
            subTabRefs.current['internal-products'] = el;
          }}
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'internal-products'}
          aria-controls="sales-panel-internal-products"
          tabIndex={activeSubTab === 'internal-products' ? 0 : -1}
          className={activeSubTab === 'internal-products' ? salesStyles.subTabButtonActive : salesStyles.subTabButton}
          onClick={() => setActiveSubTab('internal-products')}
          onKeyDown={(e) => handleSubTabKeyDown(e, 1)}
        >
          <AppIcon name="package" size={16} />
          Produtos Internos
        </button>
      </div>

      {activeSubTab === 'orders' ? (
        <div id="sales-panel-orders" role="tabpanel" aria-labelledby="sales-tab-orders">
          <div className={crudStyles.sectionHeader}>
            <div className={`${crudStyles.headerMeta} ${salesStyles.ordersHeaderMeta}`}>
              <h2>Gestão de Vendas — Pedidos Internos</h2>
              <p className={salesStyles.ordersSubtitle}>
                Acompanhamento de compras diretas realizadas no Site Público e processadas via Mercado Pago.
              </p>
            </div>
            <div className={salesStyles.ordersHeaderActions}>
              <Button
                variant="secondary"
                size="md"
                loading={syncingOrders}
                className={salesStyles.headerActionButton}
                onClick={() => fetchOrders({ explicitSync: true })}
              >
                <span className={salesStyles.buttonLabel}>
                  <AppIcon name="refresh" size={16} />
                  <span>Sincronizar MP</span>
                </span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                loading={expiringOrders}
                disabled={readOnly}
                className={salesStyles.headerActionButton}
                onClick={handleExpireAbandonedOrders}
              >
                <span className={salesStyles.buttonLabel}>
                  <AppIcon name="clock" size={16} />
                  <span>Expirar vencidos</span>
                </span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                className={salesStyles.headerActionButton}
                onClick={handleExportOrdersCsv}
              >
                <span className={salesStyles.buttonLabel}>
                  <AppIcon name="download" size={16} />
                  <span>Exportar CSV</span>
                </span>
              </Button>
            </div>
          </div>

          <div className={salesStyles.filtersRow}>
            <div className={salesStyles.filterInputsGroup}>
              <div className={salesStyles.searchWrapper}>
                <span className={salesStyles.searchIcon} aria-hidden="true">
                  <AppIcon name="search" size={16} />
                </span>
                <input
                  id="sales-orders-search"
                  name="search"
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Buscar por cliente, e-mail, produto, pagamento ou rastreio..."
                  aria-label="Buscar pedidos"
                  className={salesStyles.searchInput}
                />
                {search && (
                  <button
                    type="button"
                    className={salesStyles.clearSearchButton}
                    aria-label="Limpar busca"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                  >
                    <AppIcon name="close" size={14} />
                  </button>
                )}
              </div>
              <select
                id="sales-filter-payment-status"
                name="payment_status"
                value={paymentStatus}
                onChange={(e) => {
                  setPaymentStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por status do pagamento"
                className={salesStyles.filterSelect}
              >
                {PAYMENT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                id="sales-filter-order-status"
                name="order_status"
                value={orderStatus}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por situação do pedido"
                className={salesStyles.filterSelect}
              >
                {ORDER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                id="sales-filter-payment-method"
                name="payment_method"
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setPage(1);
                }}
                aria-label="Filtrar por forma de pagamento"
                className={salesStyles.filterSelect}
              >
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={`${crudStyles.tableContainer} ${salesStyles.ordersTableContainer}`}>
            {loadingOrders ? (
              <p className={salesStyles.ordersStatusMessage} role="status">
                Carregando pedidos...
              </p>
            ) : orders.length === 0 ? (
              <p className={salesStyles.ordersStatusMessage}>
                Nenhum pedido interno encontrado para os filtros selecionados.
              </p>
            ) : (
              <table className={crudStyles.table} aria-label="Pedidos Internos">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Produto</th>
                    <th scope="col">Qtd</th>
                    <th scope="col">Total</th>
                    <th scope="col">Pagamento</th>
                    <th scope="col">Status Pagto</th>
                    <th scope="col">Andamento</th>
                    <th scope="col">Rastreio</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const payBadge = getPaymentBadge(order.payment_status);
                    const ordBadge = getOrderBadge(order.order_status);
                    return (
                      <tr key={order.id}>
                        <td>#{order.id}</td>
                        <td>
                          <strong>{order.customer_name}</strong>
                          <div className={crudStyles.mutedText}>{order.customer_email}</div>
                        </td>
                        <td>{order.product_name}</td>
                        <td>{order.quantity}</td>
                        <td>{order.formatted_total_amount}</td>
                        <td>{getPaymentMethodLabel(order.payment_method)}</td>
                        <td>
                          <span className={payBadge.cls}>{payBadge.label}</span>
                        </td>
                        <td>
                          <span className={ordBadge.cls}>{ordBadge.label}</span>
                        </td>
                        <td>{order.tracking_code || '-'}</td>
                        <td>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={readOnly}
                            onClick={() => openManageOrder(order)}
                          >
                            Gerenciar
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalOrders ?? 0}
            itemLabel="pedido"
            onPageChange={setPage}
          />

          <Modal
            isOpen={Boolean(selectedOrder)}
            onClose={closeManageOrderModal}
            title={selectedOrder ? `Gerenciar Pedido #${selectedOrder.id}` : 'Gerenciar Pedido'}
          >
            {selectedOrder && (
              <form onSubmit={handleSaveOrderUpdate}>
                <div className={salesStyles.modalSection}>
                  <div>
                    <strong>Cliente:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_email})
                  </div>
                  <div>
                    <strong>Produto:</strong> {selectedOrder.product_name} ({selectedOrder.quantity} un.)
                  </div>
                  <div>
                    <strong>Total:</strong> {selectedOrder.formatted_total_amount} (Frete:{' '}
                    {selectedOrder.formatted_shipping_cost})
                  </div>
                  <div>
                    <strong>Pagamento:</strong> {getPaymentMethodLabel(selectedOrder.payment_method)} —{' '}
                    {getPaymentBadge(selectedOrder.payment_status).label}
                  </div>
                  <div>
                    <strong>Data do pedido:</strong>{' '}
                    {selectedOrderCreatedAt ? (
                      <time dateTime={selectedOrderCreatedAt.iso}>{selectedOrderCreatedAt.formatted}</time>
                    ) : (
                      '-'
                    )}
                  </div>
                  {selectedOrderPaidAt && (
                    <div>
                      <strong>Data do pagamento:</strong>{' '}
                      <time dateTime={selectedOrderPaidAt.iso}>{selectedOrderPaidAt.formatted}</time>
                    </div>
                  )}
                  {selectedOrderCancelledAt && (
                    <div>
                      <strong>Data do cancelamento:</strong>{' '}
                      <time dateTime={selectedOrderCancelledAt.iso}>{selectedOrderCancelledAt.formatted}</time>
                    </div>
                  )}
                  {selectedOrderGatewayDetail && (
                    <div>
                      <strong>Meio processado no Mercado Pago:</strong> {selectedOrderGatewayDetail}
                      {(selectedOrder.payment_payload?.payment_method_id ||
                        selectedOrder.payment_payload?.payment_type_id) &&
                        ` (${[
                          selectedOrder.payment_payload?.payment_method_id,
                          selectedOrder.payment_payload?.payment_type_id,
                        ]
                          .filter(Boolean)
                          .join(' / ')})`}
                    </div>
                  )}
                  <div>
                    <strong>ID Pagamento Mercado Pago:</strong> {selectedOrder.mp_payment_id || 'Aguardando geração'}
                  </div>
                  {selectedOrder.payment_payload?.mp_transaction_id && (
                    <div>
                      <strong>ID Transação MP:</strong> {selectedOrder.payment_payload.mp_transaction_id}
                    </div>
                  )}
                  {selectedOrder.payment_payload?.status_detail && (
                    <div>
                      <strong>Detalhe Mercado Pago:</strong> {selectedOrder.payment_payload.status_detail}
                    </div>
                  )}
                  {selectedOrder.delivery_address?.street && (
                    <div>
                      <strong>Endereço de entrega:</strong> {selectedOrder.delivery_address.street},{' '}
                      {selectedOrder.delivery_address.number}
                      {selectedOrder.delivery_address.complement
                        ? ` (${selectedOrder.delivery_address.complement})`
                        : ''} — {selectedOrder.delivery_address.neighborhood},{' '}
                      {selectedOrder.delivery_address.city}/{selectedOrder.delivery_address.state} — CEP{' '}
                      {selectedOrder.delivery_address.cep}
                    </div>
                  )}
                  {selectedOrder.payment_payload?.needs_manual_refund && (
                    <div className={salesStyles.modalWarningBox} role="alert">
                      <strong>Atenção: estorno manual necessário.</strong>{' '}
                      {selectedOrder.payment_payload?.manual_refund_reason ===
                      'admin_cancelled_without_api_refund'
                        ? 'O pedido foi cancelado neste painel sem acionar o estorno automático na API do Mercado Pago. Solicite o estorno no painel do Mercado Pago (ou use a opção de estorno abaixo enquanto o pagamento constar como aprovado).'
                        : 'O pagamento foi aprovado tardiamente no Mercado Pago após o cancelamento deste pedido e sem estoque disponível para re-reserva.'}
                    </div>
                  )}
                  {selectedOrder.payment_payload?.logistics_attention_required && (
                    <div className={salesStyles.modalWarningBox} role="alert">
                      <strong>Atenção logística: estorno ou contestação após a aprovação.</strong> Segure o
                      envio deste pedido e confirme a devolução antes de despachar.
                    </div>
                  )}
                  {selectedOrder.payment_payload?.financial_mismatch ? (
                    <div className={salesStyles.modalWarningBox} role="alert">
                      <strong>Atenção: divergência financeira detectada.</strong> A confirmação
                      automática deste pagamento foi bloqueada para proteger o estoque e a
                      conciliação
                      {Array.isArray(selectedOrder.payment_payload?.financial_mismatch_reasons) &&
                      selectedOrder.payment_payload.financial_mismatch_reasons.length > 0
                        ? ` (${selectedOrder.payment_payload.financial_mismatch_reasons
                            .map((reason) =>
                              Object.hasOwn(FINANCIAL_MISMATCH_REASON_LABELS, reason)
                                ? FINANCIAL_MISMATCH_REASON_LABELS[reason]
                                : reason
                            )
                            .join(', ')})`
                        : ''}
                      . Confira o pagamento no painel do Mercado Pago usando{' '}
                      <code>external_reference: #{selectedOrder.id}</code> antes de aprovar,
                      estornar ou despachar.
                    </div>
                  ) : (
                    selectedOrder.payment_payload?.needs_manual_reconciliation && (
                      <div className={salesStyles.modalWarningBox} role="alert">
                        <strong>Atenção: conciliação manual necessária.</strong> Este pedido venceu sem
                        identificador de transação do Mercado Pago registrado localmente. Consulte o painel do
                        Mercado Pago usando{' '}
                        <code>external_reference: #{selectedOrder.id}</code> antes de liberar estoque ou
                        despachar.
                      </div>
                    )
                  )}
                </div>

                <div className={salesStyles.modalFieldGroup}>
                  <label htmlFor="modal-order-status" className={salesStyles.modalLabel}>
                    Situação Logística do Pedido
                  </label>
                  <select
                    id="modal-order-status"
                    name="order_status"
                    value={modalOrderStatus}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setModalOrderStatus(nextValue);
                      if (nextValue !== 'cancelled' && selectedOrder.order_status !== 'cancelled') {
                        setModalRefundPayment(false);
                      }
                    }}
                    disabled={selectedOrder.order_status === 'cancelled'}
                    aria-describedby={modalOrderStatusDescribedBy}
                    className={`${salesStyles.filterSelect} ${salesStyles.fullWidthControl}`}
                  >
                    {ORDER_STATUS_OPTIONS.filter((o) => o.value !== '').map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {selectedOrder.order_status === 'cancelled' && (
                    <span id="modal-order-status-hint" className={salesStyles.fieldHint}>
                      Pedidos cancelados com estoque devolvido não podem ser reabertos; apenas o código de rastreio permanece editável.
                    </span>
                  )}
                </div>

                {selectedOrder.payment_status === 'approved' &&
                  Boolean(selectedOrder.mp_payment_id) &&
                  (modalOrderStatus === 'cancelled' || selectedOrder.order_status === 'cancelled') && (
                    <div className={salesStyles.refundOptionBox}>
                      <label htmlFor="modal-refund-payment" className={salesStyles.refundCheckboxLabel}>
                        <input
                          id="modal-refund-payment"
                          name="refund_payment"
                          type="checkbox"
                          checked={modalRefundPayment}
                          onChange={(e) => setModalRefundPayment(e.target.checked)}
                          aria-describedby="modal-refund-payment-hint"
                          className={salesStyles.refundCheckbox}
                        />
                        <span>Solicitar estorno automático no Mercado Pago (Orders API)</span>
                      </label>
                      <p id="modal-refund-payment-hint" className={salesStyles.refundOptionHint}>
                        Ao marcar esta opção, o sistema enviará o estorno total para a Orders API do Mercado Pago antes
                        de concluir o cancelamento e devolver o estoque. Deixe desmarcado para cancelar apenas no
                        painel (sinalizando estorno manual).
                      </p>
                    </div>
                  )}

                {selectedOrderMissingMpId && (
                    <div className={salesStyles.modalFieldGroup}>
                      <span id="modal-order-status-refund-note" className={salesStyles.fieldHint}>
                        Este pedido aprovado não possui identificador no Mercado Pago; o eventual reembolso deverá ser
                        realizado manualmente no painel do gateway.
                      </span>
                    </div>
                  )}

                <div className={salesStyles.modalFieldGroup}>
                  <label htmlFor="modal-tracking-code" className={salesStyles.modalLabel}>
                    Código de Rastreio
                  </label>
                  <input
                    id="modal-tracking-code"
                    name="tracking_code"
                    type="text"
                    autoComplete="off"
                    value={modalTrackingCode}
                    onChange={(e) => setModalTrackingCode(e.target.value)}
                    placeholder="Ex.: BR123456789BR"
                    className={`${salesStyles.modalInput} ${salesStyles.fullWidthControl}`}
                  />
                </div>

                <div className={salesStyles.modalActions}>
                  <Button type="button" variant="secondary" onClick={closeManageOrderModal}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" loading={savingOrder}>
                    Salvar Alterações
                  </Button>
                </div>
              </form>
            )}
          </Modal>
        </div>
      ) : (
        <div id="sales-panel-internal-products" role="tabpanel" aria-labelledby="sales-tab-internal-products">
          <AdminCrudBase
            apiEndpoint="/api/admin/internal-products"
            title="Produtos Internos (Venda Direta)"
            fields={internalProductFields}
            columns={internalProductColumns}
            initialFormData={initialInternalProductFormData}
            validationSchema={internalProductSchema}
            usePagination={true}
            itemsPerPage={10}
            mapItemToFormData={(item) => ({
              ...item,
              category: item.category ?? '',
              price:
                item.price !== null && item.price !== undefined && item.price !== ''
                  ? `R$ ${Number(item.price).toFixed(2).replace('.', ',')}`
                  : '',
              stock: String(item.stock ?? 0),
              shipping_type: item.shipping_type || 'free',
              shipping_cost:
                item.shipping_cost !== null && item.shipping_cost !== undefined && item.shipping_cost !== ''
                  ? `R$ ${Number(item.shipping_cost).toFixed(2).replace('.', ',')}`
                  : '0,00',
            })}
            newButtonText="+ Novo Produto Interno"
            saveButtonText="Salvar Produto Interno"
            updateButtonText="Atualizar Produto Interno"
            emptyMessage="Nenhum produto de venda interna cadastrado ainda."
            searchable={true}
            reorderable={true}
            onReorder={(items, p, perPage) => handleReorder('/api/admin/internal-products', items, p, perPage)}
            exportable={true}
            showItemCount={true}
            itemNameSingular="produto interno"
            itemNamePlural="produtos internos"
            readOnly={readOnly}
          />
        </div>
      )}
    </div>
  );
}

AdminSales.propTypes = {
  readOnly: PropTypes.bool,
  initialSubTab: PropTypes.oneOf(['orders', 'internal-products']),
};
