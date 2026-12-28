import type { Block, Schedule, Clinic } from '../doctor';
import { catalog } from './patient-catalog';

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
  return date >= block.from && date <= block.through && (!block.time || time === block.time);
}
export function savedClinic(): Clinic | null {
  const raw = localStorage.getItem(clinicKey);
  return raw ? JSON.parse(raw) : null;
}
export function readHours(): Schedule {
  return savedClinic()?.schedule ?? defaultHours;
}
export function available(hours: Schedule, date: string, time: string) {
  return (
    hours.days.includes(new Date(date + 'T12:00').getDay()) &&
    hours.times.includes(time) &&
    !hours.blocks.some((b) => includesSlot(b, date, time))
  );
}
