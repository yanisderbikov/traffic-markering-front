import toast from 'react-hot-toast';
import apiClient from '../apiClient';
import { errorMessage } from './auth';

// Вход через Telegram-бота. Браузер держит секрет попытки и по нему забирает токен,
// когда человек подтвердит вход в боте.

const http = apiClient.instance;
const PENDING_KEY = 'tg_auth_pending';

export const telegramAuthApi = {
  start: (body = {}) => http.post('/api/auth/telegram/start', body).then((r) => r.data),
  poll: (secret) => http.post('/api/auth/telegram/poll', { secret }).then((r) => r.data),
  attach: (secret) => http.post('/api/auth/telegram/attach', { secret }).then((r) => r.data),
  addEmail: (email, code) => http.post('/api/auth/email', { email, code }).then((r) => r.data),
};

const storage = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

/** Telegram подтверждён, но учётки нет: после входа по почте привяжем его к ней, если у неё нет другого Telegram */
export const rememberPendingTelegram = (secret, telegram) => {
  try {
    storage()?.setItem(PENDING_KEY, JSON.stringify({ secret, telegram }));
  } catch {
    // приватный режим — просто не запомним
  }
};

export const pendingTelegram = () => {
  try {
    const raw = storage()?.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const forgetPendingTelegram = () => {
  try {
    storage()?.removeItem(PENDING_KEY);
  } catch {
    // нечего чистить
  }
};

/**
 * Привязать Telegram из бота к учётке, в которую уже вошли. Не бросает — вход при этом остаётся в силе.
 * { telegram } — привязан; { error, status } — сервер отказал:
 * 409 — к аккаунту уже привязан другой Telegram, 410 — ссылка из бота устарела.
 */
export const attachTelegram = async (secret, telegram) => {
  try {
    const result = await telegramAuthApi.attach(secret);
    return { telegram: result.telegram || telegram || 'Telegram' };
  } catch (err) {
    return { error: errorMessage(err, 'Не удалось привязать Telegram.'), status: err?.response?.status };
  }
};

/** После входа по почте: привязать Telegram из бота, если он ждёт. null — привязывать нечего */
export const attachPendingTelegram = async () => {
  const pending = pendingTelegram();
  if (!pending) return null;
  forgetPendingTelegram();
  return attachTelegram(pending.secret, pending.telegram);
};

/** Итог attachTelegram — тостом. Отказ не выкидывает из кабинета: подсказываем, где в профиле управлять Telegram */
export const announceTelegramAttach = (result) => {
  if (!result) return;
  if (result.telegram) {
    toast.success(`Telegram ${result.telegram} привязан — теперь можно входить через него`);
    return;
  }
  // Сервер обычно сам говорит, что сделать в профиле — тогда только называем раздел, без повтора.
  // Не «привяжите»: у учётки уже может быть другой Telegram, и в профиле будет «Отвязать», а не «Привязать»
  const hint = /профил/i.test(result.error || '')
    ? 'Вход выполнен. Раздел профиля — «Вход и уведомления».'
    : 'Вход выполнен. Управлять Telegram можно в профиле, в разделе «Вход и уведомления».';
  toast.error(`${result.error} ${hint}`, { duration: 10000 });
};

export const applyAuth = (auth) => {
  if (!auth?.token) throw new Error('В ответе сервера нет токена');
  apiClient.setToken(auth.token);
};
