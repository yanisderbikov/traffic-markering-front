import apiClient from '../../apiClient';

// Бэк держит рейтинг в кеше на час, поэтому дёргать эти ручки можно смело
export const RATING_TOP_SIZE = 3;
export const RATING_PAGE_SIZE = 20;

export const loadRatingTop = () =>
  apiClient.instance.get('/api/rating/top', { params: { limit: RATING_TOP_SIZE } });

export const loadRatingPage = (page) =>
  apiClient.instance.get('/api/rating', { params: { page, size: RATING_PAGE_SIZE } });

export const loadRatingCreator = (userId) =>
  apiClient.instance.get(`/api/rating/creators/${encodeURIComponent(userId)}`);

export const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

export const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('') || '?';

const UPDATED_FORMATTER = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** Когда пересчитан рейтинг — в часовом поясе браузера: «10 дек., 14:05». */
export const formatUpdated = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? UPDATED_FORMATTER.format(date) : '';
};
