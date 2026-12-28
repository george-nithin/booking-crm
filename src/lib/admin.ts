import type { Booking, Catalog, Doctor, Offer, Profile, PackagePass } from './patient';
import type {
  Block,
  Condition,
  Person,
  Schedule,
  VisitState,
  Mark,
  Handoff,
  Transfer,
} from './doctor';
import { dayKey, offset } from './patient';
import { slotTimes, available, scheduleFor } from './services/clinic-hours';
import type { Report } from './reports';

export const rights = {
  schedule: 'Manage appointments',
  people: 'Manage patients',
  clinical: 'Medical records',
  catalog: 'Doctors and services',
  billing: 'Payments and refunds',
  settings: 'Policies, staff and logs',
};
export type Right = keyof typeof rights;
export type TeamRole = { id: string; name: string; rights: Right[] };
export type Member = { id: string; name: string; email: string; roleId: string; disabled: boolean };
export type Category = { id: string; name: string };
export type Policy = { notice: number; days: number };
export type Log = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  recipient?: string;
};
export type Entry = {
  reports?: Report[];
  id: string;
  patientId: string;
  title: string;
  body: string;
  date: string;
  author: string;
};
export type Settings = {
  doctorBlocks?: Record<string, Block[]>;
  catalog: Catalog;
  categories: Category[];
  policy: Policy;
  team: Member[];
  roles: TeamRole[];
  logs: Log[];
  records: Entry[];
};
export interface Client extends Person {
  profile: Profile;
}
export interface Appointment extends Pick<
  Booking,
  'id' | 'doctorId' | 'date' | 'time' | 'offerId'
> {
  patientId: string;
  state: VisitState | 'Pending' | 'Failed';
  kind: string;
  manual?: boolean;
  expires?: string;
}
export type Transaction = Booking & { patientId: string };
export interface Dashboard extends Settings {
  schedules?: Record<string, Schedule>;
  transfers: Transfer[];
  conditions: Condition[];
  me: Member;
  access: Right[];
  patients: Client[];
  appointments: Appointment[];
  hours: Schedule;
  payments: Transaction[];
  passes: (PackagePass & { patientId: string; used: number })[];
}
export type Target = { date: string; time: string; doctorId: string };
export type Move = { type: 'move'; id: string; from: Target; to: Target };
export type AdminAction =
  | Move
  | { type: 'create'; patientId: string; offerId: string; to: Target; paid: boolean }
  | { type: 'cancel' | 'settle' | 'refund'; id: string }
  | { type: 'profile'; id: string; profile: Profile }
  | { type: 'record'; patientId: string; title: string; body: string; files: File[] }
  | { type: 'doctor'; doctor: Doctor; offers: string[] }
  | { type: 'mark'; doctorId: string; mark: Mark }
  | { type: 'transfer'; handoff: Handoff }
  | {
      type: 'leave';
      doctorId: string;
      from: string;
      through: string;
      reason: string;
      half?: Block['half'];
    }
  | { type: 'removeLeave'; doctorId: string; blockId: string }
  | { type: 'category'; category: Category }
  | { type: 'offer'; offer: Offer }
  | { type: 'policy'; policy: Policy }
  | { type: 'member'; member: Member }
  | { type: 'role'; role: TeamRole };
export interface AdminService {
  load(): Promise<Dashboard | null>;
  change(action: AdminAction): Promise<Dashboard>;
  reports(recordId: string): Promise<File[]>;
  switchDemo(id: string): void;
}
export function targetOf({ date, time, doctorId }: Target) {
  return { date, time, doctorId };
}
export function canMove(a: Appointment) {
  return (
    (a.state === 'Scheduled' || a.state === 'Pending') &&
    new Date(a.date + 'T' + a.time).getTime() > Date.now()
  );
}
export function sameSlot(a: Target, b: Target) {
  return a.date === b.date && a.doctorId === b.doctorId && a.time === b.time;
}
export function collision(
  data: Dashboard,
  appointment: Pick<Appointment, 'id' | 'offerId' | 'patientId' | 'manual' | 'expires'> & {
    doctorId?: string;
  },
  to: Target,
) {
  const { date, time, doctorId } = to;
  const doctor = data.catalog.doctors.find((d) => d.id === doctorId);
  const offer = data.catalog.offers.find((o) => o.id === appointment.offerId);
  if (!doctor || doctor.inactive) return 'Choose an active doctor.';
  if (!appointment.manual && (!offer || offer.inactive || !offer.doctorIds.includes(doctorId)))
    return 'This doctor does not offer that service.';
  if (appointment.manual && doctorId !== appointment.doctorId)
    return 'Use Transfer patient in the patient profile to change doctors for a clinic visit.';
  if (
    !date ||
    !time ||
    !Number.isFinite(Date.parse(date + 'T' + time)) ||
    Date.parse(date + 'T' + time) <= Date.now()
  )
    return 'Choose a future time.';
  if (date > offset(90) || date < dayKey()) return 'Choose a date within 90 days.';
  if (appointment.expires && date > appointment.expires)
    return 'This package expires before that date.';
  const slot = appointment.manual ? time.slice(0, 2) + ':00' : time;
  if (
    !slotTimes.includes(slot) ||
    !available(scheduleFor(doctor, data.hours, data.doctorBlocks, data.schedules), date, slot)
  )
    return 'This doctor is unavailable then.';
  const conflict = data.appointments.find(
    (a) =>
      a.id !== appointment.id &&
      a.date === date &&
      a.time.slice(0, 2) === slot.slice(0, 2) &&
      !['Cancelled', 'Failed'].includes(a.state) &&
      (a.patientId === appointment.patientId || a.doctorId === doctorId),
  );
  if (conflict)
    return conflict.doctorId === doctorId
      ? 'This doctor already has an appointment at that time.'
      : 'The patient already has another appointment at that time.';
  return '';
}
