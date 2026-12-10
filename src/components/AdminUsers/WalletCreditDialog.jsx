import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../apiClient';
import Field from '../shared/Field/Field';
import FieldError from '../shared/FieldError/FieldError';
import Icon from '../shared/Icon/Icon';
import { errorMessage } from '../../shared/auth';
import { formatRubInput, formatRubles, rubToKopecks } from '../../shared/money';
import ui from '../../shared/ui.module.css';
import styles from './WalletCreditDialog.module.css';

const creditUrl = (userId) => `/api/superadmin/users/${userId}/wallet-credit`;
/** Миллиард долларов (в центах) — потолок бэка за одно зачисление */
const MAX_KOPECKS = 100_000_000_000;

/** У кого есть кошелёк: заказчики, креаторы и админы (у них кабинеты обоих) */
export const WALLET_ROLES = new Set(['CUSTOMER', 'CREATOR', 'ADMIN', 'SUPER_ADMIN']);

/**
 * Супер-админ зачисляет деньги на кошелёк без перевода — только на dev (флаг на бэке).
 * На бэке это обычная проводка ADMIN_CREDIT: видна в истории кошелька и в «Операциях».
 */
const WalletCreditDialog = ({ user, onClose, onCredited }) => {
  const dialogRef = useRef(null);
  const amountRef = useRef(null);
  const [amountRub, setAmountRub] = useState('');
  const [comment, setComment] = useState('');
  const [amountError, setAmountError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      amountRef.current?.focus();
    }
  }, []);

  const close = (event) => {
    event?.preventDefault();
    if (!busy) onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    const amountKopecks = rubToKopecks(amountRub);
    if (!amountKopecks || amountKopecks <= 0) {
      setAmountError('Укажите сумму больше нуля');
      return;
    }
    if (amountKopecks > MAX_KOPECKS) {
      setAmountError('Не больше миллиарда долларов за раз');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiClient.instance.post(creditUrl(user.id), {
        amountKopecks,
        comment: comment.trim() || undefined,
      });
      const transaction = res.data?.transaction;
      toast.success(
        `${user.name || user.email}: +${formatRubles(amountKopecks)}` +
          (transaction ? `, на кошельке ${formatRubles(transaction.balanceAfterKopecks)}` : '')
      );
      onCredited?.(res.data);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Не удалось зачислить'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={close}
      onClick={(event) => event.target === dialogRef.current && close(event)}
      aria-labelledby="wallet-credit-title"
    >
      <form className={styles.body} onSubmit={submit} noValidate>
        <header className={styles.head}>
          <div>
            <h2 id="wallet-credit-title" className={styles.title}>
              Пополнить кошелёк
            </h2>
            <p className={styles.subject}>
              {user.name || user.email}
              {user.name ? ` · ${user.email}` : ''}
            </p>
          </div>
          <button type="button" className={styles.close} onClick={close} disabled={busy} aria-label="Закрыть">
            <Icon name="close" size={18} />
          </button>
        </header>

        <Field label="Сумма, $ *">
          <input
            ref={amountRef}
            type="text"
            inputMode="decimal"
            value={amountRub}
            onChange={(e) => {
              setAmountRub(formatRubInput(e.target.value));
              setAmountError('');
              setError('');
            }}
            className={ui.input}
            aria-invalid={amountError ? 'true' : undefined}
            autoComplete="off"
            disabled={busy}
          />
          <FieldError>{amountError}</FieldError>
        </Field>

        <div className={styles.gap} />

        <Field label="Комментарий">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={ui.input}
            maxLength={500}
            placeholder="Зачислено администратором"
            autoComplete="off"
            disabled={busy}
          />
        </Field>

        <p className={`${ui.hint} ${styles.note}`}>
          Деньги появятся на балансе сразу, без перевода и проверки финансиста. Это обычная операция
          «начисление администратором» — её видно в истории кошелька и во{' '}
          <Link to="/app/finance/operations" className={ui.linkAccent}>
            всех операциях
          </Link>
          . Работает только на тестовом окружении.
        </p>
        {error && <p className={`${ui.errorText} ${styles.note}`}>{error}</p>}

        <div className={styles.actions}>
          <button type="button" className={ui.btnGhost} onClick={close} disabled={busy}>
            Отмена
          </button>
          <button type="submit" className={ui.btnPrimary} disabled={busy}>
            {busy ? 'Зачисляем…' : 'Зачислить'}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default WalletCreditDialog;
