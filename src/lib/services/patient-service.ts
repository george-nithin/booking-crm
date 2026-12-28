import { catalog } from './patient-catalog';
import { logActivity, policy, practiceCatalog, settings } from './practice';
import {
  available,
  clinician,
  readHours,
  savedClinic,
  slotTimes,
  weekdays,
  scheduleFor,
} from './clinic-hours';
import {
  dayKey,
  displayDate,
  displayTime,
  offset,
  status,
  usablePasses,
  type Patient,
  type PatientService,
  type Booking,
  type Profile,
  type Command,
  type Offer,
} from '../patient';

type Account = { data: Patient; verifier: string };
type Store = {
  accounts: Account[];
  active: number | null;
  challenge?: { email: string; code: string; until: number };
};
const key = 'careline.patient.v1';
const demo = 'maya@example.test';
const emailOf = (email: string) => email.trim().toLowerCase();
function emptyPatient(profile: Profile): Patient {
  return { role: 'patient', profile, passes: [], bookings: [], read: true };
}

function openDay(id: string, date: string) {
  return !practiceCatalog()
    .doctors.find((d) => d.id === id)!
    .daysOff.includes(new Date(date + 'T12:00').getDay());
}
function nextOpen(id: string, days: number) {
  let date = offset(days);
  while (!openDay(id, date)) date = offset(1, date);
  return date;
}
function sample() {
  const data = emptyPatient({
    name: 'Maya Sharma',
    email: demo,
    phone: '+91 98765 43210',
    dob: '1995-04-12',
  });
  function visit(
    id: string,
    doctorId: string,
    offerId: string,
    days: number,
    time: string,
  ): Booking {
    const date = nextOpen(doctorId, days);
    return {
      id,
      doctorId,
      offerId,
      date,
      time,
      amount: catalog.offers.find((o) => o.id === offerId)!.price,
      created: offset(Math.min(-1, days - 4)),
      payment: 'paid',
    };
  }
  data.bookings = [
    visit('CL-1048', 'rao', 'cardiology', 1, '10:00'),
    visit('CL-1047', 'menon', 'ortho', 6, '15:00'),
    visit('CL-1046', 'kapoor', 'dermatology', 10, '11:00'),
    visit('CL-1045', 'nair', 'general', -5, '10:00'),
    {
      ...visit('CL-1044', 'iyer', 'general', -3, '09:00'),
      payment: 'refunded',
      cancelled: offset(-4),
      refund: 'Refunded',
    },
    visit('CL-1043', 'iyer', 'wellness', -18, '15:00'),
    visit('CL-1042', 'shah', 'cardiac', -24, '14:00'),
    {
      ...visit('CL-1041', 'nair', 'wellness', -12, '12:00'),
      amount: 0,
      creditId: 'CL-1043',
      payment: 'covered',
    },
  ];
  data.passes = data.bookings
    .filter((b) => ['CL-1043', 'CL-1042'].includes(b.id))
    .map((b) => ({
      id: b.id,
      offerId: b.offerId,
      expires: offset(catalog.offers.find((o) => o.id === b.offerId)!.validity, b.date),
      priorVisits: 0,
    }));
  data.read = false;
  return data;
}
function save(db: Store) {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    throw Error('Allow site storage to save your demo changes.');
  }
}
function read(): Store {
  const raw = localStorage.getItem(key);
  if (raw) {
    const db: Store = JSON.parse(raw);
    const visits = savedClinic()?.visits.filter((v) => v.portal) ?? [];
    // Reconcile expired holds and refunds on read, without a background job.
    const refundDays = policy().days;
    for (const account of db.accounts) {
      for (const b of account.data.bookings) {
        const stage = visits.find(
          (v) => v.id === b.id && v.date === b.date && v.time === b.time,
        )?.state;
        b.visitStage =
          stage === 'Waiting' || stage === 'In consultation' || stage === 'Completed'
            ? stage
            : undefined;
        if (b.payment === 'pending' && new Date(b.date + 'T' + b.time).getTime() <= Date.now()) {
          b.payment = 'void';
          b.cancelled = b.date;
        }
        if (!b.cancelled || !b.refund || b.refund === 'Refunded') continue;
        if (offset(refundDays, b.cancelled) <= dayKey()) {
          b.refund = 'Refunded';
          b.payment = 'refunded';
        } else if (b.cancelled < dayKey()) b.refund = 'Processing';
      }
    }
    return db;
  }
  const db = { accounts: [{ data: sample(), verifier: '' }], active: 0 };
  save(db);
  return db;
}
function current(db: Store) {
  return db.active === null ? null : (db.accounts[db.active]?.data ?? null);
}
function requirePatient(db: Store) {
  const patient = current(db);
  if (patient?.role !== 'patient') throw Error('Sign in as a patient to continue.');
  return patient;
}
// Only project the clinician's own appointment fields into the doctor demo.
export function portalAppointments() {
  return read().accounts.flatMap(({ data }, index) =>
    data.bookings
      .filter((b) => b.doctorId === clinician.id && b.payment !== 'failed')
      .map((b) => ({
        id: b.id,
        date: b.date,
        time: b.time,
        patientId: data.directoryId ?? 'CLP-' + (index + 1),
        name: data.profile.name,
        kind: offerFor(b.offerId).name,
        cancelled: !!b.cancelled,
        pending: b.payment === 'pending',
      })),
  );
}
function slotsFor(db: Store, id: string, date: string) {
  const doctor = practiceCatalog().doctors.find((d) => d.id === id && !d.inactive);
  if (!doctor) return [];
  const hours = scheduleFor(doctor, readHours(), settings()?.doctorBlocks);
  const occupied =
    id === clinician.id
      ? savedClinic()?.visits.filter((v) => !v.portal && v.date === date && v.state !== 'Cancelled')
      : [];
  if (date < dayKey() || date > offset(90)) return [];
  const booked = db.accounts
    .flatMap((a) => a.data.bookings)
    .filter((b) => !b.cancelled && b.date === date && b.payment !== 'failed');
  return slotTimes.map((time) => ({
    id: time,
    label: displayTime(time),
    available:
      available(hours, date, time) &&
      !occupied?.some((v) => v.time.slice(0, 2) === time.slice(0, 2)) &&
      new Date(date + 'T' + time).getTime() > Date.now() &&
      !booked.some(
        (b) => b.time === time && (b.doctorId === id || current(db)?.bookings.includes(b)),
      ),
  }));
}
function checkSlot(db: Store, doctor: string, date: string, time: string) {
  if (!slotsFor(db, doctor, date).some((s) => s.id === time && s.available))
    throw Error('That time is unavailable. Choose another slot.');
}
function offerFor(id: string) {
  const offer = practiceCatalog().offers.find((o) => o.id === id);
  if (!offer) throw Error('Select a service or package.');
  return offer;
}
function activate(p: Patient, b: Booking, offer: Offer) {
  if (offer.visits > 1 && b.payment === 'paid')
    p.passes.unshift({
      id: b.id,
      offerId: offer.id,
      expires: offset(offer.validity, b.date),
      priorVisits: 0,
    });
}
function changeBooking(
  db: Store,
  p: Patient,
  request: Exclude<Command, { type: 'read' | 'update' }>,
) {
  if (request.type === 'book') {
    const s = request.selection;
    const offer = offerFor(s.offerId);
    if (offer.inactive || !offer.doctorIds.includes(s.doctorId))
      throw Error('Choose a doctor who offers this service.');
    checkSlot(db, s.doctorId, s.date, s.time);
    if (
      s.creditId &&
      !usablePasses(p, practiceCatalog().offers).some(
        (pass) => pass.id === s.creditId && pass.offerId === s.offerId && pass.expires >= s.date,
      )
    )
      throw Error('This package is unavailable for that appointment.');
    const id = 'CL-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const b: Booking = {
      ...s,
      id,
      created: dayKey(),
      amount: s.creditId ? 0 : offer.price,
      payment: s.creditId ? 'covered' : request.outcome,
      method: s.creditId ? 'Package credit' : request.method,
    };
    p.bookings.unshift(b);
    activate(p, b, offer);
    return id;
  }
  const b = p.bookings.find((item) => item.id === request.id);
  if (!b) throw Error('No matching booking.');
  if (b.visitStage)
    throw Error('This visit has already been checked in. Contact the clinic for changes.');
  if (status(b) !== 'confirmed' && status(b) !== 'pending')
    throw Error('This appointment can no longer be changed.');
  if (request.type === 'settle') {
    if (b.payment !== 'pending' || new Date(b.date + 'T' + b.time).getTime() <= Date.now())
      throw Error('Payment cannot be completed. Cancel this request and rebook.');
    b.payment = 'paid';
    activate(p, b, offerFor(b.offerId));
  } else if (request.type === 'move') {
    if (b.payment === 'pending') throw Error('Complete your payment first.');
    checkSlot(db, b.doctorId, request.date, request.time);
    const pass = p.passes.find((pass) => pass.id === (b.creditId || b.id));
    if (pass && pass.expires < request.date)
      throw Error('Select a day before your package expires.');
    b.date = request.date;
    b.time = request.time;
  } else {
    if (
      b.payment !== 'pending' &&
      Date.parse(b.date + 'T' + b.time) - Date.now() < policy().notice * 3600000
    )
      throw Error('The cancellation deadline has passed. Contact the clinic.');
    if (p.bookings.some((other) => other.creditId === b.id && !other.cancelled))
      throw Error(
        'This package has other visits. Cancel future visits first. A partially used package cannot be refunded.',
      );
    b.cancelled = dayKey();
    if (b.payment === 'paid') b.refund = 'Requested';
    if (b.payment === 'pending') b.payment = 'void';
    p.passes = p.passes.filter((pass) => pass.id !== b.id);
  }
  p.bookings = [b, ...p.bookings.filter((other) => other.id !== b.id)];
  return b.id;
}

// Shared mock unit of work. Staff only receive patient data, never credential verifiers.
export function patientDirectory() {
  const db = read();
  const entries = db.accounts.map(({ data }, index) => ({
    id: data.directoryId ?? 'CLP-' + (index + 1),
    data,
  }));
  function add(id: string, profile: Profile) {
    const data: Patient = { ...emptyPatient(profile), directoryId: id };
    db.accounts.push({ data, verifier: '' });
    entries.push({ id, data });
    return data;
  }
  function transact(id: string, request: Exclude<Command, { type: 'read' | 'update' }>) {
    const index = entries.findIndex((e) => e.id === id);
    if (index < 0) throw Error('Choose a patient.');
    const patient = entries[index].data;
    const bookingId = changeBooking({ ...db, active: index }, patient, request);
    patient.read = false;
    return bookingId;
  }
  return { entries, add, transact, commit: () => save(db) };
}

// Browser-only demonstration. No real credentials, medical records or payment details.
async function verifier(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return derive(password, salt);
}
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 },
    material,
    256,
  );
  return (
    btoa(String.fromCharCode(...salt)) + '.' + btoa(String.fromCharCode(...new Uint8Array(bits)))
  );
}
export const patientService: PatientService = {
  async catalog() {
    const copy = structuredClone(practiceCatalog());
    copy.cancellation = policy();
    for (const offer of copy.offers) {
      offer.doctorIds = offer.doctorIds.filter((id) =>
        copy.doctors.some((d) => d.id === id && !d.inactive),
      );
      if (!offer.doctorIds.length) offer.inactive = true;
    }
    const hours = readHours();
    copy.doctors.find((d) => d.id === clinician.id)!.daysOff = weekdays
      .map((_, i) => i)
      .filter((i) => !hours.days.includes(i));
    return copy;
  },
  async current() {
    return current(read());
  },
  async resetCode(email) {
    const db = read();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!db.accounts.some((a) => a.data.profile.email === emailOf(email)))
      throw Error('No demo account uses that email.');
    db.challenge = { code, email: emailOf(email), until: Date.now() + 600000 };
    save(db);
    return code;
  },
  async authenticate(request) {
    const db = read();
    if (request.type === 'logout') db.active = null;
    else if (request.type === 'demo') db.active = 0;
    else {
      const email = emailOf(request.email);
      const index = db.accounts.findIndex((a) => a.data.profile.email === email);
      if (request.type === 'signup') {
        if (index >= 0) throw Error('This email is already registered. Sign in instead.');
        db.active =
          db.accounts.push({
            data: emptyPatient({ name: request.name!.trim(), email, dob: '', phone: '' }),
            verifier: await verifier(request.password),
          }) - 1;
      } else if (request.type === 'reset') {
        if (
          index < 0 ||
          !db.challenge ||
          db.challenge.email !== email ||
          db.challenge.code !== request.code ||
          db.challenge.until < Date.now()
        )
          throw Error('Invalid or expired code. Request another code.');
        db.accounts[index].verifier = await verifier(request.password);
        delete db.challenge;
        db.active = null;
      } else {
        const saved = db.accounts[index]?.verifier;
        if (
          !saved ||
          (await derive(
            request.password,
            Uint8Array.from(atob(saved.split('.')[0]), (c) => c.charCodeAt(0)),
          )) !== saved
        )
          throw Error('Check your email and password, or open the demo account.');
        db.active = index;
      }
    }
    save(db);
    sessionStorage.setItem('careline.role', db.active === null ? 'signed-out' : 'patient');
    return current(db);
  },
  async availability(doctorId, date) {
    const db = read();
    requirePatient(db);
    const slots = slotsFor(db, doctorId, date);
    const alternatives = [];
    if (!slots.some((s) => s.available)) {
      for (let i = 1; i <= 7 && alternatives.length < 3; i++) {
        const next = offset(i, date);
        const available = slotsFor(db, doctorId, next).find((s) => s.available);
        if (available) alternatives.push({ date: next, time: available.id });
      }
    }
    return { slots, alternatives };
  },
  async submit(request) {
    const db = read();
    const patient = requirePatient(db);
    let bookingId: string | undefined;
    if (request.type === 'update') {
      const email = emailOf(request.profile.email);
      if (db.accounts.some((a) => a.data !== patient && a.data.profile.email === email))
        throw Error('This email belongs to another account.');
      patient.profile = {
        ...request.profile,
        email,
        name: request.profile.name.trim(),
        phone: request.profile.phone.trim(),
      };
    } else if (request.type === 'read') patient.read = true;
    else {
      bookingId = changeBooking(db, patient, request);
      patient.read = false;
    }
    save(db);
    const booking = patient.bookings.find((b) => b.id === bookingId);
    if (booking && request.type !== 'read' && request.type !== 'update') {
      const action = {
        book: booking.payment === 'failed' ? 'Payment failed' : 'Appointment booked',
        cancel: 'Appointment cancelled',
        move: 'Appointment moved',
        settle: 'Payment received',
      }[request.type];
      logActivity(
        'Patient portal',
        action,
        booking.id + ' · ' + displayDate(booking.date) + ' · ' + displayTime(booking.time),
        patient.profile.name,
      );
    }
    return { patient, bookingId };
  },
};
