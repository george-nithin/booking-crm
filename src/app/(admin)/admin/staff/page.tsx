import { Guard } from '@/components/admin/shell';
import { SettingsPage } from '@/components/admin/settings';
export const metadata = { title: 'Staff' };
export default function Page() {
  return (
    <Guard right="settings">
      <SettingsPage section="staff" />
    </Guard>
  );
}
