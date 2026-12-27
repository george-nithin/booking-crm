import { Auth } from '@/components/patient/account';
export const metadata = { title: 'Reset password' };
export default function Page() {
  return <Auth mode="reset" />;
}
