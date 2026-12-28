import { Guard } from '@/components/admin/shell';
import { Catalogue } from '@/components/admin/catalogue';
export const metadata = { title: 'Services' };
export default function Page() {
  return (
    <Guard right="catalog">
      <Catalogue section="services" />
    </Guard>
  );
}
