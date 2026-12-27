import { ServicePage } from '@/components/patient/catalog';
export const metadata = { title: 'Service details' };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ doctor?: string }>;
}) {
  return <ServicePage id={(await params).id} doctorId={(await searchParams).doctor} />;
}
