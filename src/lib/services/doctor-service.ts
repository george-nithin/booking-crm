import { type Clinic, type DoctorService, type Update, waitingToday } from '../doctor';
import { dayKey, displayDate, displayTime } from '../patient';
import { transferCare } from './transfers';
import { addBlock, markDay, prepareSchedules } from './attendance';
import {
  available,
  clinician,
  clinicKey,
  includesSlot,
  slotTimes,
  savedClinic,
} from './clinic-hours';
import { sampleClinic, sampleConditions } from './doctor-sample';
import { patientDirectory } from './patient-service';
import { initialSettings, settings, logActivity, practiceCatalog } from './practice';
import { patientChart } from '../profiles';
import { reportStore } from './report-store';
import { encounters } from './encounters';

const uid = () => crypto.randomUUID();
const roleKey = 'careline.role';
function role() {
  const selected = sessionStorage.getItem(roleKey);
  if (selected === 'patient' || selected === 'admin' || selected === 'staff') return selected;
  return !selected || selected === 'doctor' ? 'doctor' : null;
}
const accountKey = 'careline.doctorAccount';
function workspace() {
  if (role() !== 'doctor') throw Error('Open the doctor demo to use this workspace.');
  const saved = savedClinic();
  const c = saved ?? sampleClinic();
  const config = settings() ?? initialSettings();
  const roster = config.catalog.doctors.filter((d) => !d.inactive);
  const doctor = roster.find((d) => d.id === sessionStorage.getItem(accountKey)) ?? roster[0];
  if (!doctor) throw Error('No active doctors.');
  c.conditions ??= sampleConditions();
  if (prepareSchedules(c, config) || !saved) save(c);
  const dir = patientDirectory();
  const practice = encounters(config, c, dir);
  const own = practice.appointments.filter((a) => a.doctorId === doctor.id && a.state !== 'Failed');
  const visits: Clinic['visits'] = own
    .filter((a) => a.state !== 'Pending')
    .map((a) => {
      const prior = c.visits.find((v) => v.id === a.id && a.date === v.date && a.time === v.time);
      if (a.manual) return prior!;
      return {
        id: a.id,
        doctorId: doctor.id,
        patientId: a.patientId,
        date: a.date,
        time: a.time,
        kind: a.kind,
        reason: 'Booked through the patient portal.',
        portal: true,
        state:
          a.state === 'Cancelled'
            ? 'Cancelled'
            : (prior?.state ?? (a.date < dayKey() ? 'Completed' : 'Scheduled')),
        note: prior?.note,
      };
    });
  const owned = new Set(practice.patients.filter((p) => p.ownerId === doctor.id).map((p) => p.id));
  const visible = new Set([...owned, ...visits.map((v) => v.patientId)]);
  const data: Clinic = {
    doctor,
    roster,
    visits,
    order: c.order,
    schedule: doctor.id === clinician.id ? c.schedule : c.schedules![doctor.id],
    people: practice.patients
      .filter((p) => visible.has(p.id))
      .map(({ id, name, age, photo, sex, ownerId }) => ({ id, name, age, photo, sex, ownerId })),
    files: c.files.filter((f) => owned.has(f.patientId)),
    followUps: c.followUps.filter((f) => owned.has(f.patientId)),
    conditions: c.conditions.filter((f) => visible.has(f.patientId)),
  };
  data.order = waitingToday(data).map((v) => v.id);
  return { c, data, dir, practice, own };
}
function save(data: Clinic) {
  try {
    localStorage.setItem(clinicKey, JSON.stringify(data));
  } catch {
    throw Error('Unable to save. Check browser storage and try again.');
  }
  return data;
}
function updateClinic(
  c: Clinic,
  action: Update,
  appointments: ReturnType<typeof workspace>['own'],
) {
  const today = dayKey();
  const id = uid();
  if (
    'patientId' in action &&
    (action.type !== 'walk' || action.patientId) &&
    !c.people.some((p) => p.id === action.patientId)
  )
    throw Error('Select a patient.');
  switch (action.type) {
    case 'condition': {
      const name = action.name.trim();
      const conditions = (c.conditions ??= []);
      if (!name || name.length > 100)
        throw Error('Enter a condition name of up to 100 characters.');
      if (
        conditions.some(
          (item) =>
            item.patientId === action.patientId && item.name.toLowerCase() === name.toLowerCase(),
        )
      )
        throw Error('This condition is already on file.');
      conditions.unshift({ id, patientId: action.patientId, name, recorded: today });
      break;
    }
    case 'conditionStatus': {
      const condition = c.conditions?.find(
        (item) => item.id === action.id && item.patientId === action.patientId,
      );
      if (!condition) throw Error('The condition was not found.');
      condition.resolved = action.resolved ? today : undefined;
      break;
    }
    case 'order': {
      const ids = action.order;
      if (
        ids.length !== c.order.length ||
        new Set(ids).size !== ids.length ||
        !ids.every((i) => c.order.includes(i))
      )
        throw Error('The queue changed. Refresh to see the current order.');
      c.order = ids;
      break;
    }
    case 'walk': {
      const patientId = action.patientId || 'PT-' + id.slice(0, 6).toUpperCase();
      if (!action.reason.trim() || (!action.patientId && !action.name.trim()))
        throw Error('Enter a name and reason for this visit.');
      if (
        c.visits.some(
          (v) =>
            v.patientId === patientId &&
            v.date === today &&
            ['Scheduled', 'Waiting', 'In consultation'].includes(v.state),
        )
      )
        throw Error('This patient already has a visit today. Select it in the queue.');
      if (
        c.schedule.blocks.some(
          (b) => !b.time && includesSlot(b, today, new Date().toTimeString().slice(0, 5)),
        )
      )
        throw Error('This doctor is on leave.');
      if (!action.patientId)
        c.people.push({ id: patientId, name: action.name.trim(), ownerId: c.doctor.id });
      c.visits.push({
        doctorId: c.doctor.id,
        id,
        patientId,
        date: today,
        time: new Date().toTimeString().slice(0, 5),
        state: 'Waiting',
        reason: action.reason.trim(),
        kind: 'Walk-in',
      });
      c.order.push(id);
      break;
    }
    case 'arrive':
    case 'start':
    case 'return':
    case 'note': {
      const v = c.visits.find((v) => v.id === action.id);
      if (!v) throw Error('Appointment missing.');
      if (action.type === 'note') {
        if (v.state !== 'In consultation' && v.state !== 'Completed')
          throw Error('Start the visit before adding notes.');
        if (!action.note.trim()) throw Error('Enter a consultation note.');
        v.note = action.note.trim();
        if (action.finish) v.state = 'Completed';
      } else if (action.type === 'start') {
        if (c.order[0] !== v.id || v.state !== 'Waiting')
          throw Error('This patient is no longer first.');
        if (c.visits.some((x) => x.state === 'In consultation'))
          throw Error('Finish the active consultation first.');
        c.order.shift();
        v.state = 'In consultation';
      } else if (action.type === 'return') {
        if (v.state !== 'In consultation' || v.date !== today)
          throw Error('Only today’s active visit can return to the queue.');
        v.state = 'Waiting';
        c.order.unshift(v.id);
      } else {
        if (v.state !== 'Scheduled' || v.date !== today)
          throw Error('Check in only today’s scheduled patients.');
        v.state = 'Waiting';
        c.order.push(v.id);
      }
      break;
    }
    case 'case':
      if (!action.title.trim()) throw Error('Enter a case title.');
      c.files.unshift({
        authorId: c.doctor.id,
        id,
        date: today,
        patientId: action.patientId,
        title: action.title.trim(),
        closed: false,
      });
      break;
    case 'toggleCase': {
      const file = c.files.find((f) => f.id === action.id);
      if (!file) throw Error('Case missing.');
      file.closed = !file.closed;
      break;
    }
    case 'follow':
      if (action.date < today || !action.task.trim())
        throw Error('Enter a task and choose today or a future date.');
      c.followUps.push({
        id,
        date: action.date,
        patientId: action.patientId,
        task: action.task.trim(),
        done: false,
      });
      break;
    case 'toggleFollow': {
      const task = c.followUps.find((f) => f.id === action.id);
      if (!task) throw Error('Follow-up missing.');
      task.done = !task.done;
      break;
    }
    case 'mark':
      markDay(c.schedule, action.mark, appointments);
      break;
    case 'block': {
      const b = action.block;
      if (
        b.time &&
        (!available(c.schedule, b.from, b.time) ||
          new Date(b.from + 'T' + b.time).getTime() <= Date.now())
      )
        throw Error('Select an open future slot.');
      addBlock(c.schedule, b, appointments);
      break;
    }
    case 'hours': {
      const { days, times } = action;
      if (!days.length || !times.length || !times.every((t) => slotTimes.includes(t)))
        throw Error('Choose at least one day and a time.');
      const next = { ...c.schedule, days, times };
      const conflict = appointments.find(
        (a) =>
          !['Completed', 'Cancelled'].includes(a.state) &&
          available(c.schedule, a.date, a.time.slice(0,2)+':00') &&
          !available(next, a.date, a.time.slice(0,2)+':00'),
      );
      if (conflict)
        throw Error(
          'An appointment on ' +
            displayDate(conflict.date) +
            ' at ' +
            displayTime(conflict.time) +
            ' conflicts with this change.',
        );
      Object.assign(c.schedule, next);
      break;
    }
    case 'unblock':
      c.schedule.blocks = c.schedule.blocks.filter((b) => b.id !== action.id);
      break;
  }
}
export const doctorService: DoctorService = {
  role,
  openDemo() {
    sessionStorage.setItem(roleKey, 'doctor');
  },
  switchDoctor(id) {
    if (role() !== 'doctor' || !practiceCatalog().doctors.some((d) => d.id === id && !d.inactive))
      throw Error('Doctor unavailable.');
    sessionStorage.setItem(accountKey, id);
  },
  async load() {
    return workspace().data;
  },
  async patient(id) {
    const { data, practice } = workspace();
    if (!data.people.some((p) => p.id === id))
      throw Error('Patient outside this doctor’s directory.');
    return patientChart(practice, id, true);
  },
  async reports(recordId) {
    const { data } = workspace();
    const entry = settings()?.records.find((r) => r.id === recordId);
    if (!entry?.reports?.length || !data.people.some((p) => p.id === entry.patientId))
      throw Error('Report access denied.');
    return reportStore.read(recordId);
  },
  async change(action) {
    const { data, c, dir, practice, own } = workspace();
    if (action.type === 'transfer') {
      if (action.handoff.from !== data.doctor.id)
        throw Error('Only the assigned doctor can transfer care.');
      const detail = transferCare(
        c,
        dir,
        patientChart(practice, action.handoff.patientId, true),
        action.handoff,
      );
      dir.commit();
      save(c);
      logActivity(data.doctor.name, 'Care transferred', detail);
      return workspace().data;
    }
    const known = new Set(data.people.map((p) => p.id));
    const waiting = new Set(data.order);
    updateClinic(data, action, own);
    // Existing chart entries are shared objects. Merge additions and only replace this doctor's queue.
    function merge<T extends { id: string }>(all: T[], edited: T[]) {
      const ids = new Set(edited.map((v) => v.id));
      return [...edited, ...all.filter((v) => !ids.has(v.id))];
    }
    c.order = [...c.order.filter((id) => !waiting.has(id)), ...data.order];
    c.visits = merge(c.visits, data.visits);
    c.people.push(...data.people.filter((p) => !known.has(p.id)));
    c.files = merge(c.files, data.files);
    c.followUps = merge(c.followUps, data.followUps);
    c.conditions = merge(c.conditions ?? [], data.conditions ?? []);
    save(c);
    const label: Record<Exclude<Update['type'], 'transfer'>, string> = {
      mark: 'Attendance updated',
      condition: 'Condition recorded',
      conditionStatus: 'Condition status changed',
      order: 'Queue reordered',
      walk: 'Walk-in added',
      arrive: 'Patient checked in',
      start: 'Consultation started',
      return: 'Returned to queue',
      note: 'Consultation updated',
      case: 'Case created',
      toggleCase: 'Case updated',
      follow: 'Follow-up created',
      toggleFollow: 'Follow-up updated',
      hours: 'Availability updated',
      block: 'Time blocked',
      unblock: 'Block removed',
    };
    logActivity(
      data.doctor.name,
      label[action.type],
      'id' in action ? action.id : 'Doctor workspace',
    );
    return data;
  },
};
