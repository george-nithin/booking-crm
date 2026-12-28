import { Guard } from '@/components/admin/shell';
import { Finance } from '@/components/admin/finance';
export const metadata = { title: 'Payments' };
export default async function Page({ searchParams }: { searchParams: Promise<{ find?: string }> }) {
  return (
    <Guard right="billing">
      <Finance section="payments" find={String((await searchParams).find ?? '')} />
    </Guard>
  );
}
