import React from 'react';
import toast from 'react-hot-toast';
import { formatDay } from '../../../shared/dates';
import { commentTemplate } from '../../../shared/placement';
import styles from './Placement.module.css';

const copy = async (text, what) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} скопирован${what === 'Ссылка' ? 'а' : ''}`);
  } catch {
    toast.error('Не удалось скопировать — выделите текст вручную');
  }
};

export const Material = ({ label, value, copyLabel, mono = false }) => (
  <div className={styles.material}>
    <span className={styles.materialLabel}>{label}</span>
    <div className={styles.materialValue}>
      <span className={mono ? styles.code : undefined}>{value}</span>
      <button type="button" className={styles.copy} onClick={() => copy(value, copyLabel)}>
        Копировать
      </button>
    </div>
  </div>
);

const LINK_PLACES = {
  DESCRIPTION: 'в описание ролика',
  COMMENT: 'в комментарий под роликом',
};

/**
 * Общие материалы кампании для креатора: ссылка, промокод и готовый текст комментария.
 * Показываем только то, что нужно для выбранного варианта; videoLinks — надбавки за ссылку
 * в описании и в комментарии (DESCRIPTION, COMMENT), которые предлагает или выбрал креатор.
 */
const PlacementMaterials = ({ placement, withLink, withPromo, videoLinks = [] }) => {
  if (!placement) return null;
  const retainUntil = placement.retainUntil ? formatDay(placement.retainUntil) : null;
  const days = placement.retentionDays;
  const places = [withLink ? 'в ссылки профиля' : '', ...videoLinks.map((kind) => LINK_PLACES[kind] || '')].filter(
    Boolean
  );
  const kept = [
    withLink || videoLinks.length > 0 ? 'ссылку' : '',
    withPromo ? 'закреп' : '',
  ].filter(Boolean);
  const what = kept.join(' и ');
  return (
    <div className={styles.materials}>
      {places.length > 0 && placement.promoUrl && (
        <Material label={`Рекламная ссылка — ${places.join(', ')}`} value={placement.promoUrl} copyLabel="Ссылка" />
      )}
      {withPromo && placement.promoCode && (
        <>
          <Material label="Промокод" value={placement.promoCode} copyLabel="Промокод" mono />
          <Material
            label="Комментарий под роликом — закрепите его"
            value={commentTemplate({
              code: placement.promoCode,
              benefit: placement.promoBenefit,
              withLink,
            })}
            copyLabel="Текст"
          />
        </>
      )}
      {what && (
        <p className={styles.note}>
          {retainUntil
            ? `Держите ${what} до ${retainUntil}.`
            : days
              ? `После подачи держите ${what} ${days} дн.`
              : ''}{' '}
          {withPromo
            ? 'Ссылка и код общие для всех участников — заработок считаем по просмотрам вашего ролика.'
            : 'Ссылка общая для всех участников — заработок считаем по просмотрам вашего ролика.'}
        </p>
      )}
    </div>
  );
};

export default PlacementMaterials;
