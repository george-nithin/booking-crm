import { Guard } from '@/components/admin/shell';
import { Catalogue } from '@/components/admin/catalogue';
export const metadata = { title: 'Packages' };
export default function Page() {
  return (
    <Guard right="catalog">
      <Catalogue section="packages" />
    </Guard>
  );
}
