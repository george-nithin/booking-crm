'use client';
import { useState, type ReactNode } from 'react';
import {
  CalendarDays,
  ClipboardList,
  FileText,
  HeartPulse,
  History,
  Paperclip,
} from 'lucide-react';
import { type Appointment } from '@/lib/admin';
import type { Update } from '@/lib/doctor';
import { displayDate } from '@/lib/patient';
import { type PatientChart } from '@/lib/profiles';
import { Face } from '../doctor/context';
import { SavedReports } from '../admin/record-reports';
import { Message } from '../patient/shared';
import { useAction } from '../patient/context';
import { Badge, Button, EmptyState, TextField } from '../ui';
import { BookingLine, Identity, Panel, Sections } from './shared';
import { CareOwner, type TransferAction } from './transfer';

type Care = {
  change: (update: Update) => Promise<void>;
  reason: (id: string) => string | undefined;
  reports: (id: string) => Promise<File[]>;
  section?: (name: 'Cases' | 'Follow-ups') => ReactNode;
};

function Conditions({ chart, care }: { chart: PatientChart; care?: Care }) {
  const { busy, error, run } = useAction();
  const patientId = chart.patient.id;
  return (
    <div className="space-y-4">
      {care && (
        <form
          className="grid items-end gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const name = String(new FormData(form).get('condition') ?? '');
            void run(async () => {
              await care.change({ type: 'condition', name, patientId });
              form.reset();
            });
          }}
        >
          <TextField
            id="condition"
            required
            label="Medical condition"
            pattern=".*\S.*"
            maxLength={100}
          />
          <Button type="submit" loading={busy} variant="dark">
            Add condition
          </Button>
        </form>
      )}
      <Message error={error} />
      {chart.conditions.length ? (
        chart.conditions.map((c) => (
          <div className="row flex-wrap justify-between" key={c.id}>
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="muted">
                {c.resolved
                  ? 'Resolved ' + displayDate(c.resolved)
                  : c.recorded
                    ? 'Recorded ' + displayDate(c.recorded)
                    : 'On file'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                status={c.resolved ? 'completed' : 'confirmed'}
                label={c.resolved ? 'Resolved' : 'Active'}
              />
              {care && (
                <Button
                  disabled={busy}
                  variant="secondary"
                  onClick={() =>
                    void run(() =>
                      care.change({
                        type: 'conditionStatus',
                        patientId,
                        id: c.id,
                        resolved: !c.resolved,
                      }),
                    )
                  }
                >
                  {c.resolved ? 'Reopen' : 'Mark resolved'}
                </Button>
              )}
            </div>
          </div>
        ))
      ) : (
        <p className="muted">No medical conditions recorded.</p>
      )}
    </div>
  );
}

function Reports({ chart, care }: { chart: PatientChart; care?: Care }) {
  const sorted = [...chart.records].sort(
    (a, b) => Number(!!b.reports?.length) - Number(!!a.reports?.length),
  );
  return (
    <div className="space-y-4">
      {sorted.length ? (
        sorted.map((r) => (
          <Panel key={r.id} icon={r.reports?.length ? Paperclip : FileText} title={r.title}>
            <p className="muted">
              {displayDate(r.date)} · {r.author}
            </p>
            {r.body && <p className="mt-3 whitespace-pre-wrap text-sm">{r.body}</p>}
            {!!r.reports?.length && (
              <div className="mt-4">
                <SavedReports id={r.id} files={r.reports} load={care?.reports} />
              </div>
            )}
          </Panel>
        ))
      ) : (
        <EmptyState
          title="No reports or notes"
          detail="Medical records for this patient will appear here."
        />
      )}
    </div>
  );
}

export function PatientProfile({
  chart,
  action,
  care,
  initialTab = 'Overview',
  transfer,
}: {
  transfer?: TransferAction;
  chart: PatientChart;
  initialTab?: 'Overview' | 'Visits' | 'Bookings';
  action: (a: Appointment) => (() => void) | undefined;
  care?: Care;
}) {
  const [tab, select] = useState<string>(initialTab);
  const { patient: p, visits, upcoming, cancelled, clinical, conditions, records } = chart;
  const active = conditions.filter((c) => !c.resolved);
  const reports = records.filter((r) => r.reports?.length);
  const metrics: [string, number][] = [
    ['Visits', visits.length],
    ['Upcoming', upcoming.length],
  ];
  if (clinical)
    metrics.push(
      ['Reports', reports.reduce((sum, r) => sum + (r.reports?.length ?? 0), 0)],
      ['Active conditions', active.length],
    );
  const sections = [
    'Overview',
    'Visits',
    'Bookings',
    ...(clinical ? ['Reports', 'Conditions'] : []),
    ...(care?.section ? ['Cases', 'Follow-ups'] : []),
  ];
  function row(a: Appointment) {
    return (
      <BookingLine
        key={a.id}
        item={a}
        name={chart.doctors[a.doctorId]}
        note={records.find((r) => r.id === a.id)?.body || care?.reason(a.id)}
        open={action(a)}
      />
    );
  }
  function link(name: string) {
    return (
      <button
        className="inline-link"
        aria-label={'View all ' + name.toLowerCase()}
        onClick={() => select(name)}
      >
        View all
      </button>
    );
  }
  return (
    <div className="space-y-4">
      <Identity
        image={<Face patient={p} large />}
        name={p.name}
        detail={[
          p.id,
          p.profile.dob ? 'Born ' + displayDate(p.profile.dob) : p.age ? p.age + ' years' : '',
          p.sex,
        ]
          .filter(Boolean)
          .join(' · ')}
        metrics={metrics}
      >
        {(p.profile.email || p.profile.phone) && (
          <div className="space-y-1 text-sm text-gray-700 sm:text-right">
            {p.profile.email && <p>{p.profile.email}</p>}
            {p.profile.phone && <p>{p.profile.phone}</p>}
          </div>
        )}
      </Identity>
      <CareOwner chart={chart} transfer={transfer} />
      <Sections active={tab} names={sections} select={select} />
      {tab === 'Overview' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel icon={CalendarDays} title="Next booking" action={link('Bookings')}>
            {upcoming.length ? row(upcoming[0]) : <p className="muted">No upcoming bookings.</p>}
          </Panel>
          <Panel icon={History} title="Last visit" action={link('Visits')}>
            {visits.length ? row(visits[0]) : <p className="muted">No completed visits.</p>}
          </Panel>
          {clinical && (
            <>
              <Panel icon={HeartPulse} title="Medical conditions" action={link('Conditions')}>
                {active.length ? (
                  <ul className="space-y-2">
                    {active.map((c) => (
                      <li key={c.id} className="text-sm">
                        {c.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No active conditions recorded.</p>
                )}
              </Panel>
              <Panel icon={ClipboardList} title="Reports & records" action={link('Reports')}>
                {reports.length ? (
                  <button
                    className="min-h-11 w-full text-left text-sm hover:underline"
                    onClick={() => select('Reports')}
                  >
                    <span className="font-medium">{reports[0].title}</span>
                    <span className="muted mt-1 block">
                      {reports[0].reports?.map((f) => f.name).join(' · ')}
                    </span>
                  </button>
                ) : (
                  <p className="muted">No reports attached.</p>
                )}
                {!!records.length && (
                  <p className="muted mt-1">
                    {records.length} medical {records.length === 1 ? 'record' : 'records'} on file
                  </p>
                )}
              </Panel>
            </>
          )}
        </div>
      )}
      {tab === 'Visits' && (
        <Panel icon={History} title="Visit history">
          {visits.length ? visits.map(row) : <p className="muted">No completed visits.</p>}
        </Panel>
      )}
      {tab === 'Bookings' && (
        <div className="space-y-4">
          <Panel icon={CalendarDays} title="Upcoming & in progress">
            {upcoming.length ? upcoming.map(row) : <p className="muted">No upcoming bookings.</p>}
          </Panel>
          <Panel icon={History} title="Cancelled bookings">
            {cancelled.length ? (
              cancelled.map(row)
            ) : (
              <p className="muted">No cancelled bookings.</p>
            )}
          </Panel>
        </div>
      )}
      {clinical && tab === 'Reports' && <Reports chart={chart} care={care} />}
      {clinical && tab === 'Conditions' && <Conditions chart={chart} care={care} />}
      {care?.section && (tab === 'Cases' || tab === 'Follow-ups') && care.section(tab)}
    </div>
  );
}
