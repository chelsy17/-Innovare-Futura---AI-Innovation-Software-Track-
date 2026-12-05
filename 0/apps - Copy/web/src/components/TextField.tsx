import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import styles from './TextField.module.css';

interface Shared { label: string; help?: string; error?: string; maxLength?: number; currentLength?: number; }

export function TextField({ label, help, error, maxLength, currentLength, id, className = '', ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & Shared & { id?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={styles.wrap}>
      <div className={styles.top}>
        <label htmlFor={fieldId} className="caps">{label}</label>
        {maxLength !== undefined && currentLength !== undefined && (
          <span className={`mono ${styles.counter}`}>{currentLength}/{maxLength}</span>
        )}
      </div>
      <input id={fieldId} maxLength={maxLength} className={`${styles.input} ${error ? styles.errInput : ''} ${className}`} {...rest} />
      {error ? <p className={styles.error} role="alert">{error}</p> : help ? <p className={styles.help}>{help}</p> : null}
    </div>
  );
}

export function TextArea({ label, help, error, maxLength, currentLength, id, className = '', ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & Shared & { id?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={styles.wrap}>
      <div className={styles.top}>
        <label htmlFor={fieldId} className="caps">{label}</label>
        {maxLength !== undefined && currentLength !== undefined && (
          <span className={`mono ${styles.counter}`}>{currentLength}/{maxLength}</span>
        )}
      </div>
      <textarea id={fieldId} maxLength={maxLength} className={`${styles.input} ${styles.area} ${error ? styles.errInput : ''} ${className}`} {...rest} />
      {error ? <p className={styles.error} role="alert">{error}</p> : help ? <p className={styles.help}>{help}</p> : null}
    </div>
  );
}
