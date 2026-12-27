import type { PreviewData } from '@/lib/types';

// Swap this service implementation for an API client without changing the UI.
export interface PreviewService { getOverview(): Promise<PreviewData> }
const data: PreviewData = {
  metrics: [
    { label: 'Appointments', value: '128', detail: '12 scheduled today', icon: 'calendar' },
    { label: 'Total patients', value: '2,840', detail: 'Across your practice', icon: 'patients' },
    { label: 'Active doctors', value: '24', detail: '8 available today', icon: 'doctors' },
    { label: 'Revenue', value: '₹48,600', detail: 'For this month', icon: 'revenue' },
  ],
  appointments: [
    { id: '1', patient: 'Aarav Sharma', initials: 'AS', detail: 'General consultation', time: '09:00 AM', doctor: 'Dr. Maya Patel', status: 'confirmed' },
    { id: '2', patient: 'Meera Nair', initials: 'MN', detail: 'Follow-up visit', time: '10:30 AM', doctor: 'Dr. Neil Thomas', status: 'pending' },
    { id: '3', patient: 'Rohan Kapoor', initials: 'RK', detail: 'Cardiology consultation', time: '11:15 AM', doctor: 'Dr. Maya Patel', status: 'completed' },
  ],
  queue: [
    { id: '4', patient: 'Ananya Rao', initials: 'AR', detail: 'General consultation · 09:00 AM', time: '09:00 AM', doctor: 'Dr. Maya Patel', status: 'confirmed' },
    { id: '5', patient: 'Vikram Menon', initials: 'VM', detail: 'Follow-up visit · 10:30 AM', time: '10:30 AM', doctor: 'Dr. Neil Thomas', status: 'confirmed' },
    { id: '6', patient: 'Isha Verma', initials: 'IV', detail: 'Health check-up · 11:15 AM', time: '11:15 AM', doctor: 'Dr. Maya Patel', status: 'pending' },
  ],
};
export const previewService: PreviewService = { async getOverview() { return structuredClone(data); } };
