'use client';
import { useState } from 'react';
import { Paperclip, Plus } from 'lucide-react';
import { dayKey, displayDate, displayTime, type Doctor } from '@/lib/patient';
import { scheduleFor, weekdays } from '@/lib/services/clinic-hours';
import { attendanceDay, MarkAttendance } from '../profiles/attendance';
import type { Client } from '@/lib/admin';
import { Button, Checkbox, TextField } from '../ui';
import { PageTitle, Portrait } from '../patient/shared';
import { PatientLabel } from './patient-picker';
import { AddRecord, RecordDetails } from './record-reports';
import {
  Active,
  Details,
  Editor,
  Line,
  NameField,
  SearchTable,
  Tabs,
  text,
  split,
  useAdmin,
} from './common';
import { AppointmentDialog, type Popup } from './appointment';
import { Modal } from '../feedback';
import { bookingGroups, patientChart } from '@/lib/profiles';
import { PatientProfile } from '../profiles/patient';
import { DoctorProfile } from './doctor-profile';

type Section = 'patients' | 'doctors' | 'records';
export function People({ section }: { section: Section }) {
  const { can } = useAdmin();
  const [id, select] = useState<string | null>(null);
  const tabs: [string, string][] = [];
  if (can('people')) tabs.push(['patients', 'Patients']);
  if (can('catalog')) tabs.push(['doctors', 'Doctors']);
  if (can('clinical')) tabs.push(['records', 'Medical records']);
  const props = { id, select };
  return (
    <>
      <PageTitle title="People">
        <Button variant="dark" onClick={() => select('')}>
          <Plus size={18} />
          Add {section.slice(0, -1)}
        </Button>
      </PageTitle>
      <Tabs items={tabs} active={section} />
      {section === 'patients' ? (
        <Patients {...props} />
      ) : section === 'doctors' ? (
        <Doctors {...props} />
      ) : (
        <Records {...props} />
      )}
    </>
  );
}
type Props = { id: string | null; select: (id: string | null) => void };
function RowActions({ view, edit }: { view: () => void; edit: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" onClick={view}>
        View
      </Button>
      <Button variant="ghost" onClick={edit}>
        Edit
      </Button>
    </div>
  );
}
function Patients({ id, select }: Props) {
  const { data, patient, can, send } = useAdmin();
  const [view, show] = useState<{ id: string; tab?: 'Bookings' | 'Visits' }>();
  const [popup, set] = useState<Popup | null>(null);
  return (
    <>
      <SearchTable
        label="patients"
        columns={['Patient', 'Contact', 'Date of birth', 'Appointments', 'Profile']}
        rows={data.patients.map((p) => {
          const { upcoming, visits, total } = bookingGroups(
            data.appointments.filter((a) => a.patientId === p.id),
          );
          const next = upcoming[0];
          const open = () => show({ id: p.id });
          return {
            id: p.id,
            open,
            match: [p.name, p.id, p.profile.email, p.profile.phone].join(' '),
            cells: [
              <PatientLabel key="id" patient={p} />,
              <Line key="contact" title={p.profile.email || 'No email'} detail={p.profile.phone} />,
              p.profile.dob ? displayDate(p.profile.dob) : '—',
              total ? (
                <button
                  key="visits"
                  className="inline-link text-left"
                  onClick={() =>
                    show({ id: p.id, tab: next || !visits.length ? 'Bookings' : 'Visits' })
                  }
                >
                  {next
                    ? displayDate(next.date) + ' · ' + displayTime(next.time)
                    : visits.length
                      ? 'View history'
                      : 'View cancellations'}
                </button>
              ) : (
                'No visits'
              ),
              <RowActions key="actions" view={open} edit={() => select(p.id)} />,
            ],
          };
        })}
      />
      {id !== null && <PatientForm p={patient(id)} close={() => select(null)} />}
      {view && patient(view.id) && (
        <Modal open wide title="Patient profile" onClose={() => show(undefined)}>
          <PatientProfile
            initialTab={view.tab}
            transfer={
              can('clinical') && can('schedule')
                ? (handoff) => send({ type: 'transfer', handoff }, 'Patient transferred')
                : undefined
            }
            chart={patientChart(data, view.id, can('clinical'))}
            action={(a) => () => set({ type: 'edit', id: a.id })}
          />
        </Modal>
      )}
      {popup && <AppointmentDialog popup={popup} set={set} />}
    </>
  );
}
function PatientForm({ p, close }: { p?: Client; close: () => void }) {
  const profile = p?.profile;
  return (
    <Editor
      title={p ? 'Edit patient' : 'Add patient'}
      close={close}
      command={(f) => ({
        type: 'profile',
        id: p?.id ?? '',
        profile: {
          name: text(f, 'name'),
          email: text(f, 'email'),
          phone: text(f, 'phone'),
          dob: text(f, 'dob'),
        },
      })}
    >
      <NameField name={profile?.name} label="Full name" />
      <TextField
        id="email"
        label="Email"
        required
        type="email"
        maxLength={160}
        defaultValue={profile?.email}
      />
      <TextField
        id="phone"
        type="tel"
        label="Phone (optional)"
        pattern="\+?(?: *[0-9]){7,15} *"
        title="Use 7 to 15 digits with optional spaces and a leading plus sign"
        maxLength={24}
        defaultValue={profile?.phone}
      />
      <TextField
        id="dob"
        type="date"
        label="Date of birth (optional)"
        max={dayKey()}
        min="1900-01-01"
        defaultValue={profile?.dob}
      />
    </Editor>
  );
}
function Doctors({ id, select }: Props) {
  const { data, doctor, send } = useAdmin();
  const [view, show] = useState('');
  const [mark, setMark] = useState('');
  const schedule = (d: Doctor) => scheduleFor(d, data.hours, data.doctorBlocks, data.schedules);
  return (
    <>
      <SearchTable
        label="doctors"
        columns={['Doctor', 'Clinic days', 'Today', 'Status', 'Profile']}
        rows={data.catalog.doctors.map((d) => ({
          id: d.id,
          open: () => show(d.id),
          match: [d.name, d.specialty, ...d.languages].join(' '),
          cells: [
            <div key="doctor" className="flex items-center gap-3">
              <Portrait person={d} className="size-12" />
              <div><Line title={d.name} detail={d.specialty} /><p className="text-xs text-gray-500">{d.languages.join(' · ')}</p></div>
            </div>,
            weekdays.filter((_, i) => schedule(d).days.includes(i)).join(' · '),
            <div key="today" className="flex flex-wrap items-center gap-x-3">
              <span className="text-sm">{attendanceDay(schedule(d), dayKey()).label}</span>
              <button
                className="inline-link"
                aria-label={'Mark attendance for ' + d.name}
                onClick={() => setMark(d.id)}
              >
                Mark
              </button>
            </div>,
            <Active key="status" inactive={d.inactive} />,
            <RowActions key="actions" view={() => show(d.id)} edit={() => select(d.id)} />,
          ],
        }))}
      />
      {id !== null && <DoctorForm d={doctor(id)} close={() => select(null)} />}
      {view && doctor(view) && <DoctorProfile doctor={doctor(view)} close={() => show('')} />}
      {mark && doctor(mark) && (
        <MarkAttendance
          initial={dayKey()}
          schedule={schedule(doctor(mark))}
          name={doctor(mark).name}
          close={() => setMark('')}
          save={(value) =>
            send({ type: 'mark', doctorId: mark, mark: value }, 'Attendance updated')
          }
        />
      )}
    </>
  );
}
function DoctorForm({ d, close }: { d?: Doctor; close: () => void }) {
  const { data } = useAdmin();
  return (
    <Editor
      title={d ? 'Edit doctor' : 'Add doctor'}
      close={close}
      command={(f) => ({
        type: 'doctor',
        offers: f.getAll('offer').map(String),
        doctor: {
          id: d?.id ?? '',
          photo: d?.photo ?? -1,
          name: text(f, 'name'),
          specialty: text(f, 'specialty'),
          qualification: text(f, 'qualification'),
          years: Number(f.get('years')),
          languages: split(f, 'languages'),
          bio: text(f, 'bio'),
          inactive: f.has('inactive'),
          daysOff: f.getAll('off').map(Number),
        },
      })}
    >
      <NameField name={d?.name} label="Display name" />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          id="specialty"
          label="Specialty"
          required
          maxLength={64}
          defaultValue={d?.specialty}
        />
        <TextField
          id="years"
          label="Years of experience"
          type="number"
          required
          min={0}
          max={80}
          defaultValue={d?.years}
        />
      </div>
      <TextField
        id="qualification"
        label="Qualification"
        required
        pattern=".*\S.*"
        maxLength={120}
        defaultValue={d?.qualification}
      />
      <TextField
        id="languages"
        label="Languages (comma separated)"
        required
        maxLength={160}
        defaultValue={d?.languages.join(', ')}
      />
      <Details name="bio" label="Biography" value={d?.bio} />
      <fieldset>
        <legend className="text-sm font-medium">Days off</legend>
        <div className="flex flex-wrap gap-x-4">
          {weekdays.map((day, i) => (
            <Checkbox
              key={day}
              label={day}
              name="off"
              value={i}
              defaultChecked={
                d
                  ? !scheduleFor(d, data.hours, data.doctorBlocks, data.schedules).days.includes(i)
                  : !i
              }
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Services and packages</legend>
        <div className="grid gap-x-3 sm:grid-cols-2">
          {data.catalog.offers.map((o) => (
            <Checkbox
              key={o.id}
              label={o.name + (o.inactive ? ' (inactive)' : '')}
              name="offer"
              value={o.id}
              defaultChecked={!!d && o.doctorIds.includes(d.id)}
            />
          ))}
        </div>
        <p className="muted">Select the services patients can book with this doctor.</p>
      </fieldset>
      <Checkbox label="Inactive" name="inactive" defaultChecked={d?.inactive} />
    </Editor>
  );
}
function Records({ id, select }: Props) {
  const { data, patient } = useAdmin();
  const current = data.records.find((r) => r.id === id);
  const close = () => select(null);
  return (
    <>
      <SearchTable
        label="records"
        columns={['Patient', 'Record', 'Author', 'Date', 'Details']}
        rows={data.records.map((r) => ({
          id: r.id,
          match: [
            patient(r.patientId).name,
            r.title,
            r.author,
            r.patientId,
            ...(r.reports ?? []).map((file) => file.name),
          ].join(' '),
          cells: [
            <PatientLabel key="client" patient={patient(r.patientId)} />,
            <div key="record">
              {r.title}
              {!!r.reports?.length && (
                <span className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                  <Paperclip size={16} />
                  {r.reports.length} {r.reports.length === 1 ? 'report' : 'reports'}
                </span>
              )}
            </div>,
            r.author,
            displayDate(r.date),
            <Button key="view" variant="secondary" onClick={() => select(r.id)}>
              View
            </Button>,
          ],
        }))}
      />
      {id === '' && <AddRecord close={close} />}
      {current && <RecordDetails entry={current} close={close} />}
    </>
  );
}
