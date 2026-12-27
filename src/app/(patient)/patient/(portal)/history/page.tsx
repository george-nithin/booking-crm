import { History } from '@/components/patient/records';
export const metadata = { title: 'History' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <History payments={(await searchParams).tab === 'payments'} />;
}
