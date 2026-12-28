'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Clock3,
  ListOrdered,
  Menu,
  UsersRound,
} from 'lucide-react';
import { dayKey } from '@/lib/patient';
import { type Clinic, type Update } from '@/lib/doctor';
import { doctorService } from '@/lib/services/doctor-service';
import { adminService } from '@/lib/services/admin-service';
import { Brand, Portrait } from '../patient/shared';
import { ActionLink, Button, SelectField } from '../ui';
import { DeskNotice, Modal } from '../feedback';
import { DeskContext, useDesk, type View, type Notice } from './context';
import { Consultation, FollowUps, RecordView, VisitDetails, WalkIn } from './visits';

function Nav() {
  const path = usePathname();
  const { open } = useDesk();
  return (
    <nav aria-label="Doctor" className="flex flex-col gap-1 lg:flex-row">
      {(
        [
          ['', 'Queue', ListOrdered],
          ['/calendar', 'Calendar', CalendarDays],
          ['/patients', 'Patients', UsersRound],
          ['/availability', 'Availability', Clock3],
        ] as const
      ).map(([url, label, Icon]) => (
        <Link
          href={'/doctor' + url}
          key={url}
          onClick={() => open(null)}
          aria-current={path === '/doctor' + url ? 'page' : undefined}
          className="menu-link"
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
function Header() {
  const { data, open } = useDesk();
  const due = data.followUps.filter((f) => !f.done && f.date <= dayKey()).length;
  return (
    <header className="border-b border-gray-100 bg-white">
      <div className="portal flex h-16 items-center justify-between gap-2 lg:h-20">
        <div className="flex items-center gap-1">
          <button
            aria-label="Open navigation"
            className="icon-btn lg:hidden"
            onClick={() => open({ type: 'nav' })}
          >
            <Menu size={20} />
          </button>
          <Brand href="/doctor" />
        </div>
        <div className="hidden lg:block">
          <Nav />
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            aria-label={'Follow-ups, ' + due + ' due'}
            title="Follow-ups"
            className="icon-btn relative border border-gray-200"
            onClick={() => open({ type: 'followUps' })}
          >
            <Bell size={20} />
            {due > 0 && (
              <span className="absolute top-2 right-3 size-2 rounded-full bg-focus ring-1 ring-white" />
            )}
          </button>
          <button
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full hover:bg-gray-50"
            aria-label={data.doctor.name + ' account menu'}
            onClick={() => open({ type: 'account' })}
          >
            <Portrait person={data.doctor} className="size-10" />
            <span className="hidden text-sm font-semibold xl:block">{data.doctor.name}</span>
            <ChevronDown className="hidden sm:block" size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
function Dialog({ view }: { view: View }) {
  const { data, open } = useDesk();
  const titles = {
    patient: 'Patient record',
    consult: 'Consultation',
    details: 'Appointment',
    walk: 'Add walk-in',
    nav: 'Menu',
    account: 'Doctor account',
    followUps: 'Follow-ups',
  };
  return (
    <Modal
      title={titles[view.type]}
      open
      onClose={() => open(null)}
      wide={view.type === 'patient' || view.type === 'consult'}
    >
      {view.type === 'nav' ? (
        <Nav />
      ) : view.type === 'account' ? (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <Portrait person={data.doctor} />
            <div>
              <p className="font-semibold">{data.doctor.name}</p>
              <p className="muted">{data.doctor.specialty} · Demo account</p>
            </div>
          </div>
          <p className="muted">Use fictional details only. Changes stay in this browser.</p>
          <SelectField
            label="Switch demo doctor"
            value={data.doctor.id}
            onChange={(e) => {
              doctorService.switchDoctor(e.target.value);
              window.location.reload();
            }}
          >
            {data.roster?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} · {d.specialty}
              </option>
            ))}
          </SelectField>
          <Link
            href="/patient"
            onClick={() => sessionStorage.setItem('careline.role', 'patient')}
            className="inline-link"
          >
            Switch to patient portal
          </Link>
          <div>
            <Link
              className="inline-link"
              href="/admin"
              onClick={() => adminService.switchDemo('owner')}
            >
              Open admin demo
            </Link>
          </div>
        </div>
      ) : view.type === 'followUps' ? (
        <FollowUps />
      ) : view.type === 'walk' ? (
        <WalkIn />
      ) : view.type === 'consult' ? (
        <Consultation id={view.id} />
      ) : view.type === 'details' ? (
        <VisitDetails id={view.id} />
      ) : view.type === 'patient' ? (
        <RecordView id={view.id} />
      ) : null}
    </Modal>
  );
}
export function DoctorShell({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Clinic>();
  const [locked, setLocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, open] = useState<View | null>(null);
  const [notice, notify] = useState<Notice | null>(null);
  const load = useCallback(async () => {
    try {
      const denied = doctorService.role() !== 'doctor';
      setLocked(denied);
      if (!denied) setData(await doctorService.load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
    const onChange = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('careline.')) void load();
    };
    window.addEventListener('storage', onChange);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('storage', onChange);
      window.removeEventListener('focus', load);
    };
  }, [load]);
  useEffect(() => {
    if (!notice || notice.undo) return;
    const timer = setTimeout(() => notify(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  async function change(update: Update) {
    const next = await doctorService.change(update);
    setData(next);
    notify(null);
  }
  if (failed)
    return (
      <main className="portal space-y-4 py-10">
        <p role="alert">Check that browser storage is available.</p>
        <Button onClick={load}>Try again</Button>
      </main>
    );
  if (locked)
    return (
      <main className="portal py-10">
        <section className="panel mx-auto max-w-form space-y-5">
          <h1 className="heading">Doctor workspace</h1>
          <p>Switch to the fictional doctor account to view the queue.</p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="dark"
              onClick={() => {
                doctorService.openDemo();
                void load();
              }}
            >
              Open doctor demo
            </Button>
            <ActionLink variant="secondary" href="/patient">
              Patient portal
            </ActionLink>
          </div>
        </section>
      </main>
    );
  if (!data)
    return (
      <p role="status" className="portal py-10">
        Opening the clinic…
      </p>
    );
  return (
    <DeskContext.Provider value={{ data, open, change, notify }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:bg-white">
        Skip to content
      </a>
      <Header />
      <main id="main" className="portal py-6 sm:py-8 lg:py-10">
        {children}
        {view && <Dialog key={view.type + ('id' in view ? view.id : '')} view={view} />}
        {notice && (
          <DeskNotice
            key={notice.text}
            text={notice.text}
            dismiss={() => notify(null)}
            undo={
              notice.undo
                ? () =>
                    void change({ type: 'order', order: notice.undo! }).catch((e) =>
                      notify({ text: e.message }),
                    )
                : undefined
            }
          />
        )}
      </main>
    </DeskContext.Provider>
  );
}
