'use client';
import { createContext, useContext } from 'react';
import type { Clinic, Update, Person } from '@/lib/doctor';
import type { Appointment } from '@/lib/admin';
import { Avatar, Badge } from '../ui';

export type View =
  | { type: 'patient' | 'consult' | 'details'; id: string }
  | { type: 'followUps' | 'account' | 'nav' | 'walk' };
export type Notice = { text: string; undo?: string[] };
type Desk = {
  data: Clinic;
  change: (update: Update) => Promise<void>;
  open: (view: View | null) => void;
  notify: (notice: Notice | null) => void;
};
export const DeskContext = createContext<Desk | null>(null);
export function useDesk() {
  const value = useContext(DeskContext);
  if (!value) throw Error('Doctor access required.');
  return value;
}
export function Face({ patient, large = false }: { patient: Person; large?: boolean }) {
  const n = patient.photo;
  if (n === undefined)
    return (
      <Avatar
        initials={patient.name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase()}
        size="lg"
      />
    );
  return (
    <span
      aria-hidden="true"
      className={
        'patient-face ' + (large ? 'size-16 ring-4 ring-white sm:size-20' : 'size-10 sm:size-12')
      }
      style={{ backgroundPosition: ((n % 4) * 100) / 3 + '% ' + Math.floor(n / 4) * 50 + '%' }}
    />
  );
}
export function StateBadge({ state }: { state: Appointment['state'] }) {
  if (state === 'Pending' || state === 'Failed')
    return <Badge status={state === 'Pending' ? 'pending' : 'failed'} />;
  if (state === 'Waiting' || state === 'In consultation')
    return (
      <span
        className={
          'rounded-full px-3 py-1 text-xs font-semibold ' +
          (state === 'Waiting' ? 'bg-primary-soft text-focus' : 'bg-ink text-white')
        }
      >
        {state}
      </span>
    );
  return (
    <Badge
      label={state}
      status={
        state === 'Completed' ? 'confirmed' : state === 'Cancelled' ? 'cancelled' : 'completed'
      }
    />
  );
}
