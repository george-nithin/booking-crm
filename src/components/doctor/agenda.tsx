'use client';
import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { dayKey, displayDate, displayTime } from '@/lib/patient';
import { states, sequence } from '@/lib/doctor';
import { useDesk } from './context';
import { VisitRow } from './visits';
import { Calendar } from '../scheduling';
import { PageTitle } from '../patient/shared';
import { ActionLink, Button, EmptyState, SelectField } from '../ui';

export function Agenda() {
  const { data } = useDesk();
  const [day, setDay] = useState(dayKey());
  const [filter, setFilter] = useState('');
  const visits = data.visits.filter((v) => !filter || v.state === filter);
  const items = visits.filter((v) => v.date === day).sort(sequence);
  const blocks = data.schedule.blocks.filter((b) => b.from <= day && b.through >= day);
  const [reset, setReset] = useState(0);
  return (
    <>
      <PageTitle title="Calendar">
        <ActionLink variant="secondary" href="/doctor/availability">
          <CalendarClock size={18} />
          Manage availability
        </ActionLink>
      </PageTitle>
      <div className="workbench">
        <section className="panel space-y-4 lg:col-start-2 lg:row-start-1">
          <Calendar
            key={reset}
            selected={day}
            onSelect={setDay}
            marked={[...visits.map((v) => v.date), ...data.schedule.blocks.map((b) => b.from)]}
          />
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
            <p className="muted">Dots mark visits and blocks.</p>
            <Button
              variant="secondary"
              onClick={() => {
                setDay(dayKey());
                setReset((c) => c + 1);
              }}
            >
              Today
            </Button>
          </div>
        </section>
        <section className="panel">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div aria-live="polite">
              <h2 className="title">{displayDate(day, true)}</h2>
              <p className="muted">
                {items.length} {items.length === 1 ? 'appointment' : 'appointments'}
              </p>
            </div>
            <SelectField label="Status" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All appointments</option>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </SelectField>
          </div>
          {blocks.map((b) => (
            <p key={b.id} className="mb-3 rounded-md bg-warning-soft p-3 text-sm text-warning">
              {b.time ? displayTime(b.time) + ' blocked' : 'On leave'} · {b.reason}
            </p>
          ))}
          {items.length ? (
            <div>
              {items.map((v) => (
                <VisitRow key={v.id} visit={v} />
              ))}
            </div>
          ) : (
            <EmptyState title="No matching visits" detail="Select another date or status." />
          )}
        </section>
      </div>
    </>
  );
}
