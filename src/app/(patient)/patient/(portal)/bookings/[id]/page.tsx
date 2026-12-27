import { BookingDetail } from '@/components/patient/records';
export const metadata = { title: 'Booking details' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <BookingDetail id={(await params).id} />;
}
