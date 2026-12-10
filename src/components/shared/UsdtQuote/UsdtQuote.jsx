import React from 'react';
import { formatUsdt, kopecksToUsdt } from '../../../shared/money';
import styles from './UsdtQuote.module.css';

// Сумма к переводу в USDT. Курс фиксированный — 1 USDT = 1 $, поэтому сумма та же,
// что и в долларах. Проп fixedRate (курс из заявки) принимается, но на расчёт не влияет.
const UsdtQuote = ({ kopecks, label = 'К переводу', className = '' }) => (
  <div className={[styles.quote, className].filter(Boolean).join(' ')} aria-live="polite">
    <span className={styles.label}>{label}</span>
    <span className={styles.value}>{formatUsdt(kopecks ? kopecksToUsdt(kopecks) : null)}</span>
    <span className={styles.note}>1 USDT = 1 $</span>
  </div>
);

export default UsdtQuote;
