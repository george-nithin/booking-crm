'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { dayKey, displayDate, displayTime, type Doctor } from '@/lib/patient';
import { weekdays } from '@/lib/services/clinic-hours';
import type { Client, Entry } from '@/lib/admin';
import { Button, Checkbox, TextField, SelectField } from '../ui';
import { PageTitle, Portrait } from '../patient/shared';
import { Face } from '../doctor/context';
import { Modal } from '../feedback';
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
function Patients({ id, select }: Props) {
  const { data, patient } = useAdmin();
  const [popup, set] = useState<Popup | null>(null);
  return (
    <>
      <SearchTable
        label="patients"
        columns={['Patient', 'Contact', 'Date of birth', 'Appointments', 'Profile']}
        rows={data.patients.map((p) => {
          const visits = data.appointments.filter((a) => a.patientId === p.id);
          const next = visits.find(
            (a) => a.date >= dayKey() && !['Completed', 'Cancelled', 'Failed'].includes(a.state),
          );
          return {
            id: p.id,
            match: [p.name, p.id, p.profile.email, p.profile.phone].join(' '),
            cells: [
              <div key="id" className="flex items-center gap-3">
                <Face patient={p} />
                <Line title={p.name} detail={p.id} />
              </div>,
              <Line key="contact" title={p.profile.email || 'No email'} detail={p.profile.phone} />,
              p.profile.dob ? displayDate(p.profile.dob) : '—',
              visits.length ? (
                <button
                  key="visits"
                  className="inline-link text-left"
                  onClick={() => set({ type: 'list', ids: visits.map((a) => a.id), title: p.name })}
                >
                  {next ? displayDate(next.date) + ' · ' + displayTime(next.time) : 'View history'}
                </button>
              ) : (
                'No visits'
              ),
              <Button key="edit" variant="secondary" onClick={() => select(p.id)}>
                Edit
              </Button>,
            ],
          };
        })}
      />
      {id !== null && <PatientForm p={patient(id)} close={() => select(null)} />}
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
  const { data, doctor } = useAdmin();
  return (
    <>
      <SearchTable
        label="doctors"
        columns={['Doctor', 'Languages', 'Clinic days', 'Status', 'Profile']}
        rows={data.catalog.doctors.map((d) => ({
          id: d.id,
          match: [d.name, d.specialty, ...d.languages].join(' '),
          cells: [
            <div key="doctor" className="flex items-center gap-3">
              <Portrait person={d} className="size-12" />
              <Line title={d.name} detail={d.specialty} />
            </div>,
            d.languages.join(', '),
            weekdays
              .filter((_, i) =>
                d.id === 'rao' ? data.hours.days.includes(i) : !d.daysOff.includes(i),
              )
              .join(' · '),
            <Active key="status" inactive={d.inactive} />,
            <Button key="edit" variant="secondary" onClick={() => select(d.id)}>
              Edit
            </Button>,
          ],
        }))}
      />
      {id !== null && <DoctorForm d={doctor(id)} close={() => select(null)} />}
    </>
  );
}
function DoctorForm({ d, close }: { d?: Doctor; close: () => void }) {
  return (
    <Editor
      title={d ? 'Edit doctor' : 'Add doctor'}
      close={close}
      command={(f) => ({
        type: 'doctor',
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
          daysOff: d?.id === 'rao' ? d.daysOff : f.getAll('off').map(Number),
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
      {d?.id === 'rao' ? (
        <p className="muted">Manage clinic hours in the doctor workspace.</p>
      ) : (
        <fieldset>
          <legend className="text-sm font-medium">Days off</legend>
          <div className="flex flex-wrap gap-x-4">
            {weekdays.map((day, i) => (
              <Checkbox
                key={day}
                label={day}
                name="off"
                value={i}
                defaultChecked={d ? d.daysOff.includes(i) : !i}
              />
            ))}
          </div>
        </fieldset>
      )}
      <Checkbox label="Inactive" name="inactive" defaultChecked={d?.inactive} />
      {!d && (
        <p className="muted">
          After saving, assign services and packages in Catalogue to enable bookings.
        </p>
      )}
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
          match: [patient(r.patientId).name, r.title, r.author, r.patientId].join(' '),
          cells: [
            <Line key="client" title={patient(r.patientId).name} detail={r.patientId} />,
            r.title,
            r.author,
            displayDate(r.date),
            <Button key="view" variant="secondary" onClick={() => select(r.id)}>
              View
            </Button>,
          ],
        }))}
      />
      {id === '' && (
        <Editor
          title="Add record"
          close={close}
          command={(f) => ({
            type: 'record',
            patientId: text(f, 'patient'),
            title: text(f, 'title'),
            body: text(f, 'body'),
          })}
        >
          <SelectField name="patient" label="Patient" required>
            <option value="">Choose a patient</option>
            {data.patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.id}
              </option>
            ))}
          </SelectField>
          <TextField id="title" label="Title" required maxLength={100} />
          <Details label="Record details" name="body" />
        </Editor>
      )}
      {current && <RecordDetails entry={current} close={close} />}
    </>
  );
}
function RecordDetails({ entry, close }: { entry: Entry; close: () => void }) {
  const { patient } = useAdmin();
  return (
    <Modal open title={entry.title} onClose={close}>
      <Line
        title={patient(entry.patientId).name}
        detail={entry.author + ' · ' + displayDate(entry.date)}
      />
      <p className="mt-4 whitespace-pre-wrap">{entry.body}</p>
    </Modal>
  );
}
