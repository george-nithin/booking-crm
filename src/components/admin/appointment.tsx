'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CalendarClock, ChevronRight, GripVertical } from 'lucide-react';
import {
  type Appointment,
  type Move,
  type Target,
  canMove,
  collision,
  sameSlot,
  targetOf,
} from '@/lib/admin';
import { dayKey, displayDate, displayTime, money, offset } from '@/lib/patient';
import { slotTimes } from '@/lib/services/clinic-hours';
import { Button, SelectField, TextField, Badge } from '../ui';
import { Face, StateBadge } from '../doctor/context';
import { Message, Summary } from '../patient/shared';
import { Modal } from '../feedback';
import { Line, useAdmin, useSave } from './common';

export type Popup =
  | { type: 'create'; slot: Partial<Target> }
  | { type: 'edit'; id: string }
  | { type: 'list'; ids: string[]; title: string };
export function moveTo(a: Appointment, to: Target): Move {
  return { type: 'move', id: a.id, from: targetOf(a), to: targetOf(to) };
}
export function reverse(m: Move): Move {
  return { ...m, from: m.to, to: m.from };
}
export function moveText(name: string, to: Target) {
  return name + ' moved to ' + displayDate(to.date) + ' at ' + displayTime(to.time);
}
export function AppointmentDialog({
  popup,
  set,
}: {
  popup: Popup;
  set: (value: Popup | null) => void;
}) {
  const { data, patient, doctor } = useAdmin();
  const close = () => set(null);
  const current =
    popup.type === 'edit' ? data.appointments.find((a) => a.id === popup.id) : undefined;
  return (
    <Modal
      open
      title={
        popup.type === 'list'
          ? popup.title
          : popup.type === 'create'
            ? 'New appointment'
            : 'Appointment details'
      }
      onClose={close}
    >
      {popup.type === 'list' ? (
        data.appointments
          .filter((a) => popup.ids.includes(a.id))
          .map((a) => (
            <button
              className="row w-full text-left hover:bg-gray-50"
              onClick={() => set({ type: 'edit', id: a.id })}
              key={a.id}
            >
              <Face patient={patient(a.patientId)} />
              <span className="flex-1">
                <span className="block font-medium">{patient(a.patientId).name}</span>
                <span className="muted">
                  {displayDate(a.date)} · {displayTime(a.time)} · {doctor(a.doctorId).name}
                </span>
              </span>
              <ChevronRight size={16} />
            </button>
          ))
      ) : popup.type === 'edit' && !current ? (
        <p role="alert">This booking is no longer available.</p>
      ) : (
        <EditAppointment
          key={current?.id || 'create'}
          current={current}
          initial={popup.type === 'create' ? popup.slot : {}}
          close={close}
        />
      )}
    </Modal>
  );
}
function EditAppointment({
  current,
  initial,
  close,
}: {
  current?: Appointment;
  initial: Partial<Target>;
  close: () => void;
}) {
  const { data, patient, can, doctor, offer } = useAdmin();
  const { busy, error, save } = useSave(close);
  const [cancel, setCancel] = useState(false);
  const [patientId, setPatientId] = useState(current?.patientId || '');
  const [offerId, setOfferId] = useState(current?.offerId || '');
  const [doctorId, setDoctorId] = useState(current?.doctorId || initial.doctorId || '');
  const [date, setDate] = useState(current?.date || initial.date || dayKey());
  const [time, setTime] = useState(current?.time || initial.time || '');
  const [paid, setPaid] = useState(false);
  const edit = can('schedule') && (!current || canMove(current));
  const availableOffers = data.catalog.offers.filter((o) => !o.inactive);
  const eligible = data.catalog.doctors.filter(
    (d) =>
      !d.inactive &&
      (current?.manual ? d.id === 'rao' : !offerId || offer(offerId)?.doctorIds.includes(d.id)),
  );
  const to = { doctorId, date, time };
  const changed = !current || !sameSlot(current, to);
  const issue =
    (offerId || current?.manual) && doctorId && date && time && changed
      ? collision(data, current ?? { id: '', patientId, offerId }, to)
      : '';
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!edit || issue) return;
    if (current) {
      const cmd = moveTo(current, to);
      save(cmd, moveText(patient(patientId).name, to), reverse(cmd));
    } else save({ type: 'create', patientId, offerId, to, paid }, 'Appointment booked');
  }
  if (current && cancel)
    return (
      <div className="space-y-4">
        <h3 className="title">Cancel this visit?</h3>
        <p>
          {patient(patientId).name} · {displayDate(current.date)} at {displayTime(current.time)}
        </p>
        <p className="muted">
          This releases the slot. Eligible paid appointments receive a full refund and package
          visits return to the balance.
        </p>
        <Message error={error} />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setCancel(false)}>
            Keep visit
          </Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={() => save({ type: 'cancel', id: current.id }, 'Appointment cancelled')}
          >
            Confirm cancellation
          </Button>
        </div>
      </div>
    );
  return (
    <form className="space-y-4" onSubmit={submit}>
      {current ? (
        <>
          <div className="row flex-wrap pt-0">
            <Face patient={patient(patientId)} />
            <div className="flex-1">
              <Line title={patient(patientId).name} detail={current.kind} />
            </div>
            {current.state === 'Pending' || current.state === 'Failed' ? (
              <Badge status={current.state === 'Pending' ? 'pending' : 'failed'} />
            ) : (
              <StateBadge state={current.state} />
            )}
          </div>
          <Summary
            items={[
              ['Scheduled', displayDate(current.date) + ' · ' + displayTime(current.time)],
              ['Doctor', doctor(current.doctorId).name],
            ]}
          />
        </>
      ) : (
        <>
          <SelectField
            label="Patient"
            required
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            <option value="">Select a patient</option>
            {data.patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.id}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Service or package"
            required
            value={offerId}
            onChange={(e) => {
              const id = e.target.value;
              setOfferId(id);
              if (!offer(id)?.doctorIds.includes(doctorId)) setDoctorId('');
            }}
          >
            <option value="">Choose a service</option>
            {availableOffers.map((o) => (
              <option value={o.id} key={o.id}>
                {o.name} · {money(o.price)}
              </option>
            ))}
          </SelectField>
        </>
      )}
      {edit && (
        <>
          <SelectField
            label="Doctor"
            required
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
          >
            <option value="">Choose a doctor</option>
            {eligible.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </SelectField>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              id="appointment-date"
              label="Date"
              type="date"
              min={dayKey()}
              max={offset(90)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <SelectField
              label="Time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
            >
              <option value="">Choose a time</option>
              {[...new Set([...slotTimes, ...(current ? [current.time] : [])])].sort().map((t) => {
                const slot = { doctorId, date, time: t };
                const unavailable = !!(
                  doctorId &&
                  date &&
                  (offerId || current?.manual) &&
                  (!current || !sameSlot(current, slot)) &&
                  collision(data, current ?? { id: '', patientId, offerId }, slot)
                );
                return (
                  <option key={t} value={t} disabled={unavailable}>
                    {displayTime(t)}
                    {unavailable ? ' · Unavailable' : ''}
                  </option>
                );
              })}
            </SelectField>
          </div>
          {!current &&
            (can('billing') ? (
              <SelectField
                label="Payment"
                required
                value={paid ? 'paid' : 'pending'}
                onChange={(e) => setPaid(e.target.value === 'paid')}
              >
                <option value="pending">Pay at clinic · Pending</option>
                <option value="paid">Mock card · Paid</option>
              </SelectField>
            ) : (
              <p className="muted">Payment will be pending until collected.</p>
            ))}
          {!current && !paid && (
            <p className="muted">Collect payment before the appointment to confirm the visit.</p>
          )}
          <Message error={issue || error} />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="dark" loading={busy} disabled={!changed || !!issue}>
              <CalendarClock size={16} />
              {current ? 'Save changes' : 'Book appointment'}
            </Button>
            {current && (
              <Button type="button" variant="danger" onClick={() => setCancel(true)}>
                Cancel visit
              </Button>
            )}
          </div>
        </>
      )}
      {current && !edit && <p className="muted">This visit is read-only.</p>}
      {current && can('billing') && !current.manual && (
        <Link className="inline-link" href={'/admin/payments?find=' + current.id}>
          View payment <ChevronRight size={16} />
        </Link>
      )}
    </form>
  );
}
export function Grip() {
  return <GripVertical size={16} className="shrink-0 text-gray-500" />;
}
