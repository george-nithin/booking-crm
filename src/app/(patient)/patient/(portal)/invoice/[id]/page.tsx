import { Invoice } from '@/components/patient/records';
export const metadata = { title: 'Invoice' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Invoice id={(await params).id} />;
}
