import { Guard } from '@/components/admin/shell';
import { People } from '@/components/admin/people';
export const metadata = { title: 'Medical records' };
export default function Page() {
  return (
    <Guard right="clinical">
      <People section="records" />
    </Guard>
  );
}
