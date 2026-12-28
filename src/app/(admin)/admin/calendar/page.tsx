import { Planner } from '@/components/admin/calendar';
export const metadata = { title: 'Booking calendar' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const status = (await searchParams).status === 'Cancelled' ? 'Cancelled' : '';
  return <Planner key={status} initialStatus={status} />;
}
