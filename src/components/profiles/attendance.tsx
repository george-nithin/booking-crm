'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, ChevronLeft, ChevronRight, PenLine } from 'lucide-react';
import type { Mark, Schedule, Block } from '@/lib/doctor';
import { dayKey, displayDate, offset } from '@/lib/patient';
import { leaveName } from '@/lib/services/attendance';
import { Modal } from '../feedback';
import { Button, TextField } from '../ui';
import { Message } from '../patient/shared';
import { useAction } from '../patient/context';

type Save = (mark: Mark) => Promise<void>;
const options = [
  ['present', 'Present'],
  ['full', 'Full day leave'],
  ['am', 'Morning leave'],
  ['pm', 'Afternoon leave'],
  ['clear', 'Clear mark'],
] as const;

export function LeaveChoices({
  value,
  select,
  attendance = false,
  future = false,
}: {
  value: Mark['status'];
  select: (s: Mark['status']) => void;
  attendance?: boolean;
  future?: boolean;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{attendance ? 'Attendance' : 'Duration'}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(
          ([id, label]) =>
            (attendance || !['clear', 'present'].includes(id)) && (
              <button
                key={id}
                type="button"
                className="choice"
                aria-pressed={value === id}
                disabled={future && id === 'present'}
                onClick={() => select(id)}
              >
                {id === 'full' && !attendance ? 'Full day' : label}
              </button>
            ),
        )}
      </div>
      <p className="muted mt-2">Morning ends at 1 PM. Afternoon starts at 1 PM.</p>
    </fieldset>
  );
}

export function attendanceDay(schedule: Schedule, date: string) {
  const block = schedule.blocks.find((b) => !b.time && b.from <= date && b.through >= date);
  const off = !schedule.days.includes(new Date(date + 'T12:00').getDay());
  const worked = schedule.present?.includes(date);
  const status = block ? (block.half ?? 'full') : worked ? 'present' : off ? 'off' : 'unmarked';
  const label = block
    ? block.half
      ? leaveName(block)
      : 'Full day leave'
    : worked
      ? 'Present'
      : off
        ? 'Weekly day off'
        : 'Unmarked';
  return { date, block, status, label, off };
}

export function MarkAttendance({
  initial,
  schedule,
  name,
  close,
  save,
}: {
  initial: string;
  schedule: Schedule;
  name: string;
  close: () => void;
  save: Save;
}) {
  const [date, set] = useState(initial);
  const current = attendanceDay(schedule, date);
  const [choice, select] = useState<Mark['status']>();
  const { busy, error, run, clearError } = useAction();
  const future = date > dayKey();
  const status =
    choice ?? (current.block ? (current.block.half ?? 'full') : future ? 'full' : 'present');
  const leave = !['present', 'clear'].includes(status);
  return (
    <Modal open title="Mark attendance" onClose={close}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const reason = String(new FormData(e.currentTarget).get('reason') ?? '').trim();
          void run(async () => {
            await save({ date, status, reason });
            close();
          });
        }}
      >
        <p className="font-medium">{name}</p>
        <TextField
          id="attendance-day"
          type="date"
          required
          label="Attendance date"
          value={date}
          min="1900-01-01"
          max="9999-12-31"
          onChange={(e) => {
            set(e.target.value);
            select(undefined);
            clearError();
          }}
        />
        {date && (
          <p className="muted">
            On file · {current.label}
            {current.block ? ' · ' + current.block.reason : ''}
          </p>
        )}
        <LeaveChoices
          value={status}
          select={(value) => {
            select(value);
            clearError();
          }}
          attendance
          future={future}
        />
        {leave && (
          <TextField
            key={date}
            id="reason"
            label="Reason"
            required
            pattern=".*\S.*"
            maxLength={100}
            defaultValue={current.block?.reason}
            placeholder="Annual leave"
          />
        )}
        {status === 'clear' && (
          <p className="muted">This removes attendance and leave for this date only.</p>
        )}
        <Message error={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="dark"
            loading={busy}
            disabled={status === 'clear' && !current.block && current.status !== 'present'}
          >
            Save attendance
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const legend = [
  ['present', 'Present'],
  ['full', 'Leave'],
  ['am', 'AM leave'],
  ['pm', 'PM leave'],
  ['off', 'Day off'],
  ['unmarked', 'Unmarked'],
];
function summary(b: Block | undefined) {
  return b?.reason ? ' · ' + b.reason : '';
}
export function Attendance({
  schedule,
  name,
  save,
}: {
  schedule: Schedule;
  name: string;
  save: Save;
}) {
  const today = dayKey();
  const [date, choose] = useState(today);
  const [hover, show] = useState('');
  const [edit, open] = useState(false);
  const year = Number(date.slice(0, 4));
  const start = year + '-01-01';
  const leading = (new Date(start + 'T12:00').getDay() + 6) % 7;
  const count = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
  const dates = useMemo(()=>Array.from({ length: count }, (_, i) =>{
    const day=attendanceDay(schedule,offset(i,start));
    return {...day,text:displayDate(day.date,true)+' · '+day.label+summary(day.block)};
  }),[schedule,count,start]);
  const weeks = Math.ceil((count + leading) / 7);
  const selected = dates.find((d) => d.date === (hover || date)) ?? attendanceDay(schedule, date);
  const grid = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const box = grid.current;
    if(!box)return;
    const observer = new ResizeObserver(()=>{
      if(button.current)box.scrollLeft=button.current.offsetLeft-box.clientWidth/2;
    });
    observer.observe(box);
    return ()=>observer.disconnect();
  }, [year]);
  let present = 0,
    leave = 0,
    planned = 0,
    half = 0;
  for (const d of dates) {
    if (d.block && !d.off) {
      const amount = d.block.half ? 0.5 : 1;
      if (d.date > today) planned += amount;
      else {
        leave += amount;
        present += 1 - amount;
        if (d.block.half) half++;
      }
    } else if (d.status === 'present') present++;
  }
  function changeYear(step: number) {
    show('');
    choose(year + step === Number(today.slice(0, 4)) ? today : year + step + '-01-01');
  }
  return (
    <section className="min-w-0 rounded-lg border border-gray-200 p-4" aria-label="Attendance">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarCheck size={18} className="text-focus" />
            Attendance
          </h3>
          <div className="flex items-center text-sm font-semibold">
            <button
              className="icon-btn"
              aria-label="Previous attendance year"
              disabled={year <= 1900}
              onClick={() => changeYear(-1)}
            >
              <ChevronLeft size={16} />
            </button>
            {year}
            <button
              className="icon-btn"
              aria-label="Next attendance year"
              disabled={year >= 9999}
              onClick={() => changeYear(1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <Button variant="dark" onClick={() => open(true)}>
          <PenLine size={16} />
          Mark attendance
        </Button>
      </div>
      <div className="mt-3 flex gap-2" onMouseLeave={() => show('')}>
        <div aria-hidden className="attendance-days">
          {days.map((d, i) => (
            <span key={d}>{i % 2 === 0 ? d : ''}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto" ref={grid}>
          <div
            className="attendance-map"
            style={{ gridTemplateColumns: 'repeat(' + weeks + ', minmax(0,1fr))' }}
            role="group"
            aria-label={
              'Attendance by day, ' +
              year +
              '. Arrow keys move by day and week. Enter edits a date.'
            }
          >
            {months.map((label, i) => {
              const index = dates.findIndex((d) =>
                d.date.endsWith('-' + String(i + 1).padStart(2, '0') + '-01'),
              );
              return (
                <span
                  className="text-xs font-medium text-gray-500"
                  aria-hidden
                  key={label}
                  style={{ gridColumn: Math.floor((leading + index) / 7) + 1, gridRow: 1 }}
                >
                  {label}
                </span>
              );
            })}
            {dates.map((d, i) => {
              return (
                <button
                  key={d.date}
                  ref={date === d.date ? button : null}
                  tabIndex={date === d.date ? 0 : -1}
                  aria-label={d.text}
                  aria-pressed={date === d.date}
                  className="attendance-cell"
                  data-day={d.date}
                  data-status={d.status}
                  style={{
                    gridColumn: Math.floor((leading + i) / 7) + 1,
                    gridRow: 2 + ((leading + i) % 7),
                  }}
                  onMouseEnter={() => show(d.date)}
                  onFocus={() => {
                    show('');
                    choose(d.date);
                  }}
                  onKeyDown={(e) => {
                    const change = (
                      {
                        ArrowLeft: -7,
                        ArrowRight: 7,
                        ArrowUp: -1,
                        ArrowDown: 1,
                        Home: -i,
                        End: count - i - 1,
                      } as Record<string, number>
                    )[e.key];
                    if (change === undefined) return;
                    e.preventDefault();
                    grid.current
                      ?.querySelector<HTMLButtonElement>(
                        '[data-day="' + dates[i + change]?.date + '"]',
                      )
                      ?.focus();
                  }}
                  onClick={() => {
                    show('');
                    choose(d.date);
                    open(true);
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
        {legend.map(([id, label]) => (
          <span className="flex items-center gap-1" key={id}>
            <span className="attendance-cell size-3" data-status={id} />
            {label}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm" aria-live="polite">
        {displayDate(selected.date, true)} · {selected.label}
        {summary(selected.block)}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 sm:grid-cols-4">
        {[
          [present, 'Days present'],
          [leave, 'Leave days'],
          [half, 'Half days'],
          [planned, 'Planned leave'],
        ].map(([n, label]) => (
          <div key={label}>
            <p className="text-lg font-semibold tabular-nums">{n}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>
      <p className="muted mt-3">
        Half days count as 0.5 present and 0.5 leave. Leave totals exclude weekly days off.
      </p>
      {edit && (
        <MarkAttendance
          initial={date}
          schedule={schedule}
          name={name}
          close={() => open(false)}
          save={async (mark) => {
            await save(mark);
            choose(mark.date);
          }}
        />
      )}
    </section>
  );
}
