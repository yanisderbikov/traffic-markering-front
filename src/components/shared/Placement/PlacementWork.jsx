import React, { useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../../apiClient';
import ProofPicker from './ProofPicker';
import PlacementMaterials from './PlacementMaterials';
import { PartFacts, PlacementSummary } from './PlacementReview';
import { errorMessage } from '../../../shared/auth';
import { PLACEMENT_CHIP, isSnapshotWork, placementParts } from '../../../shared/placement';
import ui from '../../../shared/ui.module.css';
import styles from './Placement.module.css';

const REVISABLE = ['PENDING', 'REJECTED'];

// Что прикладывать при исправлении: файл обязателен только для промокода в закрепе
const FIX_PROOF = {
  LINK: {
    label: 'Скриншот профиля со ссылкой',
    hint: 'Если ссылка уже в профиле, можно без файла — проверим профиль автоматически.',
  },
  PROMO: {
    label: 'Скриншот или запись экрана с закреплённым комментарием',
    hint: 'Должно быть видно ролик, ваш комментарий с промокодом и отметку «закреплено».',
    required: true,
    withUrl: true,
  },
  DESCRIPTION: {
    label: 'Скриншот описания ролика со ссылкой',
    hint: 'Если ссылка уже в описании, можно без файла — проверим описание автоматически.',
  },
  COMMENT: {
    label: 'Скриншот комментария со ссылкой',
    hint: 'Можно без файла: менеджер проверит комментарии под роликом.',
    withUrl: true,
  },
};

const FixForm = ({ application, part, onDone, onCancel }) => {
  const [proof, setProof] = useState(null);
  const [proofUrl, setProofUrl] = useState(part.proofUrl || '');
  const [sending, setSending] = useState(false);
  const rules = FIX_PROOF[part.kind] || FIX_PROOF.PROMO;

  const submit = async () => {
    setSending(true);
    try {
      await apiClient.api.resubmitPlacementProof(application.id, part.kind.toLowerCase(), {
        proofKey: proof?.key || null,
        proofUrl: proofUrl.trim() || null,
      });
      toast.success('Отправили на проверку');
      await onDone();
    } catch (err) {
      toast.error(errorMessage(err, 'Не удалось отправить исправление'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.section}>
      <ProofPicker
        value={proof}
        onChange={setProof}
        disabled={sending}
        label={rules.label}
        hint={rules.hint}
      />
      {rules.withUrl && (
        <input
          type="url"
          className={ui.input}
          placeholder="Ссылка на комментарий, если есть"
          value={proofUrl}
          onChange={(e) => setProofUrl(e.target.value)}
          maxLength={1024}
          disabled={sending}
        />
      )}
      <div className={styles.partActions}>
        <button
          type="button"
          className={`${ui.btnPrimary} ${ui.btnSmall}`}
          onClick={submit}
          disabled={sending || (rules.required && !proof)}
        >
          {sending ? 'Отправляем…' : 'Отправить на проверку'}
        </button>
        <button type="button" className={`${ui.btnSecondary} ${ui.btnSmall}`} onClick={onCancel} disabled={sending}>
          Отмена
        </button>
      </div>
    </div>
  );
};

const selected = (part) => Boolean(part?.state) && part.state !== 'NOT_SELECTED';

/**
 * Надбавки работы в кабинете креатора: материалы кампании, снимок при подаче («ссылка и промокод») и
 * судьба каждой надбавки — с исправлением, отказом от надбавки и повторной проверкой ссылки.
 * У обычного отклика это только ссылка в описании ролика и в комментарии.
 */
const PlacementWork = ({ application, onChanged }) => {
  const placement = application.placement;
  const [fixing, setFixing] = useState(null);
  const [busy, setBusy] = useState(null);
  if (!placement) return null;

  const snapshot = isSnapshotWork(application);
  const withLink = selected(placement.link);
  const withPromo = selected(placement.promo);
  const videoParts = [placement.description, placement.comment];
  const offeredVideoLinks = videoParts.filter((part) => part?.offered).map((part) => part.kind);
  const selectedVideoLinks = videoParts.filter(selected).map((part) => part.kind);
  const submitted = snapshot ? Boolean(placement.submittedAt) : application.status !== 'IN_PROGRESS';
  const live = submitted && application.status !== 'REJECTED';
  const parts = placementParts(placement);

  const decline = async (part) => {
    if (!window.confirm(`Продолжить без надбавки «${part.kindDescription}»? Ставка станет меньше.`)) return;
    setBusy(part.kind);
    try {
      await apiClient.api.declinePlacement(application.id, part.kind.toLowerCase());
      toast.success('Продолжаем без этой надбавки');
      await onChanged?.();
    } catch (err) {
      toast.error(errorMessage(err, 'Не удалось отказаться от надбавки'));
    } finally {
      setBusy(null);
    }
  };

  const recheck = async () => {
    setBusy('check');
    try {
      await apiClient.api.recheckPlacementLink(application.id);
      toast.success('Профиль проверен');
      await onChanged?.();
    } catch (err) {
      toast.error(errorMessage(err, 'Не удалось проверить профиль'));
    } finally {
      setBusy(null);
    }
  };

  if (!submitted) {
    return (
      <div className={styles.section}>
        <PlacementMaterials
          placement={placement}
          withLink={withLink}
          withPromo={withPromo}
          videoLinks={offeredVideoLinks}
        />
      </div>
    );
  }
  // Обычный отклик без отмеченных ссылок под роликом: показывать нечего
  if (!snapshot && parts.length === 0) return null;

  return (
    <div className={styles.section}>
      <PlacementSummary placement={placement} snapshot={snapshot} />
      {parts.length > 0 && (
        <ul className={styles.parts}>
          {parts.map((part) => (
            <li key={part.kind} className={styles.part}>
              <div className={styles.partHead}>
                <span>{part.kindDescription}</span>
                <span className={PLACEMENT_CHIP[part.state] || ui.chipOutline}>{part.stateDescription}</span>
              </div>
              <PartFacts part={part} />
              {fixing === part.kind ? (
                <FixForm
                  application={application}
                  part={part}
                  onCancel={() => setFixing(null)}
                  onDone={async () => {
                    setFixing(null);
                    await onChanged?.();
                  }}
                />
              ) : (
                live &&
                REVISABLE.includes(part.state) && (
                  <div className={styles.partActions}>
                    <button
                      type="button"
                      className={`${ui.btnSecondary} ${ui.btnSmall}`}
                      onClick={() => setFixing(part.kind)}
                      disabled={busy !== null}
                    >
                      Исправить
                    </button>
                    {part.kind === 'LINK' && (
                      <button
                        type="button"
                        className={`${ui.btnSecondary} ${ui.btnSmall}`}
                        onClick={recheck}
                        disabled={busy !== null}
                      >
                        {busy === 'check' ? 'Проверяем…' : 'Проверить снова'}
                      </button>
                    )}
                    <button
                      type="button"
                      className={ui.linkMuted}
                      onClick={() => decline(part)}
                      disabled={busy !== null}
                    >
                      Продолжить без надбавки
                    </button>
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      )}
      {live && (withLink || withPromo || selectedVideoLinks.length > 0) && (
        <PlacementMaterials
          placement={placement}
          withLink={withLink}
          withPromo={withPromo}
          videoLinks={selectedVideoLinks}
        />
      )}
    </div>
  );
};

export default PlacementWork;
