import { AdminShell } from '@/components/admin/shell';
export const metadata = {
  title: { default: 'Clinic overview | Careline', template: '%s | Careline' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
