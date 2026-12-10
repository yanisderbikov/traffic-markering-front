import React from 'react';
import styles from './ManagerLink.module.css';

export const MANAGER_USERNAME = 'getoffermanager';
export const MANAGER_URL = `https://t.me/${MANAGER_USERNAME}`;

/** Ссылка на Telegram менеджера финансов, который проводит и подтверждает операции. */
export default function ManagerLink({ children = 'менеджеру финансов' }) {
  return (
    <a className={styles.link} href={MANAGER_URL} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
