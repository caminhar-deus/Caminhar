/**
 * Utilitário de formatação de data e hora dos pedidos do visitante.
 *
 * @module utils/format-order-date
 */

const pad2 = (value) => String(value).padStart(2, '0');

/**
 * Formata uma data/hora no padrão brasileiro `dd/mm/aaaa - HH:mm:ss`
 * usando o fuso horário local do navegador/ambiente e relógio 24h (00–23).
 *
 * @param {Date|string|number|null|undefined} value - Valor de data/hora do pedido.
 * @returns {string} Data formatada como `XX/XX/XXXX - YY:YY:YY` ou `'-'` quando inválida/ausente.
 */
export function formatOrderDateTime(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return '-';
  }
  if (typeof value === 'string' && value.trim() === '') {
    return '-';
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return '-';
  }
  if (!(value instanceof Date) && typeof value !== 'string' && typeof value !== 'number') {
    return '-';
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = String(date.getFullYear()).padStart(4, '0');
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  return `${day}/${month}/${year} - ${hours}:${minutes}:${seconds}`;
}

/**
 * Resolve a data formatada (`dd/mm/aaaa - HH:mm:ss`) e o timestamp ISO-8601 para `<time dateTime>`.
 *
 * @param {Date|string|number|null|undefined} value - Valor de data/hora do pedido.
 * @returns {{ formatted: string, iso: string } | null} Objeto formatado ou `null` quando inválida/ausente.
 */
export function resolveOrderDateTime(value) {
  const formatted = formatOrderDateTime(value);
  if (formatted === '-') {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return {
    formatted,
    iso: date.toISOString(),
  };
}
