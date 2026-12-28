import type { Block, Schedule, Clinic } from '../doctor';
import { catalog } from './patient-catalog';
import { dayKey, type Doctor } from '../patient';

export const clinician = catalog.doctors.find((d) => d.id === 'rao')!;
export const clinicKey = 'careline.doctor.v1';
export const slotTimes = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
export const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const defaultHours: Schedule = {
  days: weekdays.map((_, i) => i).filter((i) => !clinician.daysOff.includes(i)),
  times: slotTimes.filter((t) => t !== '12:00'),
  blocks: [],
};
export function includesSlot(block: Omit<Block, 'id'>, date: string, time: string) {
  return (
    date >= block.from &&
    date <= block.through &&
    (!block.time || time === block.time) &&
    (!block.half || block.half === (time < '13:00' ? 'am' : 'pm'))
  );
}
export function savedClinic(): Clinic | null {
  const raw = localStorage.getItem(clinicKey);
  if (!raw) return null;
  const clinic: Clinic = JSON.parse(raw);
  // Apply the same overnight queue rollover across all three workspaces.
  const today = dayKey();
  for (const visit of clinic.visits) {
    if (visit.date < today && ['Waiting', 'Scheduled'].includes(visit.state))
      visit.state = visit.portal ? 'Completed' : 'Cancelled';
  }
  return clinic;
}
export function readHours(): Schedule {
  return savedClinic()?.schedule ?? defaultHours;
}
export function scheduleFor(
  doctor: Doctor,
  clinic: Schedule,
  blocks: Record<string, Block[]> = {},
  schedules: Record<string, Schedule> = {},
): Schedule {
  if (doctor.id === clinician.id) return clinic;
  if (schedules[doctor.id]) return schedules[doctor.id];
  return {
    days: weekdays.map((_, i) => i).filter((i) => !doctor.daysOff.includes(i)),
    times: defaultHours.times,
    blocks: blocks[doctor.id] ?? [],
  };
}
export function available(hours: Schedule, date: string, time: string) {
  return (
    hours.days.includes(new Date(date + 'T12:00').getDay()) &&
    hours.times.includes(time) &&
    !hours.blocks.some((b) => includesSlot(b, date, time))
  );
}
