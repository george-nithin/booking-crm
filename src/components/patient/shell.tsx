'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageOpen,
  Stethoscope,
  UserRound,
  WalletCards,
} from 'lucide-react';
import { doctorService } from '@/lib/services/doctor-service';
import { adminService } from '@/lib/services/admin-service';
import { displayDate, status } from '@/lib/patient';
import { Modal } from '../feedback';
import { Avatar, EmptyState } from '../ui';
import { useSession, usePatient, useAction } from './context';
import { Brand, Message } from './shared';

const links = [
  ['Overview', ''],
  ['Find doctors', '/doctors'],
  ['Services & packages', '/services'],
  ['My bookings', '/bookings'],
  ['History', '/history'],
];

function Header() {
  const path = usePathname();
  const { patient, doctor, submit, authenticate } = usePatient();
  const [dialog, setDialog] = useState('');
  const { error, run } = useAction();
  const nav = (
    <nav aria-label="Patient" className="flex flex-col gap-1 lg:flex-row">
      {links.map(([text, url]) => {
        const route = '/patient' + url;
        const current = url ? path.startsWith(route) : path === route;
        return (
          <Link
            key={route}
            href={route}
            onClick={() => setDialog('')}
            className="menu-link"
            aria-current={current ? 'page' : undefined}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
  const initials = patient.profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
  return (
    <header className="border-b border-gray-100 bg-white">
      <div className="portal flex h-16 items-center justify-between gap-2 lg:h-20">
        <div className="flex items-center gap-1">
          <button
            aria-label="Open navigation"
            className="icon-btn lg:hidden"
            onClick={() => setDialog('Menu')}
          >
            <Menu size={20} />
          </button>
          <Brand />
        </div>
        <div className="hidden lg:block">{nav}</div>
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            className="icon-btn relative border border-gray-200"
            aria-label={patient.read ? 'Notifications' : 'Notifications, unread'}
            onClick={() => {
              setDialog('Notifications');
              void run(async () => {
                await submit({ type: 'read' });
              });
            }}
          >
            <Bell size={20} />
            {!patient.read && (
              <span className="absolute top-2 right-3 size-2 rounded-full bg-focus ring-1 ring-white" />
            )}
          </button>
          <button
            aria-label={'Account menu, ' + initials}
            aria-haspopup="dialog"
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full hover:bg-gray-50"
            onClick={() => setDialog('My account')}
          >
            <Avatar initials={initials} />
            <ChevronDown size={16} className="hidden sm:block" />
          </button>
        </div>
        <Modal open={!!dialog} title={dialog || 'Menu'} onClose={() => setDialog('')}>
          <Message error={error} />
          {dialog === 'Notifications' ? (
            <div>
              {patient.bookings.length ? (
                patient.bookings.slice(0, 5).map((b) => (
                  <Link
                    className="row hover:underline"
                    key={b.id}
                    onClick={() => setDialog('')}
                    href={'/patient/bookings/' + b.id}
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {doctor(b.doctorId).name} · {displayDate(b.date)}
                      </p>
                      <p className="muted">
                        {b.refund ? 'Refund ' + b.refund.toLowerCase() : 'Appointment ' + status(b)}
                      </p>
                    </div>
                  </Link>
                ))
              ) : (
                <EmptyState
                  title="No notifications yet"
                  detail="Updates about bookings appear here."
                />
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {dialog === 'Menu' ? (
                nav
              ) : (
                <div className="border-b border-gray-100 pb-4">
                  <p className="font-medium">{patient.profile.name}</p>
                  <p className="muted">{patient.profile.email}</p>
                </div>
              )}
              {[
                { text: 'My profile', url: 'profile', icon: UserRound },
                { text: 'My packages', url: 'packages', icon: PackageOpen },
                { text: 'Refunds', url: 'refunds', icon: WalletCards },
              ].map(({ url, icon: Icon, text }) => (
                <Link
                  key={url}
                  className="menu-link"
                  onClick={() => setDialog('')}
                  href={'/patient/' + url}
                >
                  <Icon size={18} />
                  {text}
                </Link>
              ))}
              <Link
                href="/doctor"
                className="menu-link"
                onClick={() => {
                  doctorService.openDemo();
                  setDialog('');
                }}
              >
                <Stethoscope size={18} />
                Open doctor demo
              </Link>
              <Link
                href="/admin"
                className="menu-link"
                onClick={() => {
                  adminService.switchDemo('owner');
                  setDialog('');
                }}
              >
                <LayoutDashboard size={18} />
                Open admin demo
              </Link>
              <button
                className="menu-link"
                onClick={() => void run(() => authenticate({ type: 'logout' }))}
              >
                <LogOut size={18} />
                Sign out
              </button>
            </div>
          )}
        </Modal>
      </div>
    </header>
  );
}
export function PatientShell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!user) router.replace('/patient/login');
  }, [user, router]);
  if (!user)
    return (
      <p role="status" className="portal py-8">
        Opening sign in…
      </p>
    );
  if (user.role !== 'patient')
    return (
      <main className="portal py-8">
        <h1 className="heading">Patient access required</h1>
        <Link className="inline-link" href="/patient/login">
          Sign in as a patient
        </Link>
      </main>
    );
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:bg-white">
        Skip to content
      </a>
      <Header />
      <main className="portal py-6 sm:py-8 lg:py-10" id="main">
        {children}
      </main>
    </>
  );
}
