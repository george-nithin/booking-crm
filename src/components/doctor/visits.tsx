'use client';
import { useState, useEffect, type FormEvent } from 'react';
import type { PatientChart } from '@/lib/profiles';
import { doctorService } from '@/lib/services/doctor-service';
import { PatientProfile } from '../profiles/patient';
import {
  ArrowUpRight,
  ArrowUpToLine,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock3,
  History,
  Stethoscope,
} from 'lucide-react';
import { type Person, type Update, type Visit, person, details, sequence } from '@/lib/doctor';
import { dayKey, displayDate, displayTime, offset } from '@/lib/patient';
import { Face, StateBadge, useDesk } from './context';
import { Message } from '../patient/shared';
import { useAction } from '../patient/context';
import { Button, Checkbox, TextField, SelectField, EmptyState } from '../ui';

function useSave() {
  const { change, open, notify } = useDesk();
  const action = useAction();
  function save(update: Update, success?: string) {
    void action.run(async () => {
      await change(update);
      if (success) {
        open(null);
        notify({ text: success });
      }
    });
  }
  return { ...action, save };
}
export function WalkIn() {
  const { data } = useDesk();
  const [id, setId] = useState('');
  const { busy, error, save } = useSave();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    save(
      {
        type: 'walk',
        patientId: id,
        name: String(form.get('name') || ''),
        reason: String(form.get('reason')),
      },
      'Walk-in added to the waiting list.',
    );
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      <p className="muted">Demo only. Use fictional patient details.</p>
      <SelectField label="Patient" value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">New patient</option>
        {data.people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.id}
          </option>
        ))}
      </SelectField>
      {!id && <TextField id="name" label="Full name" required maxLength={60} pattern=".*\S.*" />}
      <TextField id="reason" label="Reason for visit" maxLength={180} required pattern=".*\S.*" />
      <Message error={error} />
      <Button className="w-full" variant="dark" loading={busy}>
        Add to queue
      </Button>
    </form>
  );
}
function PatientIdentity({ p }: { p: Person }) {
  return (
    <div className="relative flex items-center gap-4">
      <Face patient={p} large />
      <div>
        <h3 className="text-2xl font-semibold tracking-title xl:text-3xl">{p.name}</h3>
        <p className="mt-1 text-sm text-gray-700">{details(p)}</p>
      </div>
    </div>
  );
}

export function VisitDetails({ id }: { id: string }) {
  const { data, open, notify, change } = useDesk();
  const { busy, error, run } = useAction();
  const v = data.visits.find((v) => v.id === id);
  if (!v) return <p>Visit unavailable.</p>;
  const p = person(data, v.patientId);
  const last = data.visits
    .filter((x) => x.patientId === p.id && x.state === 'Completed' && sequence(x, v) < 0)
    .sort(sequence)
    .pop();
  const active = data.visits.find((x) => x.state === 'In consultation');
  const first = data.order[0] === id;
  const top = v.state === 'Waiting' && first;
  const label = top
    ? 'Up next'
    : v.state === 'Waiting'
      ? 'In queue · ' + (data.order.indexOf(id) + 1)
      : v.state;
  const jump = () => open({ type: 'patient', id: p.id });
  function start() {
    void run(async () => {
      await change({ type: 'start', id });
      open({ type: 'consult', id });
    });
  }
  function front() {
    void run(async () => {
      await change({ type: 'order', order: [id, ...data.order.filter((i) => i !== id)] });
      open(null);
      notify({ text: p.name + ' moved to the front', undo: data.order });
    });
  }
  return (
    <section className="visit-focus space-y-5" aria-label="Selected visit">
      <svg
        aria-hidden="true"
        viewBox="0 0 240 180"
        className="pointer-events-none absolute top-0 right-0 -z-10 w-3/5 text-primary/50"
        fill="none"
        stroke="currentColor"
      >
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={i}
            d={
              'M' +
              (18 + i * 7) +
              ' -20 C ' +
              (105 + i * 5) +
              ' 18 ' +
              (53 + i * 7) +
              ' ' +
              (111 + i * 3) +
              ' 260 ' +
              (64 + i * 6)
            }
          />
        ))}
      </svg>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-3 pl-2 text-xs font-semibold tracking-eyebrow uppercase">
          <span className="size-2 rounded-full bg-focus ring-4 ring-primary/30" />
          {label}
        </h2>
        <button
          className="icon-btn bg-white/80 hover:bg-white"
          onClick={jump}
          aria-label={'Open record for ' + p.name}
        >
          <ArrowUpRight size={20} />
        </button>
      </div>
      <button className="block w-full rounded-lg px-2 text-left hover:underline" onClick={jump}>
        <PatientIdentity p={p} />
      </button>
      <div className="space-y-4 rounded-lg bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <Stethoscope size={18} className="text-focus" />
            {v.kind}
          </span>
          <span className="flex items-center gap-2 font-medium">
            <Clock3 size={16} />
            {v.date !== dayKey() && displayDate(v.date)} {displayTime(v.time)}
          </span>
        </div>
        <div>
          <p className="muted mb-1">Reason for visit</p>
          <p>{v.reason}</p>
        </div>
        <button
          onClick={jump}
          className="flex min-h-11 w-full flex-wrap items-center gap-2 border-t border-gray-100 pt-3 text-left text-sm hover:underline"
        >
          <History size={18} className="text-gray-500" />
          <span className="mr-auto font-medium">Patient history</span>
          <span className="text-gray-500">{last ? displayDate(last.date) : 'First visit'}</span>
          <ChevronRight size={16} />
        </button>
      </div>
      <Message error={error} />
      {v.state === 'Waiting' ? (
        first ? (
          <Button
            className="w-full"
            variant="dark"
            disabled={!!active}
            loading={busy}
            onClick={start}
          >
            <Stethoscope size={18} />
            {active ? 'Consultation in progress' : 'Start consultation'}
          </Button>
        ) : (
          <Button variant="dark" className="w-full" loading={busy} onClick={front}>
            <ArrowUpToLine size={18} />
            Move to front
          </Button>
        )
      ) : v.state === 'Scheduled' && v.date === dayKey() ? (
        <Button
          variant="dark"
          className="w-full"
          loading={busy}
          onClick={() =>
            void run(async () => {
              await change({ type: 'arrive', id });
              open(null);
              notify({ text: p.name + ' added to the queue' });
            })
          }
        >
          Check in patient
        </Button>
      ) : v.state === 'In consultation' || v.state === 'Completed' ? (
        <Button className="w-full" variant="dark" onClick={() => open({ type: 'consult', id })}>
          {v.state === 'Completed' ? 'Consultation notes' : 'Resume consultation'}
        </Button>
      ) : (
        <Button variant="dark" className="w-full" onClick={jump}>
          View patient record
        </Button>
      )}
    </section>
  );
}

export function Consultation({ id }: { id: string }) {
  const { data, open } = useDesk();
  const { busy, error, save } = useSave();
  const v = data.visits.find((v) => v.id === id);
  const [note, setNote] = useState(v?.note || '');
  if (!v) return <p>Visit unavailable.</p>;
  const active = v.state === 'In consultation';
  const p = person(data, v.patientId);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const finish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'finish';
    save(
      { type: 'note', id, note, finish },
      finish ? 'Visit completed.' : 'Consultation notes saved.',
    );
  }
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-lg bg-primary-soft p-5">
        <PatientIdentity p={p} />
        <p className="text-sm">
          {displayDate(v.date)} · {v.kind} · {v.reason}
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-2 text-sm font-medium">
          Consultation notes
          <textarea
            className="field mt-2 min-h-28 py-3"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={4000}
            required
            placeholder="Add a fictional visit summary…"
          />
        </label>
        <Message error={error} />
        <div className="flex flex-wrap gap-3">
          {active && (
            <Button type="submit" value="finish" variant="dark" loading={busy}>
              Finish visit
            </Button>
          )}
          <Button type="submit" variant={active ? 'secondary' : 'dark'} disabled={busy}>
            Save notes
          </Button>
          {active && v.date === dayKey() && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy || note !== (v.note || '')}
              onClick={() =>
                save({ type: 'return', id }, 'Patient returned to the front of the queue.')
              }
            >
              Return to queue
            </Button>
          )}
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <button
          className="inline-link disabled:no-underline"
          disabled={note !== (v.note || '')}
          onClick={() => open({ type: 'patient', id: p.id })}
        >
          History, cases & follow-ups <ArrowUpRight size={16} />
        </button>
        {note !== (v.note || '') && <p className="muted">Save notes before leaving this visit.</p>}
      </div>
    </div>
  );
}
export function VisitRow({ visit: v }: { visit: Visit }) {
  const { data, open } = useDesk();
  const p = person(data, v.patientId);
  return (
    <button
      className="row w-full text-left hover:bg-gray-50"
      onClick={() => open({ type: 'details', id: v.id })}
    >
      <Face patient={p} />
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
        <span>
          <span className="block font-semibold">{p.name}</span>
          <span className="muted">
            {displayTime(v.time)} · {v.kind}
          </span>
        </span>
        <StateBadge state={v.state} />
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
export function FollowUps({ patientId }: { patientId?: string }) {
  const { data, open } = useDesk();
  const { save, error, busy } = useSave();
  const tasks = data.followUps
    .filter((f) => !patientId || f.patientId === patientId)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
  return (
    <div>
      <Message error={error} />
      {!tasks.length && (
        <EmptyState title="No follow-ups" detail="Set a reminder in the patient record." />
      )}
      {tasks.map((f) => (
        <div className="row flex-wrap justify-between" key={f.id}>
          <Checkbox
            label={f.task}
            checked={f.done}
            disabled={busy}
            onChange={() => save({ type: 'toggleFollow', id: f.id })}
          />
          <div>
            <p className="muted">
              {f.done
                ? 'Done'
                : f.date < dayKey()
                  ? 'Overdue · ' + displayDate(f.date)
                  : displayDate(f.date)}
            </p>
            {!patientId && (
              <button
                className="inline-link"
                onClick={() => open({ type: 'patient', id: f.patientId })}
              >
                {person(data, f.patientId).name}
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function RecordView({ id }: { id: string }) {
  const { data, open, change, notify } = useDesk();
  const [chart, setChart] = useState<PatientChart>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    doctorService
      .patient(id)
      .then((next) => {
        if (live) {
          setChart(next);
          setFailed(false);
        }
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [data, id, attempt]);
  if (failed || !data.people.some((p) => p.id === id))
    return (
      <div className="space-y-3">
        <p role="alert">Patient record unavailable.</p>
        <Button onClick={() => retry(attempt + 1)}>Retry</Button>
      </div>
    );
  if (chart?.patient.id !== id) return <p role="status">Opening patient record…</p>;
  return (
    <PatientProfile
      chart={chart}
      transfer={
        chart.patient.ownerId === data.doctor.id
          ? async (handoff) => {
              await change({ type: 'transfer', handoff });
              open(null);
              notify({
                text: chart.patient.name + ' transferred to ' + chart.doctors[handoff.to] + '.',
              });
            }
          : undefined
      }
      action={(a) => {
        const visit = data.visits.find((v) => v.id === a.id);
        if (!visit) return;
        return () =>
          open({
            type:
              visit.state === 'Completed' || visit.state === 'In consultation'
                ? 'consult'
                : 'details',
            id: visit.id,
          });
      }}
      care={{
        change,
        reason: (visitId) => data.visits.find((v) => v.id === visitId)?.reason,
        reports: doctorService.reports,
        section: chart.patient.ownerId===data.doctor.id ? (tab) => <CareTasks key={tab} tab={tab} id={id} /> : undefined,
      }}
    />
  );
}
function CareTasks({ id, tab }: { id: string; tab: 'Cases' | 'Follow-ups' }) {
  const { data, change } = useDesk();
  const { run, busy, error } = useAction();
  const files = data.files.filter((f) => f.patientId === id);
  const follow = tab === 'Follow-ups';
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const input = new FormData(form);
    const text = String(input.get('text'));
    void run(async () => {
      await change(
        follow
          ? { type: 'follow', patientId: id, task: text, date: String(input.get('date')) }
          : { type: 'case', patientId: id, title: text },
      );
      form.reset();
    });
  }
  return (
    <div className="space-y-4">
      <form key={tab} onSubmit={add} className="grid items-end gap-3 sm:grid-cols-2">
        <TextField
          id="text"
          label={follow ? 'Follow-up task' : 'Case title'}
          required
          pattern=".*\S.*"
          maxLength={140}
        />
        {follow && (
          <TextField
            type="date"
            id="date"
            label="Due date"
            defaultValue={offset(7)}
            min={dayKey()}
            required
          />
        )}
        <Button variant="dark" loading={busy}>
          {follow ? <CalendarDays size={16} /> : <ClipboardList size={16} />}
          {follow ? 'Add follow-up' : 'Open case'}
        </Button>
      </form>
      <Message error={error} />
      {follow ? (
        <FollowUps patientId={id} />
      ) : files.length ? (
        <div>
          {files.map((file) => (
            <div key={file.id} className="row flex-wrap justify-between">
              <div>
                <p className="font-semibold">{file.title}</p>
                <p className="muted">
                  {file.closed ? 'Closed' : 'Open'} · {displayDate(file.date)}
                </p>
              </div>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => void run(() => change({ type: 'toggleCase', id: file.id }))}
              >
                {file.closed ? 'Reopen' : 'Close case'}
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No cases yet" detail="Open a case to track ongoing care." />
      )}
    </div>
  );
}
