'use client';
import { useEffect, useRef, useId, type ReactNode } from 'react';
import { Button } from './ui';

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={id}
      className={
        'm-auto w-[calc(100%-2*var(--spacing)*4)] rounded-xl bg-white p-4 text-ink shadow-overlay backdrop:bg-ink/40 sm:p-6 ' +
        (wide ? 'max-w-flow' : 'max-w-form')
      }
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <Button variant="ghost" onClick={onClose} aria-label="Close dialog">
          Close
        </Button>
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}

export function Toast({
  message,
  kind = 'info',
  onDismiss,
}: {
  message: string;
  kind?: 'success' | 'warning' | 'error' | 'info';
  onDismiss: () => void;
}) {
  const styles = {
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    error: 'bg-error-soft text-error',
    info: 'bg-info-soft text-info',
  };
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-center justify-between gap-4 rounded-md p-4 text-sm shadow-card ${styles[kind]}`}
    >
      <span>{message}</span>
      <Button variant="ghost" onClick={onDismiss}>
        Dismiss
      </Button>
    </div>
  );
}
