import type { Appointment, Settings } from '../admin';
import type { Block, Clinic, Mark, Schedule } from '../doctor';
import { dayKey, displayDate, displayTime, offset } from '../patient';
import { clinician, includesSlot, scheduleFor } from './clinic-hours';
import { catalog } from './patient-catalog';

export function leaveName(b: Pick<Block, 'half'>) {
  return b.half === 'am' ? 'Morning leave' : b.half === 'pm' ? 'Afternoon leave' : 'Leave';
}

// Upgrade the original single-doctor store without dropping any existing leave.
// Only the original fictional clinicians have demo attendance history.
export function prepareSchedules(c: Clinic, config: Settings) {
  const schedules = (c.schedules ??= {});
  let changed = false;
  for (const doctor of config.catalog.doctors) {
    const hours = scheduleFor(doctor, c.schedule, config.doctorBlocks, schedules);
    if (doctor.id !== clinician.id) schedules[doctor.id] = hours;
    if (hours.present) continue;
    changed = true;
    hours.present = [];
    const index = catalog.doctors.findIndex((d) => d.id === doctor.id);
    if (index < 0) continue;
    const today = dayKey();
    for (let i = 365; i > 7; i--) {
      const date = offset(-i, today);
      if (
        !hours.days.includes(new Date(date + 'T12:00').getDay()) ||
        hours.blocks.some((b) => !b.time && b.from <= date && b.through >= date)
      )
        continue;
      if ((i + index * 5) % 31 === 0 && !c.visits.some((v) => v.date === date)) {
        hours.blocks.push({
          id: crypto.randomUUID(),
          from: date,
          through: date,
          reason: 'Personal leave',
          half: i % 2 ? 'am' : undefined,
        });
      } else if ((i + index) % 17) hours.present.push(date);
    }
  }
  return changed;
}

type Occupied = Pick<Appointment, 'date' | 'time' | 'state'>;
export function addBlock(
  hours: Schedule,
  block: Omit<Block, 'id'>,
  visits: Occupied[],
  correction = false,
) {
  const { from, through, reason, time, half } = block;
  if (
    !from ||
    !through ||
    through < from ||
    (!correction && from < dayKey()) ||
    offset(0, from) !== from ||
    offset(0, through) !== through ||
    !reason.trim() ||
    reason.trim().length > 100
  )
    throw Error('Choose valid dates and enter a reason.');
  if (
    hours.blocks.some(
      (b) =>
        b.from <= through &&
        from <= b.through &&
        (time ? includesSlot(b, from, time) : !b.time || includesSlot(block, b.from, b.time)),
    )
  )
    throw Error(
      'Leave or a blocked slot already overlaps those dates. Edit the day in Attendance.',
    );
  const conflict = visits.find(
    (a) => !['Cancelled', 'Failed'].includes(a.state) && includesSlot(block, a.date, a.time),
  );
  if (conflict) {
    const when = displayDate(conflict.date) + ' at ' + displayTime(conflict.time);
    if (conflict.state === 'Completed')
      throw Error('A completed visit on ' + when + ' overlaps this leave.');
    throw Error('Reschedule the appointment on ' + when + ' first. It conflicts with this change.');
  }
  if (!time) hours.present = hours.present?.filter((date) => date < from || date > through);
  hours.blocks.push({ id: crypto.randomUUID(), from, through, time, half, reason: reason.trim() });
}

// Editing one date in a longer absence preserves every other date in that range.
export function markDay(hours: Schedule, mark: Mark, visits: Occupied[]) {
  const { date, status, reason } = mark;
  if (!date || offset(0, date) !== date) throw Error('Choose a valid date.');
  if (status === 'present' && date > dayKey())
    throw Error('Attendance cannot be recorded in advance.');
  const next: Schedule = {
    ...hours,
    present: (hours.present ?? []).filter((d) => d !== date),
    blocks: [],
  };
  for (const block of hours.blocks) {
    if (block.time || date < block.from || date > block.through) next.blocks.push(block);
    else {
      if (date > block.from) next.blocks.push({ ...block, through: offset(-1, date) });
      if (date < block.through)
        next.blocks.push({ ...block, id: crypto.randomUUID(), from: offset(1, date) });
    }
  }
  if (status === 'present') next.present!.push(date);
  else if (status !== 'clear')
    addBlock(
      next,
      { from: date, through: date, half: status === 'full' ? undefined : status, reason },
      visits,
      true,
    );
  Object.assign(hours, next);
}
