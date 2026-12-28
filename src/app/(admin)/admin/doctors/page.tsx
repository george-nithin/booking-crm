import { Guard } from '@/components/admin/shell';
import { People } from '@/components/admin/people';
export const metadata = { title: 'Doctors' };
export default function Page() {
  return (
    <Guard right="catalog">
      <People section="doctors" />
    </Guard>
  );
}
