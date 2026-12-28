import { type Clinic, type DoctorService, type Update, waitingToday } from '../doctor';
import { dayKey, displayDate, displayTime } from '../patient';
import { available, clinicKey, includesSlot, slotTimes, savedClinic } from './clinic-hours';
import { sampleClinic, sampleConditions } from './doctor-sample';
import { patientDirectory, portalAppointments } from './patient-service';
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
function clinic() {
  if (role() !== 'doctor') throw Error('Open the doctor demo to use this workspace.');
  const data = savedClinic() ?? sampleClinic();
  data.conditions ??= sampleConditions();
  data.doctor = practiceCatalog().doctors.find((d) => d.id === data.doctor.id) ?? data.doctor;
  const existing = data.visits;
  data.people = data.people.filter((p) => !p.id.startsWith('CLP-'));
  data.visits = existing.filter((v) => !v.portal);
  const today = dayKey();
  for (const item of portalAppointments()) {
    if (item.pending) continue;
    const { id, patientId, name, kind, date, time } = item;
    if (!data.people.some((p) => p.id === patientId)) data.people.push({ id: patientId, name });
    const prior = existing.find((v) => v.id === id && v.date === date && v.time === time);
    data.visits.push({
      id,
      patientId,
      date,
      time,
      kind,
      reason: 'Booked through the patient portal.',
      portal: true,
      state: item.cancelled
        ? 'Cancelled'
        : (prior?.state ?? (date < today ? 'Completed' : 'Scheduled')),
      note: prior?.note,
    });
  }
  data.order = waitingToday(data).map((v) => v.id);
  return data;
}
function save(data: Clinic) {
  try {
    localStorage.setItem(clinicKey, JSON.stringify(data));
  } catch {
    throw Error('Unable to save. Check browser storage and try again.');
  }
  return data;
}
function updateClinic(c: Clinic, action: Update) {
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
      if (!action.patientId) c.people.push({ id: patientId, name: action.name.trim() });
      c.visits.push({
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
    case 'hours':
    case 'block': {
      const hours = c.schedule;
      let conflict;
      const appointments = portalAppointments().filter(
        (b) => !b.cancelled && new Date(b.date + 'T' + b.time).getTime() > Date.now(),
      );
      if (action.type === 'hours') {
        const { days, times } = action;
        if (!days.length || !times.length || !times.every((t) => slotTimes.includes(t)))
          throw Error('Choose at least one day and a time.');
        const next = { ...hours, days, times };
        conflict = appointments.find(
          (b) => available(hours, b.date, b.time) && !available(next, b.date, b.time),
        );
        c.schedule = next;
      } else {
        const b = action.block;
        if (b.from < today || b.through < b.from || !b.reason.trim())
          throw Error('Choose valid dates and enter a reason.');
        if (
          b.time &&
          (!available(hours, b.from, b.time) ||
            new Date(b.from + 'T' + b.time).getTime() <= Date.now())
        )
          throw Error('Select an open future slot.');
        if (
          hours.blocks.some(
            (item) =>
              item.from <= b.through &&
              item.through >= b.from &&
              (!item.time || !b.time || item.time === b.time),
          )
        )
          throw Error('An existing block overlaps this request.');
        conflict = [
          ...appointments,
          ...c.visits.filter(
            (v) => !v.portal && ['Scheduled', 'Waiting', 'In consultation'].includes(v.state),
          ),
        ].find((v) => includesSlot(b, v.date, v.time));
        hours.blocks.push({ ...b, id });
      }
      if (conflict)
        throw Error(
          'An appointment on ' +
            displayDate(conflict.date) +
            ' at ' +
            displayTime(conflict.time) +
            ' conflicts with this change.',
        );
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
  async load() {
    const data = clinic();
    return localStorage.getItem(clinicKey) ? data : save(data);
  },
  async patient(id) {
    const c = clinic();
    if (!c.people.some((p) => p.id === id)) throw Error('Patient outside this doctor’s directory.');
    const config = settings() ?? initialSettings();
    return patientChart(
      { ...encounters(config, c, patientDirectory()), catalog: config.catalog },
      id,
      true,
    );
  },
  async reports(recordId) {
    const c = clinic();
    const entry = settings()?.records.find((r) => r.id === recordId);
    if (!entry?.reports?.length || !c.people.some((p) => p.id === entry.patientId))
      throw Error('Report access denied.');
    return reportStore.read(recordId);
  },
  async change(action) {
    const data = clinic();
    updateClinic(data, action);
    save(data);
    const label: Record<Update['type'], string> = {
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
