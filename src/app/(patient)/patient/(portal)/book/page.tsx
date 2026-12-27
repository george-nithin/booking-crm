import { BookingFlow, type Start } from '@/components/patient/booking';
export const metadata = { title: 'Book appointment' };
export default async function Page({ searchParams }: { searchParams: Promise<Start> }) {
  const start = await searchParams;
  return <BookingFlow key={JSON.stringify(start)} start={start} />;
}
