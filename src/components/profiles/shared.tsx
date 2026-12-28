'use client';
import { type ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { Appointment } from '@/lib/admin';
import { displayDate, displayTime } from '@/lib/patient';
import { StateBadge } from '../doctor/context';

export function Identity({
  image,
  name,
  detail,
  children,
  metrics,
}: {
  image: ReactNode;
  name: string;
  detail: string;
  children?: ReactNode;
  metrics: [string, number][];
}) {
  return (
    <div className="feature gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1">
          {image}
          <div className="min-w-0">
            <h3 className="text-2xl font-semibold tracking-title">{name}</h3>
            <p className="mt-1 text-sm text-gray-700">{detail}</p>
          </div>
        </div>
        {children}
      </div>
      <dl
        className={
          'grid gap-3 rounded-lg bg-white/80 p-4 ' +
          (metrics.length > 2 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2')
        }
      >
        {metrics.map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <dt className="flex-1 text-xs font-medium text-gray-700">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold leading-none tracking-title tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Sections({
  names,
  active,
  select,
}: {
  names: string[];
  active: string;
  select: (tab: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-5 border-b border-gray-100">
      {names.map((name) => (
        <button
          key={name}
          className="desk-tab"
          aria-pressed={active === name}
          onClick={() => select(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function Panel({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border border-gray-200 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="text-focus" size={18} />
          {title}
        </h4>
        {action}
      </div>
      {children}
    </section>
  );
}

export function BookingLine({
  item,
  name,
  note,
  open,
}: {
  item: Appointment;
  name: string;
  note?: string;
  open?: () => void;
}) {
  const content = (
    <>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">{item.kind}</span>
          <StateBadge state={item.state} />
        </span>
        <span className="block text-sm">
          {displayDate(item.date, true)} · {displayTime(item.time)}
        </span>
        <span className="muted block">{name}</span>
        {note && <span className="block whitespace-pre-wrap pt-2 text-sm">{note}</span>}
      </span>
    </>
  );
  return open ? (
    <button className="row w-full text-left hover:bg-gray-50" onClick={open}>
      {content}
      <ChevronRight size={16} />
    </button>
  ) : (
    <div className="row">{content}</div>
  );
}
