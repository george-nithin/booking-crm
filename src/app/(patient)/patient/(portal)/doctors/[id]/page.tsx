import { DoctorPage } from '@/components/patient/catalog';
export const metadata = { title: 'Doctor profile' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <DoctorPage id={(await params).id} />;
}
