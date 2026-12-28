import type { Clinic, Handoff } from '../doctor';
import type { PatientChart } from '../profiles';
import type { patientDirectory } from './patient-service';
import { dayKey } from '../patient';

export function transferCare(
  c: Clinic,
  dir: ReturnType<typeof patientDirectory>,
  chart: PatientChart,
  request: Handoff,
) {
  const { patientId, from, to, appointments } = request;
  if (chart.patient.id !== patientId || !from || chart.patient.ownerId !== from)
    throw Error('The assigned doctor changed. Reopen this patient record.');
  const target = chart.candidates.find((o) => o.doctor.id === to);
  if (!target || !request.reason.trim() || request.reason.trim().length > 240)
    throw Error('Choose another active doctor and enter a handover reason.');
  if (chart.owned.some((v) => v.state === 'In consultation'))
    throw Error('Finish the consultation before transferring care.');
  const moving = appointments.map((id) => {
    const visit = chart.owned.find((a) => a.id === id);
    if (!visit || target.issues[id] !== '')
      throw Error(
        'A selected appointment is no longer available. Reopen the record and review the times.',
      );
    return visit;
  });
  if (new Set(moving.map((a) => a.date + a.time.slice(0, 2))).size !== moving.length)
    throw Error('Choose only one appointment per hour.');
  let person = c.people.find((p) => p.id === patientId);
  if (!person) {
    person = { id: patientId, name: chart.patient.name };
    c.people.push(person);
  }
  person.ownerId = to;
  for (const visit of moving) {
    const local = c.visits.find((v) => v.id === visit.id);
    if (local) local.doctorId = to;
    if (!visit.manual) {
      const account = dir.entries.find((p) => p.id === patientId)?.data;
      const booking = account?.bookings.find((b) => b.id === visit.id);
      if (!account || !booking) throw Error('The booking was not found.');
      booking.doctorId = to;
      account.read = false;
    }
    c.order = c.order.filter((id) => id !== visit.id);
    if (visit.state === 'Waiting') c.order.push(visit.id);
  }
  (c.transfers ??= []).unshift({
    ...request,
    id: crypto.randomUUID(),
    date: dayKey(),
    reason: request.reason.trim(),
  });
  return (
    chart.patient.id +
    ' · ' +
    chart.doctors[from] +
    ' → ' +
    target.doctor.name +
    ' · ' +
    moving.length +
    ' appointments moved'
  );
}
