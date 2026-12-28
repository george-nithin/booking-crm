import { Guard } from '@/components/admin/shell';
import { SettingsPage } from '@/components/admin/settings';
export const metadata = { title: 'Notification history' };
export default function Page() {
  return (
    <Guard>
      <SettingsPage section="notifications" />
    </Guard>
  );
}
