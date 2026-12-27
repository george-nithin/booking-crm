import { Auth } from '@/components/patient/account';
export const metadata = { title: 'Create account' };
export default function Page() {
  return <Auth mode="signup" />;
}
