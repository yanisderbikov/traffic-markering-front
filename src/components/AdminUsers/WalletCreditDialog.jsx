import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../apiClient';
import Field from '../shared/Field/Field';
import FieldError from '../shared/FieldError/FieldError';
import Icon from '../shared/Icon/Icon';
import ProofUploader from '../shared/ProofUploader/ProofUploader';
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
 * Супер-админ зачисляет на кошелёк деньги, пришедшие напрямую, мимо заявки на пополнение.
 * Номер транзакции обязателен (один перевод зачисляется только раз), скриншоты — по желанию, комиссии нет.
 * На бэке это проводка ADMIN_CREDIT с переводом: видна в истории кошелька и в «Операциях».
 */
const WalletCreditDialog = ({ user, onClose, onCredited }) => {
  const dialogRef = useRef(null);
  const amountRef = useRef(null);
  const [amountRub, setAmountRub] = useState('');
  const [txId, setTxId] = useState('');
  const [proofs, setProofs] = useState([]);
  const [comment, setComment] = useState('');
  const [amountError, setAmountError] = useState('');
  const [txIdError, setTxIdError] = useState('');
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
    let invalid = false;
    if (!amountKopecks || amountKopecks <= 0) {
      setAmountError('Укажите сумму больше нуля');
      invalid = true;
    } else if (amountKopecks > MAX_KOPECKS) {
      setAmountError('Не больше миллиарда долларов за раз');
      invalid = true;
    }
    if (!txId.trim()) {
      setTxIdError('Укажите номер транзакции перевода');
      invalid = true;
    }
    if (invalid) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiClient.instance.post(creditUrl(user.id), {
        amountKopecks,
        txId: txId.trim(),
        proofKeys: proofs.length ? proofs.map((proof) => proof.key) : undefined,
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

        <Field label="Номер транзакции *">
          <input
            type="text"
            value={txId}
            onChange={(e) => {
              setTxId(e.target.value);
              setTxIdError('');
              setError('');
            }}
            className={ui.input}
            aria-invalid={txIdError ? 'true' : undefined}
            maxLength={255}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
          />
          <FieldError>{txIdError}</FieldError>
          <span className={ui.hint}>
            Хеш перевода USDT или номер платёжки. Один и тот же перевод дважды не зачислить.
          </span>
        </Field>

        <div className={styles.gap} />

        <ProofUploader
          proofs={proofs}
          onChange={setProofs}
          disabled={busy}
          label="Скриншоты или PDF перевода"
        />

        <div className={styles.gap} />

        <Field label="Комментарий">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={ui.input}
            maxLength={500}
            placeholder="Например, оплата по счёту №12"
            autoComplete="off"
            disabled={busy}
          />
        </Field>

        <p className={`${ui.hint} ${styles.note}`}>
          Для денег, которые пришли напрямую, мимо заявки на пополнение. Сумма ляжет на баланс сразу
          и целиком — комиссия не берётся. Операция «начисление администратором» с номером транзакции
          и файлами видна в истории кошелька и во{' '}
          <Link to="/app/finance/operations" className={ui.linkAccent}>
            всех операциях
          </Link>
          .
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
