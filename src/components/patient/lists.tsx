'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
  type Booking,
  type PackagePass,
  status,
  consumed,
  dayKey,
  displayDate,
  displayTime,
} from '@/lib/patient';
import { ActionLink, Badge, EmptyState } from '../ui';
import { Portrait, ServiceIcon } from './shared';
import { usePatient } from './context';

export function BookingRows({
  items,
  empty = 'No appointments yet',
}: {
  items: Booking[];
  empty?: string;
}) {
  const { doctor, offer } = usePatient();
  if (!items.length)
    return <EmptyState title={empty} detail="Your appointments will appear here." />;
  return (
    <ul>
      {items.map((b) => {
        const person = doctor(b.doctorId);
        return (
          <li key={b.id} className="border-b border-gray-100 last:border-0">
            <Link
              href={'/patient/bookings/' + b.id}
              className="group flex items-center gap-2 rounded-md py-4 hover:bg-gray-50 sm:gap-4"
            >
              <Portrait person={person} />
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                <div className="w-full sm:w-2/5">
                  <p className="font-semibold tracking-panel">{person.name}</p>
                  <p className="muted mt-1">
                    {offer(b.offerId).visits > 1 ? offer(b.offerId).name : person.specialty}
                  </p>
                </div>
                <div className="sm:w-1/4">
                  <p className="text-sm font-medium">{displayDate(b.date)}</p>
                  <p className="muted mt-1">{displayTime(b.time)}</p>
                </div>
                <Badge status={status(b)} />
              </div>
              <ChevronRight size={18} className="text-gray-500 group-hover:text-ink" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function PassRow({ pass, compact = false }: { pass: PackagePass; compact?: boolean }) {
  const { patient, offer } = usePatient();
  const item = offer(pass.offerId);
  const used = consumed(pass, patient),
    left = item.visits - used;
  const expired = pass.expires < dayKey();
  const content = (
    <div className="flex gap-3">
      <ServiceIcon offer={item} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h3 className="font-semibold tracking-panel">{item.name}</h3>
          <span className="text-xs font-medium text-gray-700">
            {expired ? 'Expired' : left + ' of ' + item.visits + ' left'}
          </span>
        </div>
        <div aria-hidden="true" className="my-3 flex gap-1">
          {Array.from({ length: item.visits }, (_, i) => (
            <span
              key={i}
              className={
                'h-2 flex-1 rounded-full ' + (i < left && !expired ? 'bg-primary' : 'bg-gray-100')
              }
            />
          ))}
        </div>
        <p className="text-xs text-gray-500">
          {expired ? 'Expired' : 'Valid until'} {displayDate(pass.expires)}
        </p>
      </div>
    </div>
  );
  if (compact)
    return (
      <Link href="/patient/packages" className="block rounded-md py-4 hover:bg-gray-50">
        {content}
      </Link>
    );
  return (
    <article className="panel space-y-5">
      {content}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-link" href={'/patient/services/' + item.id}>
          Package details
        </Link>
        {!expired && left > 0 ? (
          <ActionLink href={'/patient/book?credit=' + pass.id}>Book a visit</ActionLink>
        ) : (
          <ActionLink href={'/patient/book?offer=' + item.id}>Buy again</ActionLink>
        )}
      </div>
    </article>
  );
}
