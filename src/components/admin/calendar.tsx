'use client';
import { useState, useEffect, Fragment, type CSSProperties } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Plus,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { dayKey, offset, displayTime, displayDate, money } from '@/lib/patient';
import { canMove, collision, sameSlot, type Target, type Appointment } from '@/lib/admin';
import { Button } from '../ui';
import { slotTimes, includesSlot, scheduleFor } from '@/lib/services/clinic-hours';
import { MarkAttendance, attendanceDay } from '../profiles/attendance';
import { leaveName } from '@/lib/services/attendance';
import { Portrait } from '../patient/shared';
import { useAdmin } from './common';
import { AppointmentDialog, Grip, moveText, moveTo, reverse, type Popup } from './appointment';

const modes = ['Day', 'Week', 'Month'] as const;
type Mode = (typeof modes)[number];
type CellTarget = { date: string; time?: string; doctorId?: string };
const colors = [
  'border-focus bg-primary-soft',
  'border-info bg-info-soft',
  'border-warning bg-warning-soft',
  'border-success bg-success-soft',
  'border-gray-500 bg-gray-100',
];
const localDate = (date: string) => new Date(date + 'T12:00');
const dayLabel = (s: string) => localDate(s).toLocaleDateString('en-GB', { weekday: 'short' });
const hour = (s: string) => displayTime(s).replace(':00', '');
function Metrics() {
  const { data, can } = useAdmin();
  const visits = data.appointments.filter((a) => a.state !== 'Failed');
  const revenue = data.payments.reduce(
    (value, p) => value + (p.payment === 'paid' ? p.amount : 0),
    0,
  );
  const cancelled = visits.filter((a) => a.state === 'Cancelled');
  const tiles = [
    {
      title: 'Appointments',
      value: visits.length - cancelled.length,
      icon: CalendarCheck,
      url: 'calendar',
    },
    {
      title: 'Patients',
      value: data.patients.length,
      icon: Users,
      url: can('people') ? 'patients' : '',
    },
    {
      title: 'Doctors',
      value: data.catalog.doctors.filter((d) => !d.inactive).length,
      icon: Stethoscope,
      url: can('catalog') ? 'doctors' : '',
    },
    ...(can('billing')
      ? [{ title: 'Revenue', value: money(revenue), icon: IndianRupee, url: 'payments' }]
      : []),
    {
      title: 'Cancellations',
      value: cancelled.length,
      icon: CalendarX,
      url: 'calendar?status=Cancelled',
    },
  ];
  return (
    <section
      aria-label="Clinic totals"
      className={
        'mb-6 grid grid-cols-2 gap-3 sm:gap-4 ' +
        (tiles.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')
      }
    >
      {tiles.map(({ title, value, icon: Icon, url }, index) => {
        const content = (
          <>
            {!index && (
              <svg
                className="absolute right-0 bottom-0 -z-10 w-3/5 text-primary/50"
                viewBox="0 0 150 96"
                aria-hidden="true"
                stroke="currentColor"
                fill="none"
              >
                {Array.from({ length: 15 }, (_, i) => (
                  <path
                    key={i}
                    d={
                      'M' +
                      (6 + i * 6) +
                      ' 104 C99 ' +
                      (75 - i * 4) +
                      ' 67 ' +
                      (33 + i * 4) +
                      ' 160 ' +
                      (4 + i * 4)
                    }
                  />
                ))}
              </svg>
            )}
            <span
              className={
                'flex items-center justify-between gap-1 text-sm font-medium ' +
                (index ? 'text-gray-500' : 'text-gray-700')
              }
            >
              {title}
              <Icon size={18} className={index ? 'hidden sm:block' : ''} />
            </span>
            <span className="text-2xl font-semibold tracking-title tabular-nums sm:text-3xl">
              {value}
            </span>
          </>
        );
        const classes =
          'metric ' + (index === 0 && tiles.length === 5 ? 'col-span-2 lg:col-span-1' : '');
        return url ? (
          <Link className={classes + ' hover:border-primary'} key={title} href={'/admin/' + url}>
            {content}
          </Link>
        ) : (
          <div key={title} className={classes}>
            {content}
          </div>
        );
      })}
    </section>
  );
}
function CardContent({ item, drag }: { item: Appointment; drag: boolean }) {
  const { patient, doctor } = useAdmin();
  const p = patient(item.patientId);
  return (
    <>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block truncate font-semibold">{p.name}</span>
        <span className="block truncate text-gray-700">
          {displayTime(item.time)} · {doctor(item.doctorId).name.split(' ').at(-1)}
        </span>
        {['Pending', 'Cancelled', 'In consultation'].includes(item.state) && (
          <span className="block font-medium">{item.state}</span>
        )}
      </span>
      {drag && <Grip />}
    </>
  );
}
function tileStyle(item: Appointment) {
  const i = ['rao', 'iyer', 'kapoor', 'shah', 'menon', 'nair'].indexOf(item.doctorId);
  return (
    'event-tile ' +
    (item.state === 'Cancelled'
      ? 'bg-error-soft border-error'
      : item.state === 'Completed'
        ? colors[4]
        : colors[Math.max(0, i) % 4])
  );
}
function Tile({ item, select }: { item: Appointment; select: () => void }) {
  const { can, patient, doctor } = useAdmin();
  const drag = can('schedule') && canMove(item);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
    disabled: !drag,
  });
  const name = patient(item.patientId).name;
  return (
    <button
      ref={setNodeRef}
      {...(drag ? attributes : {})}
      {...listeners}
      title={name + ' · ' + item.kind + ' · ' + item.state}
      onClick={select}
      data-drag={drag}
      className={tileStyle(item) + (isDragging ? ' opacity-50' : '')}
    >
      <CardContent item={item} drag={drag} />
      <span className="sr-only">
        {displayDate(item.date)} · {doctor(item.doctorId).name} · {item.state}
      </span>
    </button>
  );
}
function destination(a: Appointment, target: CellTarget): Target {
  return {
    date: target.date,
    time: target.time ?? a.time,
    doctorId: target.doctorId ?? a.doctorId,
  };
}
function Cell({
  target,
  items,
  active,
  open,
  month,
}: {
  target: CellTarget;
  items: Appointment[];
  active?: Appointment;
  open: (p: Popup) => void;
  month?: string;
}) {
  const { data, can, doctor } = useAdmin();
  const id = [target.date, target.time, target.doctorId].join('/');
  const { setNodeRef, isOver } = useDroppable({ id, data: target });
  const label =
    displayDate(target.date) +
    (target.time ? ' ' + displayTime(target.time) : '') +
    (target.doctorId ? ' ' + doctor(target.doctorId).name : '');
  const first = items.find(canMove) ?? items[0];
  const [expanded, expand] = useState(false);
  const invalid = isOver && active && collision(data, active, destination(active, target));
  const leave =
    target.doctorId &&
    target.time &&
    scheduleFor(doctor(target.doctorId), data.hours, data.doctorBlocks, data.schedules).blocks.find(
      (b) => !b.time && includesSlot(b, target.date, target.time!),
    );
  const closed =
    target.date < dayKey() ||
    target.date > offset(90) ||
    (target.time && Date.parse(target.date + 'T' + target.time) <= Date.now());
  const muted = month && month !== target.date.slice(0, 7);
  return (
    <div
      className={'planner-cell group ' + (muted ? 'bg-gray-50 ' : '') + (month ? 'min-h-28 ' : '')}
      data-slot={id}
      ref={setNodeRef}
      data-over={isOver ? (invalid ? 'blocked' : 'allowed') : undefined}
    >
      {month && (
        <span
          className={
            'inline-flex size-7 items-center justify-center rounded-full text-xs font-medium ' +
            (target.date === dayKey() ? 'bg-ink text-white' : muted ? 'text-gray-500' : '')
          }
        >
          {Number(target.date.slice(-2))}
        </span>
      )}
      {first ? (
        <>
          <Tile item={first} select={() => open({ type: 'edit', id: first.id })} />
          {expanded &&
            items
              .filter((a) => a.id !== first.id)
              .map((a) => (
                <Tile key={a.id} item={a} select={() => open({ type: 'edit', id: a.id })} />
              ))}
          {items.length > 1 && (
            <button
              className="inline-link justify-center"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              {expanded ? 'Show less' : '+' + (items.length - 1) + ' more'}
              <span className="sr-only"> on {label}</span>
            </button>
          )}
        </>
      ) : leave ? (
        <span className="grid flex-1 place-items-center rounded-md bg-warning-soft text-xs font-medium text-warning">
          {leaveName(leave)}
        </span>
      ) : (
        can('schedule') &&
        !closed && (
          <button
            className="grid min-h-11 w-full flex-1 place-items-center rounded-md text-gray-500 hover:bg-gray-50"
            aria-label={'Book ' + label}
            onClick={() => open({ type: 'create', slot: target })}
          >
            <Plus
              size={18}
              className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            />
          </button>
        )
      )}
    </div>
  );
}
function monthDate(date: string, delta: number) {
  const d = localDate(date);
  d.setDate(1);
  d.setMonth(d.getMonth() + delta);
  return dayKey(d);
}
export function Planner({
  overview = false,
  initialStatus = '',
}: {
  overview?: boolean;
  initialStatus?: string;
}) {
  const { data, patient, can, notify, send } = useAdmin();
  const [view, setView] = useState<Mode>('Week');
  const [day, setDay] = useState(dayKey());
  const [mark, choose] = useState('');
  const marking = data.catalog.doctors.find((d) => d.id === mark);
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [drag, setDrag] = useState('');
  useEffect(() => {
    if (window.matchMedia('(max-width: 639px)').matches) setView('Day');
  }, []);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );
  const docs = data.catalog.doctors.filter(
    (d) =>
      (!d.inactive || data.appointments.some((a) => a.doctorId === d.id)) &&
      (!filter || d.id === filter),
  );
  const all = data.appointments.filter(
    (a) =>
      a.state !== 'Failed' &&
      (!filter || filter === a.doctorId) &&
      (status ? a.state === status : a.state !== 'Cancelled'),
  );
  const active = data.appointments.find((a) => a.id === drag);
  const month = view === 'Month';
  const single = view === 'Day';
  const firstDate = month ? monthDate(day, 0) : day;
  const start = month ? offset(-localDate(firstDate).getDay(), firstDate) : day;
  const days = Array.from({ length: month ? 42 : 7 }, (_, i) => offset(i, start));
  const columns = single ? docs.length : 7;
  function step(direction: number) {
    setDay(month ? monthDate(day, direction) : offset(direction * (single ? 1 : 7), day));
  }
  const label = month
    ? localDate(day).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : single
      ? displayDate(day, true)
      : displayDate(day).slice(0, -5) + ' – ' + displayDate(days[6]);
  async function drop({ active, over }: DragEndEvent) {
    setDrag('');
    if (!over?.data.current) return;
    const a = data.appointments.find((v) => v.id === active.id);
    if (!a) return;
    const to = destination(a, over.data.current as CellTarget);
    if (sameSlot(a, to)) return;
    const cmd = moveTo(a, to);
    try {
      await send(cmd, moveText(patient(a.patientId).name, to), reverse(cmd));
    } catch (e) {
      notify({ text: (e as Error).message, error: true });
    }
  }
  const appointmentButton = can('schedule') && (
    <Button
      variant="dark"
      onClick={() =>
        setPopup({
          type: 'create',
          slot: { date: day < dayKey() ? dayKey() : day, doctorId: filter },
        })
      }
    >
      <Plus size={18} />
      New appointment
    </Button>
  );
  const hours = slotTimes.filter((t) =>
    docs.some((d) =>
      scheduleFor(d, data.hours, data.doctorBlocks, data.schedules).times.includes(t),
    ),
  );
  const occupied = all
    .filter((a) => (single ? a.date === day : days.includes(a.date)))
    .map((a) => a.time.slice(0, 2) + ':00');
  const times = [...new Set([...hours, ...occupied])].sort();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading">{overview ? 'Clinic overview' : 'Booking calendar'}</h1>
        {appointmentButton}
      </div>
      {overview && <Metrics />}
      <section className="rounded-xl border border-gray-100 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="title mr-2" aria-live="polite">
              {label}
            </h2>
            <div className="flex items-center gap-1">
              <button
                className="icon-btn"
                aria-label={'Previous ' + view.toLowerCase()}
                onClick={() => step(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="icon-btn"
                aria-label={'Next ' + view.toLowerCase()}
                onClick={() => step(1)}
              >
                <ChevronRight size={18} />
              </button>
              <Button variant="secondary" className="px-4" onClick={() => setDay(dayKey())}>
                Today
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="admin-select"
              aria-label="Filter doctor"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All doctors</option>
              {data.catalog.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {(!overview || status) && (
              <select
                className="admin-select"
                aria-label="Filter status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All active</option>
                {[
                  'Scheduled',
                  'Pending',
                  'Waiting',
                  'In consultation',
                  'Completed',
                  'Cancelled',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            <div className="segmented">
              {modes.map((v) => (
                <button aria-pressed={view === v} onClick={() => setView(v)} key={v}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DndContext
          sensors={sensors}
          autoScroll={{ threshold: { x: 0.05, y: 0.05 }, acceleration: 6 }}
          onDragStart={(e) => setDrag(String(e.active.id))}
          onDragCancel={() => setDrag('')}
          collisionDetection={pointerWithin}
          onDragEnd={drop}
          accessibility={{
            screenReaderInstructions: {
              draggable: 'Open the appointment with Enter or Space to edit its date and time.',
            },
          }}
        >
          <div
            className="planner"
            data-view={view}
            role="region"
            tabIndex={0}
            aria-label={view + ' calendar'}
            style={{ '--columns': columns } as CSSProperties}
          >
            {!month && (
              <div className="planner-time">
                <CalendarCheck size={16} />
              </div>
            )}
            {single
              ? docs.map((d) =>
                  can('catalog') ? (
                    <button
                      key={d.id}
                      className="planner-head hover:bg-gray-50"
                      onClick={() => choose(d.id)}
                      aria-label={'Mark attendance for ' + d.name + ' on ' + displayDate(day)}
                    >
                      <Portrait person={d} className="size-8" />
                      <span className="text-left">
                        {d.name}
                        <span className="block text-xs text-focus">
                          {
                            attendanceDay(
                              scheduleFor(d, data.hours, data.doctorBlocks, data.schedules),
                              day,
                            ).label
                          }{' '}
                          · Mark
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div key={d.id} className="planner-head">
                      <Portrait person={d} className="size-8" />
                      {d.name}
                    </div>
                  ),
                )
              : days.slice(0, 7).map((d) => (
                  <button
                    key={d}
                    className="planner-head hover:bg-gray-50"
                    disabled={month}
                    onClick={() => {
                      setDay(d);
                      setView('Day');
                    }}
                  >
                    {dayLabel(d)}
                    {!month && (
                      <span
                        className={
                          'grid size-8 place-items-center rounded-full ' +
                          (d === dayKey() ? 'bg-ink text-white' : '')
                        }
                      >
                        {Number(d.slice(-2))}
                      </span>
                    )}
                  </button>
                ))}
            {month
              ? days.map((d) => (
                  <Cell
                    key={d}
                    month={day.slice(0, 7)}
                    target={{ date: d }}
                    items={all.filter((a) => a.date === d)}
                    active={active}
                    open={setPopup}
                  />
                ))
              : times.map((time) => (
                  <Fragment key={time}>
                    <div className="planner-time">{hour(time)}</div>
                    {(single
                      ? docs.map((d) => ({ date: day, doctorId: d.id, time }))
                      : days.map((d) => ({ date: d, time, doctorId: filter || undefined }))
                    ).map((target) => (
                      <Cell
                        key={target.date + (target.doctorId ?? '')}
                        target={target}
                        items={all.filter(
                          (a) =>
                            a.date === target.date &&
                            a.time.slice(0, 2) === time.slice(0, 2) &&
                            (!single || a.doctorId === target.doctorId),
                        )}
                        active={active}
                        open={setPopup}
                      />
                    ))}
                  </Fragment>
                ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {active && (
              <div className={tileStyle(active) + ' h-full shadow-overlay'}>
                <CardContent item={active} drag />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </section>
      {can('schedule') && (
        <p className="muted mt-4 flex items-center gap-2">
          <Grip />
          Drag a future appointment to reschedule. On touchscreens, press and hold. Select a visit
          for details.
        </p>
      )}
      {popup && <AppointmentDialog popup={popup} set={setPopup} />}
      {marking && (
        <MarkAttendance
          name={marking.name}
          initial={day}
          schedule={scheduleFor(marking, data.hours, data.doctorBlocks, data.schedules)}
          close={() => choose('')}
          save={(value) =>
            send({ type: 'mark', doctorId: marking.id, mark: value }, 'Attendance updated')
          }
        />
      )}
    </>
  );
}
