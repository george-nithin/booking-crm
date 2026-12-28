import { Guard } from '@/components/admin/shell';
import { SettingsPage } from '@/components/admin/settings';
export const metadata = { title: 'Roles and permissions' };
export default function Page() {
  return (
    <Guard right="settings">
      <SettingsPage section="roles" />
    </Guard>
  );
}
