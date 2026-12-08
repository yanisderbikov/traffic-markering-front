const HOSTS = [
  { platform: 'YOUTUBE_SHORTS', domains: ['youtube.com', 'youtu.be'] },
  { platform: 'TIKTOK', domains: ['tiktok.com'] },
  { platform: 'INSTAGRAM', domains: ['instagram.com', 'instagr.am'] },
];

export const VIDEO_PLATFORMS = HOSTS.map(({ platform }) => platform);

const hostOf = (url) => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`).hostname.toLowerCase();
  } catch {
    return null;
  }
};

export const detectPlatform = (url) => {
  const host = hostOf(url || '');
  if (!host) return null;
  const match = HOSTS.find(({ domains }) =>
    domains.some((domain) => host === domain || host.endsWith(`.${domain}`))
  );
  return match ? match.platform : null;
};

// Отказ сервера по самой ссылке или ролику (не распознали ссылку, чужой аккаунт, старый ролик) показываем под
// полем ссылки. Отказ по тематике тоже упоминает ролик, но у тематики своё поле
export const videoLinkError = (err) => {
  const message = err?.response?.status === 400 ? err.response.data?.message || '' : '';
  return /ссылк|ролик/i.test(message) && !/тематик/i.test(message) ? message : '';
};
