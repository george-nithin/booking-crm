import { Guard } from '@/components/admin/shell';
import { People } from '@/components/admin/people';
export const metadata = { title: 'Patients' };
export default function Page() {
  return (
    <Guard right="people">
      <People section="patients" />
    </Guard>
  );
}
