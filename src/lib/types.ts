export type Status = 'confirmed' | 'pending' | 'completed' | 'cancelled';
export interface AppointmentPreview { id: string; patient: string; initials: string; detail: string; time: string; doctor: string; status: Status }
export interface OverviewMetric { label: string; value: string; detail: string; icon: 'calendar' | 'patients' | 'doctors' | 'revenue' }
export interface PreviewData { metrics: OverviewMetric[]; appointments: AppointmentPreview[]; queue: AppointmentPreview[] }
