import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Activity,
  HeartPulse,
  Flower2,
  Bone,
  CheckCircle2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { Doctor, Offer } from '@/lib/patient';
import { EmptyState } from '../ui';

export function Brand({ href = '/patient' }: { href?: string }) {
  return (
    <Link
      className="inline-flex min-h-11 items-center gap-2 text-2xl font-semibold tracking-title"
      href={href}
    >
      <span className="brand-mark size-9 bg-primary" aria-hidden="true" />
      Careline
    </Link>
  );
}
export function PageTitle({
  title,
  children,
  back,
}: {
  title: string;
  children?: ReactNode;
  back?: [string, string];
}) {
  return (
    <div className="mb-6 sm:mb-8">
      {back && (
        <Link className="inline-link mb-2" href={back[0]}>
          <ArrowLeft size={16} />
          {back[1]}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading">{title}</h1>
        {children}
      </div>
    </div>
  );
}
export function PanelTitle({
  title,
  to,
  label = 'View all',
}: {
  title: string;
  to?: string;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <h2 className="title">{title}</h2>
      {to && (
        <Link className="inline-link" href={to} aria-label={label + ' ' + title.toLowerCase()}>
          {label}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}
export function Portrait({
  person,
  large = false,
  className = 'size-12',
}: {
  person: Doctor;
  large?: boolean;
  className?: string;
}) {
  const colors = ['bg-primary-soft', 'bg-info-soft', 'bg-warning-soft', 'bg-gray-100'];
  if (person.photo < 0)
    return (
      <span
        aria-hidden="true"
        className={
          'shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold ' +
          (large
            ? 'absolute top-1/2 right-0 hidden size-40 -translate-y-1/2 text-3xl sm:flex'
            : 'inline-flex text-sm ' + className)
        }
      >
        {person.name
          .replace(/^Dr\.\s*/, '')
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join('')
          .toUpperCase()}
      </span>
    );
  const picture = (
    <span
      className="portrait"
      style={{
        backgroundPosition: (person.photo % 3) * 50 + '% ' + (person.photo > 2 ? 100 : 0) + '%',
      }}
    />
  );
  return (
    <span
      aria-hidden="true"
      className={large ? 'portrait-stage' : 'face ' + colors[person.photo % 4] + ' ' + className}
    >
      {picture}
    </span>
  );
}
export function ServiceIcon({ offer }: { offer: Offer }) {
  const [Icon, style] = (
    {
      primary: [Activity, 'bg-primary-soft text-focus'],
      heart: [HeartPulse, 'bg-error-soft text-error'],
      skin: [Flower2, 'bg-warning-soft text-warning'],
      bones: [Bone, 'bg-info-soft text-info'],
    } as const
  )[offer.specialty];
  return (
    <span className={'grid size-12 shrink-0 place-items-center rounded-lg ' + style}>
      <Icon size={24} />
    </span>
  );
}
export function Summary({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-5 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="muted">{k}</dt>
          <dd className="mt-1 font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Message({ error, success }: { error?: string; success?: string }) {
  if (error)
    return (
      <p role="alert" className="rounded-md bg-error-soft p-3 text-sm text-error">
        {error}
      </p>
    );
  if (success)
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-md bg-success-soft p-3 text-sm text-success"
      >
        <CheckCircle2 size={18} />
        {success}
      </p>
    );
  return null;
}
export function Missing() {
  return (
    <div className="panel">
      <EmptyState title="This item is unavailable" detail="It may belong to a different account." />
      <Link className="inline-link mt-4" href="/patient">
        Back to overview <ArrowRight size={16} />
      </Link>
    </div>
  );
}
