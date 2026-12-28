import { DoctorShell } from '@/components/doctor/shell';
export const metadata = {
  title: { default: 'Doctor workspace | Careline', template: '%s | Careline' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DoctorShell>{children}</DoctorShell>;
}
