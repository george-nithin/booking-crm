'use client';
import { useState } from 'react';
import { CalendarDays, Clock3, MapPin, Plus, ArrowUpRight, CalendarClock } from 'lucide-react';
import {
  compareDate,
  displayDate,
  displayTime,
  status,
  usablePasses,
  type Booking,
} from '@/lib/patient';
import { ActionLink, Badge, EmptyState } from '../ui';
import { Calendar } from '../scheduling';
import { Modal } from '../feedback';
import { PanelTitle, Portrait } from './shared';
import { usePatient } from './context';
import { PassRow, BookingRows } from './lists';

function NextVisit({ booking: b }: { booking?: Booking }) {
  const { doctor, location } = usePatient();
  if (!b)
    return (
      <section className="feature items-start">
        <CalendarClock size={32} />
        <div>
          <h2 className="heading">Your next appointment</h2>
          <p className="mt-2 text-gray-700">Choose a doctor and time for your first visit.</p>
        </div>
        <ActionLink href="/patient/doctors">
          Find a doctor <ArrowUpRight size={16} />
        </ActionLink>
      </section>
    );
  const person = doctor(b.doctorId);
  return (
    <section className="feature">
      <Portrait person={person} large />
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xs font-semibold tracking-eyebrow uppercase">Next appointment</h2>
        <Badge status={status(b)} />
      </div>
      <div className="flex items-center gap-3">
        <Portrait person={person} className="size-16 bg-white sm:hidden" />
        <div>
          <h3 className="text-2xl font-semibold tracking-title sm:text-3xl xl:text-4xl">
            {person.name}
          </h3>
          <p className="mt-1 font-medium text-gray-700">{person.specialty}</p>
        </div>
      </div>
      <div className="space-y-3 text-sm font-medium">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-2">
            <CalendarDays size={18} />
            {displayDate(b.date, true)}
          </span>
          <span className="inline-flex items-center gap-2 sm:border-l sm:border-gray-500 sm:pl-4">
            <Clock3 size={18} />
            {displayTime(b.time)}
          </span>
        </div>
        <p className="flex items-center gap-2">
          <MapPin size={18} />
          {location}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={'/patient/bookings/' + b.id}>
          View details <ArrowUpRight size={16} />
        </ActionLink>
        {!b.visitStage && (
          <ActionLink variant="light" href={'/patient/book?move=' + b.id}>
            Reschedule
          </ActionLink>
        )}
      </div>
    </section>
  );
}
export function Overview() {
  const { patient, offers } = usePatient();
  const [date, setDate] = useState('');
  const scheduled = patient.bookings
    .filter((b) => ['confirmed', 'pending', 'completed'].includes(status(b)))
    .sort(compareDate);
  const upcoming = scheduled.filter((b) => status(b) !== 'completed');
  const passes = usablePasses(patient, offers);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <h1 className="heading">Welcome back, {patient.profile.name.split(' ')[0]}</h1>
        <ActionLink href="/patient/book">
          <Plus size={18} />
          Book appointment
        </ActionLink>
      </div>
      <div className="pair items-stretch">
        <NextVisit booking={upcoming.find((b) => status(b) === 'confirmed')} />
        <section className="panel sm:py-5">
          <Calendar marked={scheduled.map((b) => b.date)} onSelect={setDate} />
          <Modal
            title={date ? displayDate(date, true) : 'Appointments'}
            open={!!date}
            onClose={() => setDate('')}
          >
            <BookingRows
              items={scheduled.filter((b) => b.date === date)}
              empty="No appointments on this day"
            />
          </Modal>
        </section>
        <section className="panel">
          <PanelTitle title="Upcoming bookings" to="/patient/bookings" />
          <BookingRows items={upcoming.slice(0, 3)} />
        </section>
        <section className="panel">
          <PanelTitle title="My packages" to="/patient/packages" />
          {passes.length ? (
            <div className="divide-y divide-gray-100">
              {passes.slice(0, 2).map((p) => (
                <PassRow key={p.id} pass={p} compact />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <EmptyState
                title="No active packages"
                detail="Prepay for multiple visits with a care package."
              />
              <ActionLink href="/patient/services?tab=packages" variant="secondary">
                Explore packages
              </ActionLink>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
