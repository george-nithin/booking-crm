import {
  type AdminAction,
  type AdminService,
  type Dashboard,
  type Right,
  type Settings,
  canMove,
  collision,
  sameSlot,
} from '../admin';
import { dayKey, offset, displayDate, displayTime } from '../patient';
import type { Clinic } from '../doctor';
import { addBlock, markDay, prepareSchedules } from './attendance';
import { patientChart } from '../profiles';
import { transferCare } from './transfers';
import { encounters } from './encounters';
import { clinician, clinicKey, savedClinic } from './clinic-hours';
import { sampleClinic } from './doctor-sample';
import { initialSettings, settings, writeSettings } from './practice';
import { patientDirectory } from './patient-service';
import { prepareReports } from '../reports';
import { reportStore } from './report-store';

type Directory = ReturnType<typeof patientDirectory>;
const uid = () => crypto.randomUUID().slice(0, 8).toUpperCase();
const access: Record<AdminAction['type'], Right> = {
  create: 'schedule',
  move: 'schedule',
  cancel: 'schedule',
  profile: 'people',
  record: 'clinical',
  doctor: 'catalog',
  mark: 'catalog',
  transfer: 'clinical',
  leave: 'catalog',
  removeLeave: 'catalog',
  category: 'catalog',
  offer: 'catalog',
  policy: 'settings',
  member: 'settings',
  role: 'settings',
  settle: 'billing',
  refund: 'billing',
};
function actor(conf: Settings) {
  const role = sessionStorage.getItem('careline.role');
  if (role && role !== 'staff' && role !== 'admin') return;
  const id = role === 'staff' ? sessionStorage.getItem('careline.staff') : 'owner';
  return conf.team.find((m) => m.id === id && !m.disabled);
}

// Seed only when the admin demo first opens. Keep mock patients in the shared directory.
function seed(c: Clinic, dir: Directory, config: Settings) {
  const patients = c.people.filter((p) => !p.id.startsWith('CLP-'));
  const people = patients.map(
    (p, i) =>
      dir.entries.find((e) => e.id === p.id)?.data ??
      dir.add(p.id, {
        name: p.name,
        email: 'client' + (i + 1) + '@example.test',
        phone: '',
        dob: '',
      }),
  );
  const times = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
  for (let day = 0; day < 12; day++) {
    const date = offset(day);
    const doctors = config.catalog.doctors.filter(
      (d) => d.id !== 'rao' && !d.daysOff.includes(new Date(date + 'T12:00').getDay()),
    );
    times.forEach((time, i) => {
      if ((day + i * 2) % 5 > 2 || (!day && i < 3)) return;
      const doctor = doctors[(i + day) % doctors.length];
      const service = config.catalog.offers.find((o) => o.doctorIds.includes(doctor.id))!;
      const p = people[(day * 3 + i) % people.length];
      if (
        !p ||
        dir.entries.some((e) =>
          e.data.bookings.some(
            (b) =>
              (b.doctorId === doctor.id || e.data === p) &&
              !b.cancelled &&
              b.date === date &&
              b.time === time,
          ),
        )
      )
        return;
      if (
        c.visits.some(
          (v) =>
            v.patientId === p.directoryId &&
            v.date === date &&
            v.time.slice(0, 2) === time.slice(0, 2) &&
            v.state !== 'Cancelled',
        )
      )
        return;
      p.bookings.push({
        id: 'BK-' + uid(),
        created: dayKey(),
        date,
        time,
        doctorId: doctor.id,
        offerId: service.id,
        amount: service.price,
        payment: 'paid',
        method: 'Mock UPI',
      });
      config.logs.unshift({
        id: uid(),
        actor: 'Careline',
        at: new Date().toISOString(),
        action: 'Appointment booked',
        detail: doctor.name + ' · ' + displayDate(date) + ' · ' + displayTime(time),
        recipient: p.profile.name,
      });
    });
  }
  const first = people[0];
  if (first)
    first.bookings.push({
      id: 'BK-' + uid(),
      created: offset(-1),
      cancelled: dayKey(),
      date: offset(3),
      time: '16:00',
      doctorId: 'iyer',
      offerId: 'general',
      amount: 600,
      payment: 'paid',
      method: 'Mock card',
      refund: 'Requested',
    });
  config.logs.push({
    id: uid(),
    actor: 'Careline',
    at: new Date().toISOString(),
    action: 'Clinic opened',
    detail: 'Demo schedule created',
  });
  dir.commit();
  writeSettings(config);
}
function snapshot(config: Settings, c: Clinic, dir: Directory): Dashboard {
  const me = actor(config);
  if (!me) throw Error('Select an active staff account.');
  const grants = config.roles.find((r) => r.id === me.roleId)?.rights ?? [];
  return {
    ...config,
    ...encounters(config, c, dir),
    access: grants,
    me,
    hours: c.schedule,
  };
}
function scoped(data: Dashboard) {
  const has = (right: Right) => data.access.includes(right);
  if (!has('settings')) {
    data.team = [data.me];
    data.roles = data.roles.filter((r) => r.id === data.me.roleId);
    data.logs = data.logs.filter(
      (l) =>
        l.recipient &&
        has('schedule') &&
        ['Appointment booked', 'Appointment moved', 'Appointment cancelled'].includes(l.action),
    );
  }
  if (!has('clinical')) {
    data.records = [];
    data.conditions = [];
    data.transfers = [];
  }
  if (!has('billing')) {
    data.payments = [];
    data.passes = [];
  }
  if(!has('catalog')){
    // Calendar staff need the occupied hours, without private leave reasons or attendance totals.
    for(const hours of [data.hours,...Object.values(data.schedules??{})]){
      delete hours.present;
      hours.blocks=hours.blocks.map(b=>({...b,reason:''}));
    }
    delete data.doctorBlocks;
  }
  if (!has('people'))
    data.patients = data.patients.map((p) => ({
      ...p,
      profile: { name: p.name, email: '', phone: '', dob: '' },
    }));
  return data;
}
function readWorkspace() {
  const conf = settings() ?? initialSettings();
  if (!actor(conf)) return null;
  const dir = patientDirectory();
  const c = savedClinic() ?? sampleClinic();
  if (prepareSchedules(c, conf) || !savedClinic())
    localStorage.setItem(clinicKey, JSON.stringify(c));
  if (!settings()) seed(c, dir, conf);
  return { dir, c, conf, data: snapshot(conf, c, dir) };
}
function put<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) list.push({ ...item, id: item.id || uid() });
  else list[i] = item;
}
function unique(list: { id: string; name: string }[], item: { id: string; name: string }) {
  if (
    !item.name.trim() ||
    list.some(
      (x) => x.id !== item.id && x.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
    )
  )
    throw Error('Enter a unique name.');
}
function locate<T extends { id: string }>(items: T[], id: string) {
  const found = items.find((item) => item.id === id);
  if (!found) throw Error('The item is no longer available.');
  return found;
}
function edit(
  ws: NonNullable<ReturnType<typeof readWorkspace>>,
  cmd: AdminAction,
  recordId?: string,
) {
  const { data, c, dir, conf } = ws;
  if (!data.access.includes(access[cmd.type])) throw Error('Your role cannot make this change.');
  const { doctors, offers } = conf.catalog;
  function register(id: string) {
    const p = locate(data.patients, id);
    return dir.entries.find((e) => e.id === id)?.data ?? dir.add(id, p.profile);
  }
  function log(action: string, detail: string, recipient?: string) {
    conf.logs.unshift({
      id: uid(),
      at: new Date().toISOString(),
      actor: data.me.name,
      action,
      detail,
      recipient,
    });
  }
  function bookMessage(
    patientId: string,
    doctorId: string,
    date: string,
    time: string,
    action: string,
  ) {
    log(
      action,
      locate(doctors, doctorId).name + ' · ' + displayDate(date) + ' · ' + displayTime(time),
      locate(data.patients, patientId).name,
    );
  }
  switch (cmd.type) {
    case 'create': {
      const issue = collision(data, { ...cmd, id: '' }, cmd.to);
      if (issue) throw Error(issue);
      register(cmd.patientId);
      if (cmd.paid && !data.access.includes('billing')) throw Error('Payment permission required.');
      dir.transact(cmd.patientId, {
        type: 'book',
        selection: { offerId: cmd.offerId, ...cmd.to },
        outcome: cmd.paid ? 'paid' : 'pending',
        method: cmd.paid ? 'Mock card' : 'Pay at clinic',
      });
      bookMessage(cmd.patientId, cmd.to.doctorId, cmd.to.date, cmd.to.time, 'Appointment booked');
      break;
    }
    case 'move':
    case 'cancel': {
      const a = locate(data.appointments, cmd.id);
      if (!canMove(a)) throw Error('Only future appointments that have not checked in can change.');
      if (cmd.type === 'move') {
        if (!sameSlot(a, cmd.from)) throw Error('The booking changed. Refresh the calendar.');
        const issue = collision(data, a, cmd.to);
        if (issue) throw Error(issue);
        if (a.manual)
          Object.assign(locate(c.visits, a.id), { date: cmd.to.date, time: cmd.to.time });
        else {
          const p = register(a.patientId);
          Object.assign(locate(p.bookings, a.id), cmd.to);
          p.read = false;
        }
        bookMessage(a.patientId, cmd.to.doctorId, cmd.to.date, cmd.to.time, 'Appointment moved');
      } else {
        if (a.manual) locate(c.visits, a.id).state = 'Cancelled';
        else dir.transact(a.patientId, { type: 'cancel', id: a.id });
        bookMessage(a.patientId, a.doctorId, a.date, a.time, 'Appointment cancelled');
      }
      break;
    }
    case 'settle':
    case 'refund': {
      const payment = locate(data.payments, cmd.id);
      const p = register(payment.patientId);
      if (cmd.type === 'settle') {
        dir.transact(payment.patientId, { type: 'settle', id: cmd.id });
        log('Payment received', cmd.id, p.profile.name);
      } else {
        const b = locate(p.bookings, cmd.id);
        if (!b.refund || b.payment !== 'paid') throw Error('No pending refund for this payment.');
        b.refund = 'Refunded';
        b.payment = 'refunded';
        p.read = false;
        log('Refund issued', cmd.id, p.profile.name);
      }
      break;
    }
    case 'profile': {
      const { id } = cmd;
      const profile = { ...cmd.profile, email: cmd.profile.email.toLowerCase() };
      if (
        !profile.name.trim() ||
        !profile.email ||
        data.patients.some(
          (p) => p.id !== id && p.profile.email.toLowerCase() === profile.email.toLowerCase(),
        )
      )
        throw Error('Enter a name and a unique email.');
      if (!id) dir.add('PT-' + uid(), profile);
      else {
        register(id).profile = profile;
        const row = c.people.find((p) => p.id === id);
        if (row) row.name = profile.name;
      }
      log(id ? 'Patient updated' : 'Patient added', profile.name);
      break;
    }
    case 'record': {
      const patient = locate(data.patients, cmd.patientId);
      if (!cmd.title.trim()) throw Error('Enter a record title.');
      if (!cmd.body.trim() && !cmd.files.length)
        throw Error('Add record details or attach a report.');
      conf.records.unshift({
        id: recordId ?? uid(),
        reports: cmd.files.map(({ name, size, type }) => ({ name, size, type })),
        patientId: patient.id,
        title: cmd.title,
        body: cmd.body,
        author: data.me.name,
        date: dayKey(),
      });
      log('Record added', patient.id);
      break;
    }
    case 'transfer': {
      if (!data.access.includes('schedule') || !data.access.includes('people'))
        throw Error('Scheduling and patient access required.');
      const chart = patientChart(data, cmd.handoff.patientId, true);
      log('Care transferred', transferCare(c, dir, chart, cmd.handoff));
      break;
    }
    case 'mark':
    case 'leave':
    case 'removeLeave': {
      const d = locate(doctors, cmd.doctorId);
      const hours = d.id === clinician.id ? c.schedule : c.schedules![d.id];
      const blocks = hours.blocks;
      const visits = data.appointments.filter((a) => a.doctorId === d.id);
      if (cmd.type === 'mark') {
        markDay(hours, cmd.mark, visits);
        log(
          'Attendance updated',
          d.name + ' · ' + displayDate(cmd.mark.date) + ' · ' + cmd.mark.status,
        );
      } else if (cmd.type === 'leave') {
        const { from, through, half, reason } = cmd;
        addBlock(hours, { from, through, half, reason }, visits);
        log('Leave added', d.name + ' · ' + displayDate(from) + ' – ' + displayDate(through));
      } else {
        const block = locate(blocks, cmd.blockId);
        if (block.time || block.through < dayKey())
          throw Error('Only current or upcoming leave can be removed.');
        blocks.splice(blocks.indexOf(block), 1);
        log('Leave removed', d.name + ' · ' + displayDate(block.from));
      }
      break;
    }
    case 'doctor': {
      const d = cmd.doctor;
      unique(doctors, d);
      if (!d.specialty.trim() || !d.languages.length || !d.bio.trim() || d.daysOff.length === 7)
        throw Error('Add a specialty, language, biography and clinic days.');
      const future = data.appointments.filter(
        (a) => a.doctorId === d.id && !['Completed', 'Cancelled', 'Failed'].includes(a.state),
      );
      const schedule = d.id === clinician.id ? c.schedule : c.schedules?.[d.id];
      if (
        future.some(
          (a) =>
            d.inactive ||
            (!a.manual && !cmd.offers.includes(a.offerId)) ||
            (schedule?.days.includes(new Date(a.date + 'T12:00').getDay()) &&
              d.daysOff.includes(new Date(a.date + 'T12:00').getDay())),
        )
      )
        throw Error('Reschedule affected appointments before changing availability or services.');
      if (d.inactive && data.patients.some((p) => p.ownerId === d.id))
        throw Error('Transfer assigned patients before deactivating this doctor.');
      const id = d.id || uid();
      for (const o of offers) {
        const assigned = cmd.offers.includes(o.id)
          ? [...new Set([...o.doctorIds,id])] : o.doctorIds.filter(x=>x!==id);
        if (
          !o.inactive &&
          !assigned.some((x) => (x === id ? !d.inactive : !locate(doctors, x).inactive))
        )
          throw Error('Assign another active doctor to ' + o.name + ' first.');
        o.doctorIds = assigned;
      }
      if (d.id) put(doctors, d);
      else doctors.push({ ...d, id });
      if (d.id === clinician.id) c.doctor = d;
      if (schedule) schedule.days = [0, 1, 2, 3, 4, 5, 6].filter((i) => !d.daysOff.includes(i));
      prepareSchedules(c, conf);
      log(d.id ? 'Doctor updated' : 'Doctor added', d.name);
      break;
    }
    case 'category':
      unique(conf.categories, cmd.category);
      put(conf.categories, cmd.category);
      log('Category saved', cmd.category.name);
      break;
    case 'offer': {
      const o = cmd.offer;
      unique(offers, o);
      if (
        !o.includes.length ||
        !o.doctorIds.some((id) => !locate(doctors, id).inactive) ||
        !o.description.trim()
      )
        throw Error('Provide details and at least one active doctor.');
      if (
        data.appointments.some(
          (a) =>
            !a.manual &&
            a.offerId === o.id &&
            canMove(a) &&
            (o.inactive || !o.doctorIds.includes(a.doctorId)),
        )
      )
        throw Error('Existing appointments need this service and doctor.');
      const original = offers.find((x) => x.id === o.id);
      if (
        data.passes.some((p) => p.offerId === o.id) &&
        (o.inactive || o.visits !== original?.visits)
      )
        throw Error('Keep purchased packages active with the original visit count.');
      put(offers, o);
      log(o.visits > 1 ? 'Package saved' : 'Service saved', o.name);
      break;
    }
    case 'policy':
      if (
        !Number.isInteger(cmd.policy.notice) ||
        cmd.policy.notice < 0 ||
        cmd.policy.notice > 168 ||
        !Number.isInteger(cmd.policy.days) ||
        cmd.policy.days < 1 ||
        cmd.policy.days > 30
      )
        throw Error('Enter valid days and hours.');
      conf.policy = cmd.policy;
      log(
        'Policy updated',
        cmd.policy.notice + ' hours’ notice · ' + cmd.policy.days + ' days to refund',
      );
      break;
    case 'member':
      if (
        cmd.member.id === 'owner' ||
        cmd.member.roleId === 'admin' ||
        conf.team.some(
          (m) => m.id !== cmd.member.id && m.email.toLowerCase() === cmd.member.email.toLowerCase(),
        )
      )
        throw Error('Choose a unique staff email and a staff role.');
      locate(conf.roles, cmd.member.roleId);
      put(conf.team, cmd.member);
      log('Staff account saved', cmd.member.name);
      break;
    case 'role':
      if (!cmd.role.rights.length) throw Error('Select at least one permission.');
      if (cmd.role.id === 'admin' || cmd.role.rights.includes('settings'))
        throw Error('Settings are reserved for the administrator.');
      unique(conf.roles, cmd.role);
      put(conf.roles, cmd.role);
      log('Permissions saved', cmd.role.name);
      break;
  }
  if (['create', 'move', 'cancel', 'settle', 'refund', 'profile', 'transfer'].includes(cmd.type))
    dir.commit();
  if (
    ['move', 'cancel', 'profile', 'doctor', 'leave', 'removeLeave', 'mark', 'transfer'].includes(
      cmd.type,
    )
  )
    localStorage.setItem(clinicKey, JSON.stringify(c));
  writeSettings(conf);
}
export const adminService: AdminService = {
  async load() {
    const ws = readWorkspace();
    return ws ? scoped(ws.data) : null;
  },
  async change(action) {
    const ws = readWorkspace();
    if (!ws) throw Error('Access denied.');
    if (action.type === 'record' && action.files.length) {
      if (!ws.data.access.includes('clinical')) throw Error('Access denied.');
      const files = await prepareReports(action.files);
      const id = crypto.randomUUID();
      await reportStore.save(id, files);
      try {
        // Recheck access and apply the record to the latest snapshot after the file write.
        const latest = readWorkspace();
        if (!latest || latest.data.me.id !== ws.data.me.id)
          throw Error('Account changed. Reopen the record form.');
        edit(latest, { ...action, files }, id);
      } catch (error) {
        await reportStore.remove(id);
        throw error;
      }
    } else edit(ws, action);
    return scoped(readWorkspace()!.data);
  },
  async reports(recordId) {
    const ws = readWorkspace();
    if (
      !ws?.data.access.includes('clinical') ||
      !ws.conf.records.some((r) => r.id === recordId && r.reports?.length)
    )
      throw Error('Report access denied.');
    return reportStore.read(recordId);
  },
  switchDemo(id) {
    sessionStorage.setItem('careline.role', id === 'owner' ? 'admin' : 'staff');
    sessionStorage.setItem('careline.staff', id);
  },
};
