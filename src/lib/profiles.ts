import type { Appointment, Dashboard } from './admin';
import { sequence } from './doctor';

export function bookingGroups(appointments: Appointment[]) {
  const all = appointments.filter((a) => a.state !== 'Failed').sort(sequence);
  const visits = all.filter((a) => a.state === 'Completed').reverse();
  const cancelled = all.filter((a) => a.state === 'Cancelled').reverse();
  const upcoming = all.filter((a) => a.state !== 'Completed' && a.state !== 'Cancelled');
  return { visits, cancelled, upcoming, total: all.length };
}

type Source = Pick<Dashboard, 'appointments' | 'patients' | 'records' | 'conditions' | 'catalog'>;
export function patientChart(data: Source, id: string, clinical: boolean) {
  const patient = data.patients.find((p) => p.id === id);
  if (!patient) throw Error('This patient is unavailable.');
  const appointments = data.appointments.filter((a) => a.patientId === id);
  const records = clinical ? data.records.filter((r) => r.patientId === id) : [];
  const conditions = clinical ? data.conditions.filter((c) => c.patientId === id) : [];
  const doctors = Object.fromEntries(
    data.catalog.doctors
      .filter((d) => appointments.some((a) => a.doctorId === d.id))
      .map((d) => [d.id, d.name]),
  );
  return { patient, clinical, records, conditions, doctors, ...bookingGroups(appointments) };
}
export type PatientChart = ReturnType<typeof patientChart>;
