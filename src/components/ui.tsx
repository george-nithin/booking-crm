import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import Link from 'next/link';
import type { Status } from '@/lib/types';

const variants = {
  primary: 'rounded-md bg-primary enabled:hover:bg-primary-hover text-ink',
  dark: 'rounded-full bg-ink text-white hover:bg-gray-700',
  light: 'rounded-full bg-white text-ink hover:bg-gray-100',
  secondary: 'rounded-full border border-gray-200 bg-white hover:bg-gray-100 text-ink',
  ghost: 'rounded-md hover:bg-gray-100 text-ink',
  danger: 'rounded-md bg-error-soft text-error hover:bg-gray-100',
};
type Variant = keyof typeof variants;
function actionStyle(variant: Variant, className: string) {
  return (
    'inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 text-center text-sm font-semibold transition-colors ' +
    variants[variant] +
    ' ' +
    className
  );
}
export function ActionLink({
  href,
  children,
  variant = 'dark',
  className = '',
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  return (
    <Link href={href} className={actionStyle(variant, className)}>
      {children}
    </Link>
  );
}
export function Button({
  children,
  variant = 'primary',
  loading = false,
  className = '',
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={actionStyle(variant, className)}
    >
      {loading && <span role="status">Working…</span>}
      {children}
    </button>
  );
}
export function SelectField({
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="block min-w-0 space-y-2 text-sm font-medium">
      <span className="block">{label}</span>
      <select className="field" {...props}>
        {children}
      </select>
    </label>
  );
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white p-6 shadow-card ${className}`}>{children}</section>
  );
}
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">{children}</p>
  );
}
export function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'size-8', md: 'size-10', lg: 'size-12' };
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-ink ${sizes[size]}`}
    >
      {initials}
    </span>
  );
}
export function Badge({ status, label }: { status: Status | 'failed'; label?: string }) {
  const styles = {
    confirmed: 'bg-success-soft text-success',
    completed: 'bg-info-soft text-info',
    pending: 'bg-warning-soft text-warning',
    cancelled: 'bg-error-soft text-error',
    failed: 'bg-error-soft text-error',
  };
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold capitalize ${styles[status]}`}
    >
      <span className="size-2 rounded-full bg-current" />
      {label || status}
    </span>
  );
}
export function TextField({
  label,
  error,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; id: string }) {
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        name={id}
        {...props}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field"
      />
      {error && (
        <p id={`${id}-error`} className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
export function Checkbox({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" {...props} className="size-5 accent-primary" />
      <span>{label}</span>
    </label>
  );
}
export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-lg bg-gray-50 p-6 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-sm text-gray-500">{detail}</p>
    </div>
  );
}
export function ListRow({
  name,
  detail,
  initials,
}: {
  name: string;
  detail: string;
  initials: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-gray-700/20 py-3 last:border-0">
      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
        <input aria-label={`Select ${name}`} type="checkbox" className="size-5 accent-ink" />
        <span>
          <span className="block text-sm font-semibold">{name}</span>
          <span className="block text-xs text-gray-700">{detail}</span>
        </span>
      </label>
      <Avatar initials={initials} />
    </div>
  );
}
