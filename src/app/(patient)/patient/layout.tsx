import { PatientProvider } from '@/components/patient/context';
export const metadata = {
  title: { default: 'Careline | Patient portal', template: '%s | Careline' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PatientProvider>{children}</PatientProvider>;
}
