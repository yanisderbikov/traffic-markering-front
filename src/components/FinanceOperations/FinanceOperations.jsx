import React, { useMemo, useState } from 'react';
import OperationRows, { LoadMoreRows } from '../shared/OperationRows/OperationRows';
import useOperationPages from '../shared/OperationRows/useOperationPages';
import Skeleton from '../shared/Skeleton/Skeleton';
import { OPERATION_STATUS_LABELS, WALLET_TRANSACTION_LABELS } from '../../shared/dictionaries';
import { financeOperationLink } from '../../shared/routes';
import { pluralize } from '../../shared/requirements';
import ui from '../../shared/ui.module.css';
import styles from './FinanceOperations.module.css';

const TYPES = Object.keys(WALLET_TRANSACTION_LABELS);
const STATUSES = Object.keys(OPERATION_STATUS_LABELS);

const matches = (row, query) =>
  [row.ownerName, row.subtitle, row.source?.label, row.destination?.label]
    .filter(Boolean)
    .some((value) => value.toLowerCase().includes(query));

const FinanceOperations = () => {
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const { rows, loading, loadingMore, error, hasMore, loadMore } = useOperationPages({
    type,
    status,
  });

  const normalizedQuery = query.trim().toLowerCase();
  // Тип и статус фильтрует сервер, а поиск по имени — только среди уже загруженных строк
  const visible = useMemo(
    () => (normalizedQuery ? rows.filter((row) => matches(row, normalizedQuery)) : rows),
    [rows, normalizedQuery]
  );
  const loaded = `${rows.length} ${pluralize(rows.length, ['операция', 'операции', 'операций'])}`;

  return (
    <div className={ui.page}>
      <header className={ui.pageHead}>
        <div className={ui.pageHeadMain}>
          <span className={ui.eyebrow}>Финансы</span>
          <h1 className={ui.title}>Все операции</h1>
          <p className={ui.subtitle}>
            Одна таблица по всем кошелькам: пополнения рекламодателей, резервы под кампании,
            начисления креаторам и выводы в USDT. У каждой строки видно, откуда и куда ушли деньги.
          </p>
        </div>
      </header>

      <div className={styles.filters}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${ui.input} ${styles.search}`}
          placeholder="Имя, кампания, адрес — среди загруженных"
          aria-label="Поиск по имени, кампании или адресу среди загруженных операций"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className={`${ui.input} ${styles.select}`}
          aria-label="Тип операции"
        >
          <option value="">Все типы</option>
          {TYPES.map((item) => (
            <option key={item} value={item}>
              {WALLET_TRANSACTION_LABELS[item]}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${ui.input} ${styles.select}`}
          aria-label="Статус операции"
        >
          <option value="">Все статусы</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {OPERATION_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
        <span className={styles.count}>
          {loading ? (
            <Skeleton width="6ch" />
          ) : normalizedQuery ? (
            `найдено ${visible.length} среди загруженных ${rows.length}`
          ) : (
            `${loaded}${hasMore ? ' · есть ещё' : ''}`
          )}
        </span>
      </div>

      <section className={ui.card}>
        <OperationRows
          rows={visible}
          loading={loading}
          error={error}
          linkFor={financeOperationLink}
          emptyText={
            normalizedQuery && hasMore
              ? 'Среди загруженных операций совпадений нет.'
              : 'Операций с такими условиями нет.'
          }
        />
        {!loading && !error && (
          <LoadMoreRows
            hasMore={hasMore}
            loading={loadingMore}
            onClick={loadMore}
            note={
              normalizedQuery
                ? 'Поиск по имени идёт только по загруженным строкам — загрузите ещё, чтобы искать дальше.'
                : null
            }
          />
        )}
      </section>
    </div>
  );
};

export default FinanceOperations;
