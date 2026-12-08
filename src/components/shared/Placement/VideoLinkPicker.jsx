import React from 'react';
import { formatRubles } from '../../../shared/money';
import { Material } from './PlacementMaterials';
import ui from '../../../shared/ui.module.css';
import styles from './Placement.module.css';

const HINTS = {
  DESCRIPTION: 'Проверим описание ролика автоматически.',
  COMMENT: 'Комментарий от вашего аккаунта под этим роликом. Проверит менеджер.',
};

/**
 * Надбавки за рекламную ссылку под роликом: креатор отмечает при подаче, что поставил ссылку в описание
 * и (или) в комментарий. Каждую менеджер подтверждает отдельно от ролика.
 *
 * @param options надбавки, которые предлагает объявление (videoLinkOptions)
 * @param value { withDescriptionLink, withCommentLink }
 */
const VideoLinkPicker = ({
  options,
  value,
  onChange,
  commentUrl,
  onCommentUrlChange,
  promoUrl,
  retentionDays,
  disabled = false,
}) => {
  if (!options || options.length === 0) return null;
  const withComment = Boolean(value?.withCommentLink);
  return (
    <div className={styles.materials}>
      {promoUrl && (
        <Material label="Рекламная ссылка — в описание ролика или комментарий" value={promoUrl} copyLabel="Ссылка" />
      )}
      <div className={styles.toggles}>
        {options.map((option) => (
          <label key={option.kind} className={styles.toggle}>
            <input
              type="checkbox"
              checked={Boolean(value?.[option.flag])}
              onChange={(e) => onChange({ ...value, [option.flag]: e.target.checked })}
              disabled={disabled}
            />
            <span>
              {option.label} · +{formatRubles(option.bonus)} за 1 000
              <span className={styles.toggleHint}>{HINTS[option.kind]}</span>
            </span>
          </label>
        ))}
      </div>
      {withComment && onCommentUrlChange && (
        <input
          type="url"
          className={ui.input}
          placeholder="Ссылка на комментарий, если площадка её даёт"
          value={commentUrl}
          onChange={(e) => onCommentUrlChange(e.target.value)}
          maxLength={1024}
          disabled={disabled}
        />
      )}
      <p className={styles.note}>
        Отмечайте, только если ссылка уже стоит. Надбавка засчитывается после срока размещения
        {retentionDays ? ` — держите ссылку ${retentionDays} дн. после подачи` : ''}. Без неё ролик оплачивается по
        обычной ставке.
      </p>
    </div>
  );
};

export default VideoLinkPicker;
