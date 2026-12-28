export type Role = 'patient' | 'doctor' | 'admin' | 'staff';
export type Payment = 'paid' | 'pending' | 'failed' | 'refunded' | 'covered' | 'void';
export type Refund = 'Requested' | 'Processing' | 'Refunded';
export interface Doctor {
  inactive?: boolean;
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  years: number;
  languages: string[];
  bio: string;
  photo: number;
  daysOff: number[];
}
export type Specialty = 'primary' | 'heart' | 'skin' | 'bones';
export interface Offer {
  categoryId?: string;
  inactive?: boolean;
  id: string;
  name: string;
  specialty: Specialty;
  doctorIds: string[];
  description: string;
  includes: string[];
  minutes: number;
  price: number;
  visits: number;
  validity: number;
}
export interface Booking {
  visitStage?: 'Waiting' | 'In consultation' | 'Completed';
  id: string;
  doctorId: string;
  offerId: string;
  date: string;
  time: string;
  amount: number;
  created: string;
  payment: Payment;
  method?: string;
  cancelled?: string;
  refund?: Refund;
  creditId?: string;
}
export interface PackagePass {
  id: string;
  offerId: string;
  expires: string;
  priorVisits: number;
}
export interface Profile {
  name: string;
  email: string;
  phone: string;
  dob: string;
}
export interface Patient {
  directoryId?: string;
  role: Role;
  profile: Profile;
  bookings: Booking[];
  passes: PackagePass[];
  read: boolean;
}
export interface Catalog {
  cancellation?: { notice: number; days: number };
  doctors: Doctor[];
  offers: Offer[];
  location: string;
}
export interface Slot {
  id: string;
  label: string;
  available: boolean;
}
export interface Selection {
  doctorId: string;
  offerId: string;
  date: string;
  time: string;
  creditId?: string;
}
export type Outcome = 'paid' | 'pending' | 'failed';
export type Command =
  | { type: 'update'; profile: Profile }
  | { type: 'read' }
  | { type: 'book'; selection: Selection; outcome: Outcome; method: string }
  | { type: 'move'; id: string; date: string; time: string }
  | { type: 'cancel' | 'settle'; id: string };
export type Identity =
  | { type: 'login' | 'signup'; email: string; password: string; name?: string }
  | { type: 'reset'; email: string; password: string; code: string }
  | { type: 'demo' }
  | { type: 'logout' };
export interface PatientService {
  catalog(): Promise<Catalog>;
  current(): Promise<Patient | null>;
  authenticate(request: Identity): Promise<Patient | null>;
  resetCode(email: string): Promise<string>;
  submit(request: Command): Promise<{ patient: Patient; bookingId?: string }>;
  availability(
    doctorId: string,
    date: string,
  ): Promise<{ slots: Slot[]; alternatives: { date: string; time: string }[] }>;
}

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export function offset(days: number, from = dayKey()) {
  const date = new Date(from + 'T12:00:00');
  date.setDate(date.getDate() + days);
  return dayKey(date);
}
export function displayDate(date: string, weekday = false) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
    weekday: weekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
export function displayTime(time: string) {
  const [hour, minutes] = time.split(':');
  return (Number(hour) % 12 || 12) + ':' + minutes + (Number(hour) < 12 ? ' AM' : ' PM');
}
export const money = (amount: number) => '₹' + amount.toLocaleString('en-IN');
export function status(b: Booking) {
  if (b.cancelled) return 'cancelled';
  if (b.visitStage) return b.visitStage === 'Completed' ? 'completed' : 'confirmed';
  if (b.payment === 'pending' || b.payment === 'failed') return b.payment;
  return new Date(b.date + 'T' + b.time).getTime() <= Date.now() ? 'completed' : 'confirmed';
}
export function compareDate(a: Booking, b: Booking) {
  return (a.date + a.time).localeCompare(b.date + b.time);
}
export function consumed(pass: PackagePass, patient: Patient) {
  return (
    pass.priorVisits +
    patient.bookings.filter((b) => !b.cancelled && (b.creditId === pass.id || b.id === pass.id))
      .length
  );
}
export function usablePasses(patient: Patient, offers: Offer[]) {
  return patient.passes.filter(
    (p) =>
      p.expires >= dayKey() &&
      consumed(p, patient) < offers.find((o) => o.id === p.offerId)!.visits,
  );
}
