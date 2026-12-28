import type { Clinic, Condition, Person, Visit, VisitState } from '../doctor';
import { dayKey, offset } from '../patient';
import { clinician, defaultHours } from './clinic-hours';

// Also supplies the demo conditions for clinics saved before the chart was introduced.
export function sampleConditions(): Condition[] {
  return [
    { id: 'MC-1', patientId: 'PT-1042', name: 'Hypertension' },
    { id: 'MC-2', patientId: 'PT-1044', name: 'Type 2 diabetes' },
    { id: 'MC-3', patientId: 'CLP-1', name: 'Seasonal allergies' },
  ];
}
export function sampleClinic(): Clinic {
  const profiles: [string, number, string][] = [
    ['Priya Menon', 34, 'Female'],
    ['Arjun Patel', 42, 'Male'],
    ['Lakshmi Iyer', 58, 'Female'],
    ['Rohan Das', 27, 'Male'],
    ['Meera Nair', 29, 'Female'],
    ['Vikram Shah', 64, 'Male'],
    ['Nisha Rao', 47, 'Female'],
    ['Karan Singh', 37, 'Male'],
    ['Anika Bose', 26, 'Female'],
    ['Suresh Kumar', 52, 'Male'],
    ['Leela Thomas', 61, 'Female'],
    ['Dev Kapoor', 30, 'Male'],
  ];
  const people: Person[] = profiles.map(([name, age, sex], photo) => ({
    id: 'PT-' + (1042 + photo),
    name,
    age,
    sex,
    photo,
  }));
  const today = dayKey();
  function visit(
    index: number,
    time: string,
    kind: string,
    reason: string,
    state: VisitState,
    days = 0,
    note?: string,
  ): Visit {
    return {
      id: 'V-' + index + '-' + days,
      patientId: people[index].id,
      date: offset(days, today),
      time,
      kind,
      reason,
      state,
      note,
    };
  }
  const visits: Visit[] = [
    visit(
      0,
      '10:15',
      'Follow-up',
      'Review recent ECG and discuss the home blood pressure log.',
      'Waiting',
    ),
    visit(1, '10:30', 'New consultation', 'First cardiology consultation.', 'Waiting'),
    visit(2, '10:45', 'Report review', 'Review the latest lab report.', 'Waiting'),
    visit(3, '11:00', 'Follow-up', 'Check in after the last appointment.', 'Waiting'),
    visit(4, '11:15', 'New consultation', 'Discuss family health history.', 'Waiting'),
    visit(5, '11:30', 'Routine check-up', 'Annual heart health review.', 'Waiting'),
    visit(6, '15:00', 'Follow-up', 'Review visit summary.', 'Scheduled'),
    visit(7, '16:00', 'New consultation', 'Initial visit.', 'Scheduled'),
    visit(8, '09:15', 'Report review', 'Lab review.', 'Completed', 0, 'Reports reviewed together.'),
    visit(9, '09:30', 'Consultation', 'Annual visit.', 'Completed', 0, 'Annual visit completed.'),
    visit(
      10,
      '09:45',
      'Follow-up',
      'Review previous visit.',
      'Completed',
      0,
      'Previous visit discussed.',
    ),
    visit(11, '13:15', 'Consultation', 'Annual visit.', 'Cancelled'),
    visit(
      0,
      '14:15',
      'Cardiology consultation',
      'Blood pressure review.',
      'Completed',
      -21,
      'Discussed home readings. Patient will bring a blood pressure log and ECG to the next visit.',
    ),
    visit(
      0,
      '10:15',
      'New consultation',
      'First consultation.',
      'Completed',
      -74,
      'Recorded family history and prior reports.',
    ),
    visit(
      2,
      '15:15',
      'Consultation',
      'Report review.',
      'Completed',
      -30,
      'Previous lab report added to the case.',
    ),
    visit(
      3,
      '14:15',
      'Consultation',
      'First appointment.',
      'Completed',
      -7,
      'Discussed visit history.',
    ),
  ];
  return {
    doctor: clinician,
    conditions: sampleConditions(),
    people,
    visits,
    order: visits.filter((v) => v.state === 'Waiting').map((v) => v.id),
    files: [
      {
        id: 'CF-1',
        patientId: people[0].id,
        date: offset(-74),
        title: 'Blood pressure review',
        closed: false,
      },
    ],
    followUps: [
      {
        id: 'FU-1',
        patientId: people[0].id,
        date: today,
        task: 'Review home readings',
        done: false,
      },
      {
        id: 'FU-2',
        patientId: people[2].id,
        date: offset(2),
        task: 'Check for updated reports',
        done: false,
      },
    ],
    schedule: structuredClone(defaultHours),
  };
}
