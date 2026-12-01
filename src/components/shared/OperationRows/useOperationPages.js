import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../../apiClient';
import { errorMessage } from '../../../shared/auth';

export const OPERATIONS_PAGE_SIZE = 200;

const pageOf = (res) => (Array.isArray(res.data) ? res.data : []);

/**
 * Журнал финансиста страницами: фильтры применяет сервер, следующая страница — before=publicId
 * последней полученной строки. Пришло меньше страницы — дальше строк нет.
 */
const useOperationPages = ({ userId, type, status } = {}) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  // Ответ на старые фильтры, пришедший после смены фильтров, не должен затереть новый список
  const generation = useRef(0);

  const fetchPage = useCallback(
    (before) =>
      apiClient.api.financeOperations({
        userId: userId ?? undefined,
        type: type || undefined,
        status: status || undefined,
        limit: OPERATIONS_PAGE_SIZE,
        before,
      }),
    [userId, type, status]
  );

  const reload = useCallback(async () => {
    const current = ++generation.current;
    try {
      const page = pageOf(await fetchPage());
      if (current !== generation.current) return;
      setRows(page);
      setHasMore(page.length === OPERATIONS_PAGE_SIZE);
      setError('');
    } catch (err) {
      if (current !== generation.current) return;
      setError(errorMessage(err, 'Не удалось загрузить операции'));
    } finally {
      if (current === generation.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [fetchPage]);

  useEffect(() => {
    setLoading(true);
    setError('');
    reload();
  }, [reload]);

  const loadMore = useCallback(async () => {
    const last = rows[rows.length - 1];
    if (!last || loadingMore) return;
    const current = generation.current;
    setLoadingMore(true);
    try {
      const page = pageOf(await fetchPage(last.publicId));
      if (current !== generation.current) return;
      setRows((prev) => {
        const seen = new Set(prev.map((row) => row.publicId));
        return [...prev, ...page.filter((row) => !seen.has(row.publicId))];
      });
      setHasMore(page.length === OPERATIONS_PAGE_SIZE);
    } catch (err) {
      if (current === generation.current) {
        toast.error(errorMessage(err, 'Не удалось загрузить следующие операции'));
      }
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }, [rows, loadingMore, fetchPage]);

  return { rows, loading, loadingMore, error, hasMore, reload, loadMore };
};

export default useOperationPages;
