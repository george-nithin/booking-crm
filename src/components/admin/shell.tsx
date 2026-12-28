'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  CreditCard,
  History,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { adminService } from '@/lib/services/admin-service';
import type { AdminAction, Dashboard, Move, Right } from '@/lib/admin';
import { AdminContext, type Notice, useAdmin } from './common';
import { ActionLink, Avatar, Button } from '../ui';
import { Brand } from '../patient/shared';
import { DeskNotice, Modal } from '../feedback';

const links = [
  ['Overview', '', LayoutDashboard],
  ['Calendar', 'calendar', CalendarDays],
  ['People', 'patients', Users],
  ['Catalogue', 'services', ClipboardList],
  ['Billing', 'payments', CreditCard],
  ['Staff & roles', 'staff', ShieldCheck],
  ['Policies', 'policies', SlidersHorizontal],
  ['Audit log', 'audit', History],
] as const;
function Header({ switchTo }: { switchTo: (id: string) => void }) {
  const { data, can } = useAdmin();
  const [menu, setMenu] = useState('');
  const path = usePathname().split('/')[2] || '';
  const active =
    (
      {
        doctors: 'patients',
        records: 'patients',
        categories: 'services',
        packages: 'services',
        purchases: 'payments',
        invoices: 'payments',
        refunds: 'payments',
        roles: 'staff',
      } as Record<string, string>
    )[path] ?? path;
  const people = can('people')
    ? 'patients'
    : can('clinical')
      ? 'records'
      : can('catalog')
        ? 'doctors'
        : null;
  const visible = links.filter(([, slug], i) =>
    i > 4
      ? can('settings')
      : slug === 'patients'
        ? people
        : slug === 'services'
          ? can('catalog')
          : slug === 'payments'
            ? can('billing')
            : true,
  );
  const myRole = data.roles.find((r) => r.id === data.me.roleId)!;
  const close = () => setMenu('');
  function nav(group: 'main' | 'more' | 'all') {
    return visible
      .filter(
        ([, slug]) =>
          group === 'all' || ['staff', 'policies', 'audit'].includes(slug) === (group === 'more'),
      )
      .map(([label, slug, Icon]) => (
        <Link
          key={label}
          onClick={close}
          href={'/admin' + (slug ? '/' + (slug === 'patients' ? people : slug) : '')}
          className="menu-link gap-2 lg:px-3"
          aria-current={active === slug ? 'page' : undefined}
        >
          <Icon size={16} />
          {label}
        </Link>
      ));
  }
  return (
    <header className="border-b border-gray-100 bg-white">
      <div className="portal flex h-16 items-center justify-between gap-2 lg:h-20">
        <div className="flex items-center gap-1">
          <button
            className="icon-btn lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMenu('Menu')}
          >
            <Menu size={20} />
          </button>
          <Brand href="/admin" />
        </div>
        <nav className="hidden items-center lg:flex" aria-label="Administration">
          {nav('main')}
          {can('settings') && (
            <button
              className="menu-link gap-1 px-3"
              aria-current={['staff', 'policies', 'audit'].includes(active) ? 'page' : undefined}
              onClick={() => setMenu('Administration')}
            >
              More <ChevronDown size={16} />
            </button>
          )}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            className="icon-btn border border-gray-200"
            title="Notifications"
            aria-label="Notifications"
            href="/admin/notifications"
          >
            <Bell size={20} />
          </Link>
          <button
            aria-label={
              data.me.name +
              ' account menu ' +
              data.me.name
                .split(' ')
                .map((n) => n[0])
                .join('')
            }
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full hover:bg-gray-50"
            onClick={() => setMenu('Account')}
          >
            <Avatar
              initials={data.me.name
                .split(' ')
                .map((n) => n[0])
                .join('')}
            />
            <ChevronDown size={16} className="hidden sm:block" />
          </button>
        </div>
        <Modal open={!!menu} onClose={close} title={menu || 'Account'}>
          {menu !== 'Account' ? (
            <nav className="space-y-1">{nav(menu === 'Administration' ? 'more' : 'all')}</nav>
          ) : (
            <div className="space-y-4">
              <p className="font-medium">
                {data.me.name} · {myRole.name}
              </p>
              <p className="muted">Switch demo account</p>
              {data.me.id === 'owner' ? (
                data.team
                  .filter((m) => !m.disabled && m.id !== 'owner')
                  .map((m) => (
                    <button
                      className="menu-link"
                      key={m.id}
                      onClick={() => {
                        close();
                        switchTo(m.id);
                      }}
                    >
                      {m.name} · {data.roles.find((r) => r.id === m.roleId)?.name}
                    </button>
                  ))
              ) : (
                <button
                  className="menu-link"
                  onClick={() => {
                    close();
                    switchTo('owner');
                  }}
                >
                  Return to admin demo
                </button>
              )}
              <div className="border-t border-gray-100 pt-2">
                {['doctor', 'patient'].map((role) => (
                  <Link
                    key={role}
                    className="menu-link capitalize"
                    href={'/' + role}
                    onClick={() => sessionStorage.setItem('careline.role', role)}
                  >
                    {role} demo
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Modal>
      </div>
    </header>
  );
}
export function AdminShell({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Dashboard | null>();
  const [failed, setFailed] = useState(false);
  const [notice, notify] = useState<Notice | null>(null);
  const load = useCallback(async () => {
    try {
      setData(await adminService.load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
    function sync(e: StorageEvent) {
      if (!e.key || e.key.startsWith('careline.')) void load();
    }
    window.addEventListener('storage', sync);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', load);
    };
  }, [load]);
  useEffect(() => {
    if (!notice || notice.undo || notice.error) return;
    const t = setTimeout(() => notify(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  function switchTo(id: string) {
    adminService.switchDemo(id);
    window.location.assign('/admin');
  }
  async function send(cmd: AdminAction, text: string, undo?: Move) {
    setData(await adminService.change(cmd));
    notify({ text, undo });
  }
  if (failed)
    return (
      <main className="portal space-y-4 py-10">
        <p role="alert">Unable to open the clinic. Check browser storage.</p>
        <Button onClick={load}>Retry</Button>
      </main>
    );
  if (data === undefined)
    return (
      <p className="portal py-10" role="status">
        Opening Careline…
      </p>
    );
  if (!data)
    return (
      <main className="portal py-10">
        <section className="panel mx-auto max-w-form space-y-4">
          <h1 className="heading">Admin workspace</h1>
          <p>Switch to the administrator account to open this demo.</p>
          <Button variant="dark" onClick={() => switchTo('owner')}>
            Open admin demo
          </Button>
        </section>
      </main>
    );
  const can = (right: Right) => data.access.includes(right);
  return (
    <AdminContext.Provider value={{ data, can, send, notify }}>
      <a className="sr-only focus:not-sr-only focus:bg-white" href="#main">
        Skip to content
      </a>
      <Header switchTo={switchTo} />
      <main className="portal py-6 lg:py-8" id="main">
        {children}
      </main>
      {notice && (
        <DeskNotice
          key={notice.text}
          text={notice.text}
          error={notice.error}
          undo={
            notice.undo
              ? () =>
                  void send(notice.undo!, 'Original appointment restored').catch((e) =>
                    notify({ text: e.message, error: true }),
                  )
              : undefined
          }
          dismiss={() => notify(null)}
        />
      )}
    </AdminContext.Provider>
  );
}
export function Guard({ right, children }: { right?: Right; children: ReactNode }) {
  const { can } = useAdmin();
  if (right && !can(right))
    return (
      <section className="panel space-y-4">
        <h1 className="heading">Access restricted</h1>
        <p>Your staff role does not include this section.</p>
        <ActionLink href="/admin">Clinic overview</ActionLink>
      </section>
    );
  return children;
}
