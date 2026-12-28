import { dayKey, type Doctor, type Role } from './patient';
import type { PatientChart } from './profiles';

export type VisitState = 'Waiting' | 'Scheduled' | 'In consultation' | 'Completed' | 'Cancelled';
export interface Person {
  ownerId?: string;
  id: string;
  name: string;
  age?: number;
  sex?: string;
  photo?: number;
}
export interface Visit {
  doctorId?: string;
  id: string;
  patientId: string;
  date: string;
  time: string;
  kind: string;
  reason: string;
  state: VisitState;
  note?: string;
  portal?: boolean;
}
export interface CaseFile {
  authorId?: string;
  id: string;
  patientId: string;
  date: string;
  title: string;
  closed: boolean;
}
export interface FollowUp {
  id: string;
  patientId: string;
  date: string;
  task: string;
  done: boolean;
}
export interface Block {
  half?: 'am' | 'pm';
  id: string;
  from: string;
  through: string;
  time?: string;
  reason: string;
}
export interface Schedule {
  present?: string[];
  days: number[];
  times: string[];
  blocks: Block[];
}
export interface Condition {
  id: string;
  patientId: string;
  name: string;
  recorded?: string;
  resolved?: string;
}
export interface Clinic {
  schedules?: Record<string, Schedule>;
  transfers?: Transfer[];
  roster?: Doctor[];
  conditions?: Condition[];
  doctor: Doctor;
  people: Person[];
  visits: Visit[];
  order: string[];
  files: CaseFile[];
  followUps: FollowUp[];
  schedule: Schedule;
}
export type Mark = {
  date: string;
  status: 'present' | 'full' | 'am' | 'pm' | 'clear';
  reason: string;
};
export type Handoff = {
  patientId: string;
  from: string;
  to: string;
  appointments: string[];
  reason: string;
};
export type Transfer = Handoff & { id: string; date: string };
export type Update =
  | { type: 'mark'; mark: Mark }
  | { type: 'transfer'; handoff: Handoff }
  | { type: 'condition'; patientId: string; name: string }
  | { type: 'conditionStatus'; patientId: string; id: string; resolved: boolean }
  | { type: 'order'; order: string[] }
  | { type: 'walk'; patientId: string; name: string; reason: string }
  | { type: 'start' | 'arrive' | 'return'; id: string }
  | { type: 'note'; id: string; note: string; finish: boolean }
  | { type: 'case'; patientId: string; title: string }
  | { type: 'follow'; patientId: string; date: string; task: string }
  | { type: 'toggleCase' | 'toggleFollow' | 'unblock'; id: string }
  | { type: 'block'; block: Omit<Block, 'id'> }
  | { type: 'hours'; days: number[]; times: string[] };
export interface DoctorService {
  switchDoctor(id: string): void;
  role(): Role | null;
  openDemo(): void;
  load(): Promise<Clinic>;
  patient(id: string): Promise<PatientChart>;
  reports(recordId: string): Promise<File[]>;
  change(update: Update): Promise<Clinic>;
}
export function waitingToday(data: Clinic) {
  const today = dayKey();
  return data.visits
    .filter((v) => v.date === today && v.state === 'Waiting')
    .sort((a, b) => data.order.indexOf(a.id) - data.order.indexOf(b.id));
}
export function sequence(a: Pick<Visit, 'date' | 'time'>, b: Pick<Visit, 'date' | 'time'>) {
  return (a.date + a.time).localeCompare(b.date + b.time);
}
export function person(data: Clinic, id: string) {
  return data.people.find((p) => p.id === id)!;
}
export function details(p: Person) {
  return [p.age !== undefined ? p.age + ' years' : null, p.sex, p.id].filter(Boolean).join(' · ');
}
export const states: VisitState[] = [
  'Waiting',
  'Scheduled',
  'In consultation',
  'Completed',
  'Cancelled',
];
