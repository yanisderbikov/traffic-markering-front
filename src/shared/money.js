// Деньги везде (в БД, API и здесь) считаются в центах — целыми числами,
// чтобы не ловить ошибки округления float. В доллары переводим только для показа.
//
// Валюта — доллар США. «kopecks»/«rub» в именах функций, пропсов и полей API
// (amountKopecks, formatRubles, rubToKopecks…) теперь означают центы и доллары
// (минорные и основные единицы USD); имена оставлены ради совместимости.

const RUB_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

// Есть центы — показываем оба знака: «2 999,50 $», а не «2 999,5 $»
const CENTS_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const VIEWS_FORMATTER = new Intl.NumberFormat('ru-RU');

/** Центы → доллары числом: 150000 → 1500. */
export const kopecksToRub = (kopecks) => {
  if (kopecks == null) return null;
  return Number(kopecks) / 100;
};

/** Центы → строка для показа: 150000 → «1 500 $», 299950 → «2 999,50 $». */
export const formatRubles = (kopecks) => {
  if (kopecks == null) return '—';
  const cents = Number(kopecks);
  const formatter = cents % 100 === 0 ? RUB_FORMATTER : CENTS_FORMATTER;
  return `${formatter.format(cents / 100)} $`;
};

/**
 * Строка из инпута → центы. Пользователь пишет и «1500», и «1500,50»,
 * поэтому запятую приводим к точке; пустое поле — это null, а не ноль,
 * иначе форма отправит на бэк нулевую ставку вместо «поле не заполнено».
 */
export const rubToKopecks = (value) => {
  if (value == null) return null;
  const normalized = String(value).replace(/\s/g, '').replace(',', '.');
  if (normalized === '') return null;
  const rubles = Number(normalized);
  if (!Number.isFinite(rubles)) return null;
  return Math.round(rubles * 100);
};

/**
 * Строка из денежного инпута → она же с разрядами: «1500000» → «1 500 000»,
 * «1500,5» → «1 500,5». Хвостовая запятая не теряется, чтобы дробную часть
 * можно было допечатать; дробь режется до центов.
 */
export const formatRubInput = (value) => {
  if (value == null) return '';
  const raw = String(value).replace(/\./g, ',').replace(/[^\d,]/g, '');
  if (raw === '') return '';
  const [integer, ...fractionParts] = raw.split(',');
  const grouped = integer
    .replace(/^0+(?=\d)/, '')
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (fractionParts.length === 0) return grouped;
  return `${grouped || '0'},${fractionParts.join('').slice(0, 2)}`;
};

/** Центы со знаком → «+1 500 $» или «−300 $»: для журнала операций. */
export const signedRubles = (kopecks) => {
  const amount = Number(kopecks) || 0;
  return `${amount < 0 ? '−' : '+'}${formatRubles(Math.abs(amount))}`;
};

/** Просмотры → строка с разрядами: 12400 → «12 400». */
export const formatViews = (n) => {
  if (n == null) return '—';
  return VIEWS_FORMATTER.format(Number(n));
};

export const formatIntInput = (value) => {
  if (value == null) return '';
  const digits = String(value).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

export const parseIntInput = (value) => {
  if (value == null) return null;
  const digits = String(value).replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
};

const COMPACT_RUB_FORMATTER = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

const COMPACT_RUB_UNITS = [
  { size: 1_000_000_000, suffix: ' млрд $' },
  { size: 1_000_000, suffix: ' млн $' },
  { size: 1_000, suffix: ' тыс. $' },
];

const compactRubUnit = (rubles) => {
  const index = COMPACT_RUB_UNITS.findIndex(({ size }) => rubles >= size);
  if (index === -1) return null;
  const roundsToNextUnit = index > 0 && rubles / COMPACT_RUB_UNITS[index].size >= 999.95;
  return COMPACT_RUB_UNITS[roundsToNextUnit ? index - 1 : index];
};

export const formatRublesCompact = (kopecks) => {
  if (kopecks == null) return '—';
  const rubles = Number(kopecks) / 100;
  const unit = compactRubUnit(Math.abs(rubles));
  if (!unit) return formatRubles(kopecks);
  return `${COMPACT_RUB_FORMATTER.format(rubles / unit.size)}${unit.suffix}`;
};

const USDT_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const RATE_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

// 1 USDT = 1 $: сумма в USDT равна сумме в долларах
export const kopecksToUsdt = (kopecks) => {
  if (kopecks == null) return null;
  return Math.abs(Number(kopecks)) / 100;
};

export const formatUsdt = (amount) => {
  if (amount == null) return '—';
  return `${USDT_FORMATTER.format(amount)} USDT`;
};

export const formatRate = (dollarsPerUsdt) => `${RATE_FORMATTER.format(dollarsPerUsdt)} $`;

export const commissionOf = (kopecks, percent) => {
  const amount = Number(kopecks) || 0;
  const rate = Number(percent) || 0;
  if (amount <= 0 || rate <= 0) return 0;
  return Math.round((amount * rate) / 100);
};

export const formatPercent = (percent) =>
  `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(Number(percent) || 0)}%`;
