'use client';
import { useState } from 'react';
import { CalendarDays, CalendarOff, Clock3, History, Stethoscope } from 'lucide-react';
import { bookingGroups } from '@/lib/profiles';
import { scheduleFor, weekdays } from '@/lib/services/clinic-hours';
import type { Appointment } from '@/lib/admin';
import { dayKey, displayDate, displayTime, type Doctor } from '@/lib/patient';
import { BookingLine, Identity, Panel, Sections } from '../profiles/shared';
import { Portrait, Message } from '../patient/shared';
import { TimeOffForm } from '../doctor/availability';
import { Attendance } from '../profiles/attendance';
import { leaveName } from '@/lib/services/attendance';
import { Modal } from '../feedback';
import { Button } from '../ui';
import { Active, useAdmin, useSave } from './common';
import { AppointmentDialog, type Popup } from './appointment';

export function DoctorProfile({ doctor: d, close }: { doctor: Doctor; close: () => void }) {
  const { data, patient, send } = useAdmin();
  const [tab, select] = useState('Overview');
  const [popup, setPopup] = useState<Popup | null>(null);
  const [leave, setLeave] = useState('');
  const { save, busy, error } = useSave(() => setLeave(''));
  const schedule = scheduleFor(d, data.hours, data.doctorBlocks, data.schedules);
  const { total, visits, upcoming, cancelled } = bookingGroups(
    data.appointments.filter((a) => a.doctorId === d.id),
  );
  const blocks = [...schedule.blocks].sort((a, b) => a.from.localeCompare(b.from));
  const future = blocks.filter((b) => b.through >= dayKey());
  const previous = blocks.filter((b) => b.through < dayKey()).reverse();
  const selected = blocks.find((b) => b.id === leave);
  function visit(a: Appointment) {
    return (
      <BookingLine
        key={a.id}
        item={a}
        name={patient(a.patientId).name}
        open={() => setPopup({ type: 'edit', id: a.id })}
      />
    );
  }
  function dates(b: (typeof blocks)[number]) {
    return (
      displayDate(b.from) +
      (b.from === b.through ? '' : ' – ' + displayDate(b.through)) +
      (b.time ? ' · ' + displayTime(b.time) : '')
    );
  }
  function blockRow(b: (typeof blocks)[number]) {
    return (
      <div className="row flex-wrap justify-between" key={b.id}>
        <div>
          <p className="text-sm font-medium">
            {b.time ? 'Blocked slot' : leaveName(b)} · {b.reason}
          </p>
          <p className="muted mt-1">{dates(b)}</p>
        </div>
        {!b.time && b.through >= dayKey() && (
          <Button variant="ghost" onClick={() => setLeave(b.id)}>
            Remove
          </Button>
        )}
      </div>
    );
  }
  return (
    <Modal open wide title="Doctor profile" onClose={close}>
      <div className="space-y-4">
        <Identity
          image={<Portrait person={d} className="size-16 sm:size-20" />}
          name={d.name}
          detail={d.specialty + ' · ' + d.years + ' years of experience'}
          metrics={[
            ['Total bookings', total],
            ['Upcoming', upcoming.length],
            ['Completed', visits.length],
            ['Cancelled', cancelled.length],
          ]}
        >
          <Active inactive={d.inactive} />
        </Identity>
        <Sections
          active={tab}
          select={select}
          names={['Overview', 'Bookings', 'Leave & availability']}
        />
        {tab !== 'Bookings' && (
          <Attendance
            schedule={schedule}
            name={d.name}
            save={(mark) => send({ type: 'mark', doctorId: d.id, mark }, 'Attendance updated')}
          />
        )}
        {tab === 'Overview' ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Panel icon={Stethoscope} title="Professional details">
              <div className="space-y-2 text-sm">
                <p>{d.qualification}</p>
                <p className="muted">{d.languages.join(' · ')}</p>
                <p>{d.bio}</p>
              </div>
            </Panel>
            <Panel
              icon={CalendarDays}
              title="Next booking"
              action={
                <button className="inline-link" onClick={() => select('Bookings')}>
                  View all
                </button>
              }
            >
              {upcoming.length ? (
                visit(upcoming[0])
              ) : (
                <p className="muted">No upcoming bookings.</p>
              )}
            </Panel>
            <Panel icon={Clock3} title="Clinic schedule">
              <p className="text-sm">
                {weekdays.filter((_, i) => schedule.days.includes(i)).join(' · ')}
              </p>
              <p className="muted mt-2">{schedule.times.map(displayTime).join(' · ')}</p>
            </Panel>
            <Panel
              icon={CalendarOff}
              title="Leave & blocked slots"
              action={
                <button className="inline-link" onClick={() => select('Leave & availability')}>
                  View leave
                </button>
              }
            >
              {future.length ? (
                <div>
                  <p className="text-sm font-medium">{future[0].reason}</p>
                  <p className="muted">{dates(future[0])}</p>
                </div>
              ) : (
                <p className="muted">No upcoming leave or blocks.</p>
              )}
            </Panel>
          </div>
        ) : tab === 'Bookings' ? (
          <div className="space-y-4">
            <Panel title="Upcoming & in progress" icon={CalendarDays}>
              {upcoming.length ? (
                upcoming.map(visit)
              ) : (
                <p className="muted">No upcoming bookings.</p>
              )}
            </Panel>
            <Panel title="Completed visits" icon={History}>
              {visits.length ? visits.map(visit) : <p className="muted">No completed visits.</p>}
            </Panel>
            <Panel title="Cancelled bookings" icon={CalendarOff}>
              {cancelled.length ? (
                cancelled.map(visit)
              ) : (
                <p className="muted">No cancelled bookings.</p>
              )}
            </Panel>
          </div>
        ) : (
          <div className="space-y-4">
            <Panel
              title="Current and upcoming"
              icon={CalendarOff}
              action={
                <Button variant="secondary" onClick={() => setLeave('new')}>
                  Add leave
                </Button>
              }
            >
              <p className="muted">
                Weekly days off ·{' '}
                {weekdays.filter((_, i) => !schedule.days.includes(i)).join(', ') || 'None'}
              </p>
              {future.length ? (
                future.map(blockRow)
              ) : (
                <p className="muted mt-3">No upcoming leave or blocked slots.</p>
              )}
            </Panel>
            <Panel title="Past leave & blocks" icon={History}>
              {previous.length ? (
                previous.map(blockRow)
              ) : (
                <p className="muted">No past leave or blocked slots.</p>
              )}
            </Panel>
          </div>
        )}
      </div>
      {popup && <AppointmentDialog popup={popup} set={setPopup} />}
      {leave === 'new' && (
        <Modal open title={'Add leave · ' + d.name} onClose={() => setLeave('')}>
          <TimeOffForm
            leave
            save={async ({ from, through, reason, half }) => {
              await send(
                { type: 'leave', doctorId: d.id, from, through, reason, half },
                'Leave added',
              );
              setLeave('');
            }}
          />
        </Modal>
      )}
      {selected && (
        <Modal open title="Remove leave?" onClose={() => setLeave('')}>
          <div className="space-y-4">
            <p>
              {d.name} · {dates(selected)}
            </p>
            <Message error={error} />
            <Button
              variant="danger"
              loading={busy}
              onClick={() =>
                save({ type: 'removeLeave', doctorId: d.id, blockId: selected.id }, 'Leave removed')
              }
            >
              Confirm removal
            </Button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
