'use client';
import { useState, type FormEvent } from 'react';
import { CalendarOff, Clock3 } from 'lucide-react';
import { dayKey, displayDate, displayTime } from '@/lib/patient';
import { slotTimes, weekdays, available } from '@/lib/services/clinic-hours';
import { Button, EmptyState, TextField, SelectField } from '../ui';
import { Modal } from '../feedback';
import { useAction } from '../patient/context';
import { Message, PageTitle } from '../patient/shared';
import { useDesk } from './context';
import type { Block, Mark } from '@/lib/doctor';
import { Attendance, LeaveChoices } from '../profiles/attendance';
import { leaveName } from '@/lib/services/attendance';

function Choices<T extends string | number>({
  title,
  options,
  selected,
  onChange,
  label,
}: {
  title: string;
  options: T[];
  selected: T[];
  onChange: (next: T[]) => void;
  label: (value: T) => string;
}) {
  return (
    <fieldset>
      <legend className="mb-3 font-medium">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            className="choice"
            aria-pressed={selected.includes(o)}
            onClick={() =>
              onChange(selected.includes(o) ? selected.filter((t) => t !== o) : [...selected, o])
            }
          >
            {label(o)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
function Hours() {
  const { data, change, notify } = useDesk();
  const [days, setDays] = useState(data.schedule.days);
  const [times, setTimes] = useState(data.schedule.times);
  const { run, busy, error } = useAction();
  return (
    <form
      className="panel space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await change({ type: 'hours', days, times });
          notify({ text: 'Weekly availability updated.' });
        });
      }}
    >
      <div>
        <h2 className="title">Weekly availability</h2>
        <p className="muted mt-2">
          Choose the days and start times patients can book. Times are local to this browser.
        </p>
      </div>
      <Choices
        title="Clinic days"
        options={weekdays.map((_, i) => i)}
        selected={days}
        onChange={setDays}
        label={(d) => weekdays[d]}
      />
      <Choices
        title="Appointment slots"
        options={slotTimes}
        selected={times}
        onChange={setTimes}
        label={displayTime}
      />
      <Message error={error} />
      <Button variant="dark" loading={busy}>
        Save availability
      </Button>
    </form>
  );
}

function BlockForm({ leave, close }: { leave: boolean; close: () => void }) {
  const { data, change, notify } = useDesk();
  return (
    <TimeOffForm
      leave={leave}
      optionsFor={(from) =>
        slotTimes.filter(
          (time) =>
            available(data.schedule, from, time) &&
            new Date(from + 'T' + time).getTime() > Date.now() &&
            !data.visits.some((v) => v.date === from && v.time === time && v.state !== 'Cancelled'),
        )
      }
      save={async (block) => {
        await change({ type: 'block', block });
        notify({ text: leave ? 'Leave added to the calendar.' : 'Time slot blocked.' });
        close();
      }}
    />
  );
}
export function TimeOffForm({
  leave,
  optionsFor,
  save,
}: {
  leave: boolean;
  optionsFor?: (date: string) => string[];
  save: (block: Omit<Block, 'id'>) => Promise<void>;
}) {
  const { busy, run, error } = useAction();
  const [from, setFrom] = useState(dayKey());
  const [duration, select] = useState<Mark['status']>('full');
  const options = optionsFor?.(from) ?? [];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void run(() =>
      save({
        half: leave && (duration === 'am' || duration === 'pm') ? duration : undefined,
        from,
        through: leave ? String(form.get('through')) : from,
        time: leave ? undefined : String(form.get('time')),
        reason: String(form.get('reason')).trim(),
      }),
    );
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      {leave && <LeaveChoices value={duration} select={select} />}
      <TextField
        id="from"
        type="date"
        required
        label={leave ? 'First day' : 'Date'}
        value={from}
        min={dayKey()}
        onChange={(e) => setFrom(e.target.value)}
      />
      {leave ? (
        <TextField
          key={from}
          id="through"
          type="date"
          label="Last day"
          min={from}
          defaultValue={from}
          required
        />
      ) : options.length ? (
        <SelectField key={from} label="Available time" name="time" required>
          {options.map((t) => (
            <option key={t} value={t}>
              {displayTime(t)}
            </option>
          ))}
        </SelectField>
      ) : (
        <p className="muted" role="status">
          No open slots. Choose another date.
        </p>
      )}
      <TextField
        id="reason"
        label="Reason"
        required
        maxLength={100}
        pattern=".*\S.*"
        placeholder={leave ? 'Annual leave' : 'Team meeting'}
      />
      <Message error={error} />
      <Button variant="dark" loading={busy} disabled={!leave && !options.length}>
        {leave ? 'Save leave' : 'Block slot'}
      </Button>
    </form>
  );
}
export function Availability() {
  const { data, change, notify } = useDesk();
  const [dialog, setDialog] = useState('');
  const { busy, run, error } = useAction();
  const blocks = [...data.schedule.blocks].sort((a, b) => a.from.localeCompare(b.from));
  return (
    <>
      <PageTitle title="Availability">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setDialog('Add leave')}>
            <CalendarOff size={16} />
            Add leave
          </Button>
          <Button variant="dark" onClick={() => setDialog('Block slot')}>
            <Clock3 size={16} />
            Block slot
          </Button>
        </div>
      </PageTitle>
      <div className="panel mb-5">
        <Attendance
          schedule={data.schedule}
          name={data.doctor.name}
          save={async (mark) => {
            await change({ type: 'mark', mark });
            notify({ text: 'Attendance updated.' });
          }}
        />
      </div>
      <div className="workbench">
        <Hours key={JSON.stringify([data.schedule.days, data.schedule.times])} />
        <section className="panel space-y-5">
          <h2 className="title">Leave & blocked slots</h2>
          <Message error={error} />
          {blocks.some((b) => b.through >= dayKey()) ? (
            <div>
              {blocks
                .filter((b) => b.through >= dayKey())
                .map((b) => (
                  <div key={b.id} className="row flex-wrap justify-between">
                    <div>
                      <p className="font-medium">{b.reason}</p>
                      <p className="muted">
                        {displayDate(b.from)}
                        {b.through !== b.from ? ' – ' + displayDate(b.through) : ''} ·{' '}
                        {b.time ? displayTime(b.time) : leaveName(b)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await change({ type: 'unblock', id: b.id });
                          notify({ text: 'Block removed.' });
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
            </div>
          ) : (
            <EmptyState
              title="No blocks"
              detail="Leave and blocked appointments will appear here."
            />
          )}
        </section>
      </div>
      <Modal open={!!dialog} title={dialog || 'Block time'} onClose={() => setDialog('')}>
        {dialog && <BlockForm leave={dialog === 'Add leave'} close={() => setDialog('')} />}
      </Modal>
    </>
  );
}
