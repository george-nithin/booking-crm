import { Auth } from '@/components/patient/account';
export const metadata = { title: 'Sign in' };
export default function Page() {
  return <Auth mode="login" />;
}
