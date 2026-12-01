import { useEffect, useState } from 'react';
import { formatCountdown } from './useCountdown';

export const RESEND_COOLDOWN_SECONDS = 30;

export const useCooldown = () => {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const start = (seconds = RESEND_COOLDOWN_SECONDS) => setSecondsLeft(seconds);

  return { secondsLeft, start, active: secondsLeft > 0 };
};

// Сервер ответил 429 (лимит расчётов или проверок профиля): кнопку держим выключенной, сами не повторяем
export const RATE_LIMIT_COOLDOWN_SECONDS = 60;

export const isRateLimited = (err) => err?.response?.status === 429;

// Отсчёт честен только для минутного лимита («подождите минуту», «меньше минуты назад»). На часовой
// и суточный лимит сервер пишет «попробуйте позже» или «через пару часов» — там цифры на кнопке врут
export const isMinuteRateLimit = (err) =>
  isRateLimited(err) && /минут/i.test(String(err?.response?.data?.message || err?.response?.data?.error || ''));

/**
 * Пауза кнопки после 429: сами не повторяем, кнопку держим выключенной минуту. Подпись — wait('Рассчитать'):
 * «Рассчитать через 00:42» при минутном лимите, «Рассчитать позже» при остальных.
 */
export const useRateLimitCooldown = () => {
  const cooldown = useCooldown();
  const [countdown, setCountdown] = useState(false);

  const trip = (err) => {
    if (!isRateLimited(err)) return;
    setCountdown(isMinuteRateLimit(err));
    cooldown.start(RATE_LIMIT_COOLDOWN_SECONDS);
  };

  const wait = (verb) =>
    countdown ? `${verb} через ${formatCountdown(cooldown.secondsLeft * 1000)}` : `${verb} позже`;

  return { ...cooldown, trip, wait };
};
