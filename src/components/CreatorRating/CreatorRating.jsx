import React, { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useRequest } from '../AppHome/useRequest';
import { plural } from '../AppHome/homeStats';
import { errorMessage } from '../../shared/auth';
import { formatRubles } from '../../shared/money';
import Skeleton, { SkeletonTableRows } from '../shared/Skeleton/Skeleton';
import { MEDALS, RATING_PAGE_SIZE, formatUpdated, initials, loadRatingPage } from './ratingApi';
import ui from '../../shared/ui.module.css';
import styles from './CreatorRating.module.css';

const SKELETON_COLUMNS = [
  { width: '3ch' },
  { width: '16ch' },
  { width: '3ch', className: ui.right },
  { width: '9ch', className: ui.right },
];

// В адресе страница с единицы (?page=2), в API — с нуля
const pageFromSearch = (searchParams) => {
  const value = Number.parseInt(searchParams.get('page') || '1', 10);
  return Number.isFinite(value) && value > 0 ? value : 1;
};

const CreatorRating = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = pageFromSearch(searchParams);
  const loader = useCallback(() => loadRatingPage(page - 1), [page]);
  const { data, error, loading } = useRequest(true, loader);

  const rows = data?.items ?? [];
  const total = data?.totalItems ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const goTo = (next) => {
    setSearchParams(next > 1 ? { page: String(next) } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={ui.page}>
      <Link to="/app" className={ui.backLink}>
        ← На главную
      </Link>
      <header className={ui.pageHead}>
        <div className={ui.pageHeadMain}>
          <span className={ui.eyebrow}>Рейтинг</span>
          <h1 className={ui.title}>Рейтинг креаторов</h1>
          <p className={ui.subtitle}>
            Кто больше всех заработал на просмотрах. Нажмите на креатора, чтобы увидеть заработок
            по каждому объявлению.
          </p>
        </div>
      </header>

      {error && <p className={ui.errorBanner}>{errorMessage(error, 'Не удалось загрузить рейтинг')}</p>}

      <section className={ui.card}>
        {!loading && !error && rows.length === 0 ? (
          <p className={ui.message}>
            {page > 1 && total > 0
              ? 'На этой странице никого нет.'
              : 'Пока никто не получил начислений.'}
          </p>
        ) : (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th className={styles.placeCol}>Место</th>
                  <th>Креатор</th>
                  <th className={ui.right}>Объявлений</th>
                  <th className={ui.right}>Заработано</th>
                </tr>
              </thead>
              <tbody aria-busy={loading || undefined}>
                {loading && <SkeletonTableRows columns={SKELETON_COLUMNS} rows={6} />}
                {!loading &&
                  rows.map((row) => (
                    <tr key={row.userId}>
                      <td className={styles.placeCol}>
                        <span className={styles.place}>{MEDALS[row.place] || row.place}</span>
                      </td>
                      <td>
                        <Link to={`/app/rating/${row.userId}`} className={styles.who}>
                          <span className={ui.avatar} aria-hidden="true">
                            {initials(row.name)}
                          </span>
                          <span className={styles.whoName}>{row.name}</span>
                        </Link>
                      </td>
                      <td className={ui.right}>{row.campaignsCount}</td>
                      <td className={`${ui.right} ${ui.money} ${ui.success}`}>
                        {formatRubles(row.earnedKopecks)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className={styles.pager}>
        <span className={ui.muted}>
          {loading ? (
            <Skeleton width="16rem" />
          ) : total > 0 ? (
            `${total} ${plural(total, ['креатор', 'креатора', 'креаторов'])} · обновлено ${formatUpdated(data.updatedAt)}`
          ) : null}
        </span>
        {totalPages > 1 && (
          <nav className={styles.pagerButtons} aria-label="Страницы рейтинга">
            <button
              type="button"
              className={ui.btnSecondary}
              disabled={loading || page <= 1}
              onClick={() => goTo(page - 1)}
            >
              ← Назад
            </button>
            <span className={styles.pagerLabel}>
              {page} из {totalPages}
            </span>
            <button
              type="button"
              className={ui.btnSecondary}
              disabled={loading || page >= totalPages}
              onClick={() => goTo(page + 1)}
            >
              Дальше →
            </button>
          </nav>
        )}
      </div>
      <p className={ui.hint}>
        Рейтинг пересчитывается раз в час. На странице по {RATING_PAGE_SIZE} креаторов.
      </p>
    </div>
  );
};

export default CreatorRating;
