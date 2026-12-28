import type { Appointment, Settings } from '../admin';
import { sequence, type Clinic } from '../doctor';
import { status, consumed } from '../patient';
import type { patientDirectory } from './patient-service';
import { sampleConditions } from './doctor-sample';

// Merge scheduled bookings and walk-ins once. Portal visits already have a booking.
export function encounters(config: Settings, c: Clinic, dir: ReturnType<typeof patientDirectory>) {
  const patients = dir.entries.map(({ id, data }) => {
    const source = c.people.find((p) => p.id === id);
    return { ...source, id, profile: data.profile, name: data.profile.name };
  });
  for (const p of c.people)
    if (!p.id.startsWith('CLP-') && !patients.some((person) => person.id === p.id))
      patients.push({ ...p, profile: { name: p.name, email: '', phone: '', dob: '' } });
  const payments = dir.entries.flatMap(({ id, data }) =>
    data.bookings.map((b) => ({ ...b, patientId: id })),
  );
  const passes = dir.entries.flatMap(({ id, data }) =>
    data.passes.map((p) => ({ ...p, patientId: id, used: consumed(p, data) })),
  );
  const appointments: Appointment[] = payments.map((b) => {
    const current = status(b);
    const state =
      b.visitStage ??
      (
        {
          confirmed: 'Scheduled',
          completed: 'Completed',
          pending: 'Pending',
          failed: 'Failed',
          cancelled: 'Cancelled',
        } as const
      )[current];
    return {
      id: b.id,
      doctorId: b.doctorId,
      patientId: b.patientId,
      offerId: b.offerId,
      date: b.date,
      time: b.time,
      state,
      kind: config.catalog.offers.find((o) => o.id === b.offerId)!.name,
      expires: passes.find((p) => p.id === (b.creditId || b.id))?.expires,
    };
  });
  const records = config.records.slice();
  for (const visit of c.visits) {
    if (!visit.portal)
      appointments.push({
        id: visit.id,
        doctorId: c.doctor.id,
        patientId: visit.patientId,
        offerId: '',
        date: visit.date,
        time: visit.time,
        state: visit.state,
        kind: visit.kind,
        manual: true,
      });
    if (visit.note)
      records.push({
        id: visit.id,
        date: visit.date,
        patientId: visit.patientId,
        title: visit.kind,
        body: visit.note,
        author: c.doctor.name,
      });
  }
  for (const file of c.files)
    records.push({
      id: file.id,
      date: file.date,
      patientId: file.patientId,
      title: file.title,
      body: file.closed ? 'Closed case' : 'Open case',
      author: c.doctor.name,
    });
  appointments.sort(sequence);
  return {
    patients,
    payments,
    passes,
    appointments,
    records: records.sort((a, b) => b.date.localeCompare(a.date)),
    conditions: c.conditions ?? sampleConditions(),
  };
}
