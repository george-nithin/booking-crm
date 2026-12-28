import type { Appointment, Dashboard } from './admin';
import { available, scheduleFor } from './services/clinic-hours';
import { sequence } from './doctor';

export function bookingGroups(appointments: Appointment[]) {
  const all = appointments.filter((a) => a.state !== 'Failed').sort(sequence);
  const visits = all.filter((a) => a.state === 'Completed').reverse();
  const cancelled = all.filter((a) => a.state === 'Cancelled').reverse();
  const upcoming = all.filter((a) => a.state !== 'Completed' && a.state !== 'Cancelled');
  return { visits, cancelled, upcoming, total: all.length };
}

type Source = Pick<
  Dashboard,
  | 'appointments'
  | 'patients'
  | 'records'
  | 'conditions'
  | 'catalog'
  | 'hours'
  | 'schedules'
  | 'transfers'
>;

function transferIssue(data: Source, visit: Appointment, doctorId: string) {
  const d = data.catalog.doctors.find((d) => d.id === doctorId);
  if (!d || d.inactive) return 'Unavailable doctor';
  if (visit.state === 'In consultation') return 'Consultation in progress';
  if (
    !visit.manual &&
    !data.catalog.offers.some(
      (o) => o.id === visit.offerId && o.doctorIds.includes(doctorId) && !o.inactive,
    )
  )
    return 'Service not offered';
  const time = visit.time.slice(0, 2) + ':00';
  if (!available(scheduleFor(d, data.hours, {}, data.schedules), visit.date, time))
    return 'Outside availability';
  if (
    data.appointments.some(
      (a) =>
        a.id !== visit.id &&
        a.doctorId === doctorId &&
        a.date === visit.date &&
        a.time.slice(0, 2) === time.slice(0, 2) &&
        !['Failed', 'Cancelled'].includes(a.state),
    )
  )
    return 'Time already booked';
  return '';
}

export function patientChart(data: Source, id: string, clinical: boolean) {
  const patient = data.patients.find((p) => p.id === id);
  if (!patient) throw Error('This patient is unavailable.');
  const appointments = data.appointments.filter((a) => a.patientId === id);
  const records = clinical ? data.records.filter((r) => r.patientId === id) : [];
  const conditions = clinical ? data.conditions.filter((c) => c.patientId === id) : [];
  const doctors = Object.fromEntries(data.catalog.doctors.map((d) => [d.id, d.name]));
  const groups = bookingGroups(appointments);
  const owned = groups.upcoming.filter((a) => a.doctorId === patient.ownerId);
  const candidates = data.catalog.doctors
    .filter((d) => !d.inactive && d.id !== patient.ownerId)
    .map((doctor) => ({
      doctor,
      issues: Object.fromEntries(owned.map((a) => [a.id, transferIssue(data, a, doctor.id)])),
    }));
  const transfers = data.transfers
    .filter((t) => t.patientId === id)
    .map((t) => ({ ...t, reason: clinical ? t.reason : '' }));
  return {
    patient,
    clinical,
    records,
    conditions,
    doctors,
    owned,
    candidates,
    transfers,
    ...groups,
  };
}
export type PatientChart = ReturnType<typeof patientChart>;
