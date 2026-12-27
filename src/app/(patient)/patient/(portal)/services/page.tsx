import { Services } from '@/components/patient/catalog';
export const metadata = { title: 'Services & packages' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const packages = (await searchParams).tab === 'packages';
  return <Services key={String(packages)} packages={packages} />;
}
