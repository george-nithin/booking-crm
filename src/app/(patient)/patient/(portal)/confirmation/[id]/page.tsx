import { BookingDetail } from '@/components/patient/records';
export const metadata = { title: 'Booking result' };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ moved?: string }>;
}) {
  return (
    <BookingDetail
      id={(await params).id}
      confirmation
      moved={(await searchParams).moved === 'yes'}
    />
  );
}
