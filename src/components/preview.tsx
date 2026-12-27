'use client';

import { useRef } from 'react';
import { ArrowDownLeft, ArrowRight, CalendarDays, ChevronDown, CircleHelp, ClipboardList, CreditCard, HeartPulse, LayoutDashboard, Menu, Search, Settings, Stethoscope, UsersRound, X } from 'lucide-react';
import type { PreviewData } from '@/lib/types';
import { Avatar, Badge, Button, Card, Eyebrow, ListRow } from './ui';

const icons = { calendar: CalendarDays, patients: UsersRound, doctors: Stethoscope, revenue: CreditCard };
const nav = [
  { label: 'Overview', icon: LayoutDashboard }, { label: 'Appointments', icon: CalendarDays },
  { label: 'Patients', icon: UsersRound }, { label: 'Doctors', icon: Stethoscope },
  { label: 'Services & packages', icon: ClipboardList }, { label: 'Payments', icon: CreditCard },
];

function Sidebar({ onClose }: { onClose?: () => void }) {
  return <aside className="flex h-full w-64 flex-col border-r border-gray-100 bg-white px-4 py-6" aria-label="Workspace navigation preview">
    <div className="flex items-center justify-between px-2"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-md bg-primary text-ink"><HeartPulse size={22} aria-hidden="true" /></span><span><span className="block text-lg font-bold">careline<span className="text-primary">.</span></span><span className="block text-xs text-gray-500">Practice workspace</span></span></div>{onClose && <Button variant="ghost" onClick={onClose} aria-label="Close navigation" className="lg:hidden"><X size={20} /></Button>}</div>
    <div className="mt-10 px-3"><Eyebrow>Workspace</Eyebrow></div>
    <nav className="mt-3 space-y-1" aria-label="Preview sections">{nav.map(({ label, icon: Icon }, i) => <div key={label} aria-current={i === 0 ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium ${i === 0 ? 'bg-primary-soft text-ink' : 'text-gray-500'}`}><Icon size={18} aria-hidden="true" />{label}</div>)}</nav>
    <div className="mt-10 px-3"><Eyebrow>Manage</Eyebrow></div><div className="mt-3 space-y-1">{[{ label: 'Settings', icon: Settings }, { label: 'Help & support', icon: CircleHelp }].map(({ label, icon: Icon }) => <div key={label} className="flex min-h-11 items-center gap-3 px-3 text-sm font-medium text-gray-500"><Icon size={18} />{label}</div>)}</div>
    <div className="mt-auto rounded-lg bg-gray-50 p-4"><p className="text-sm font-semibold">A little more care.</p><p className="mt-2 text-xs leading-5 text-gray-500">A calmer way to manage the moments that matter.</p></div>
  </aside>;
}

export function Preview({ data }: { data: PreviewData }) {
  const menu = useRef<HTMLDialogElement>(null);
  return <div className="min-h-screen lg:flex">
    <div className="fixed inset-y-0 left-0 hidden lg:block"><Sidebar /></div>
    <dialog ref={menu} aria-label="Workspace navigation" className="fixed inset-y-0 left-0 m-0 h-full max-h-none bg-transparent p-0 backdrop:bg-ink/40 lg:hidden"><Sidebar onClose={() => menu.current?.close()} /></dialog>
    <div className="min-w-0 flex-1 lg:ml-64">
      <header className="flex h-[72px] items-center justify-between gap-4 border-b border-gray-100 bg-white px-4 lg:px-8"><div className="flex items-center gap-3"><Button variant="ghost" className="lg:hidden" onClick={() => menu.current?.showModal()} aria-label="Open navigation"><Menu size={20} /></Button><span className="text-sm font-semibold">Overview</span><span className="hidden text-sm text-gray-500 sm:inline">/ &nbsp; Dashboard preview</span></div><div className="flex items-center gap-3"><span className="hidden text-sm text-gray-500 md:block">Design system preview</span><Avatar initials="AD" size="sm" /><span className="hidden text-sm font-semibold sm:block">Admin</span><ChevronDown size={16} aria-hidden="true" /></div></header>
      <main className="mx-auto max-w-screen-xl px-4 py-8 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><Eyebrow>YOUR PRACTICE AT A GLANCE</Eyebrow><h1 className="mt-2 text-3xl font-bold tracking-tight">Good morning, Admin <span aria-hidden="true">✳</span></h1><p className="mt-2 text-sm text-gray-500">Here&apos;s what&apos;s happening at your practice today.</p></div><span className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 text-sm font-medium"><CalendarDays size={16} /> Preview data</span></div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data.metrics.map((metric) => { const Icon = icons[metric.icon]; return <Card key={metric.label} className="border border-gray-100"><div className="flex items-start justify-between gap-2"><span className="text-sm font-medium text-gray-500">{metric.label}</span><span className="flex size-10 items-center justify-center rounded-md bg-primary-soft"><Icon size={18} aria-hidden="true" /></span></div><p className="mt-4 text-3xl font-bold">{metric.value}</p><p className="mt-2 text-xs text-gray-500">{metric.detail}</p></Card>; })}</div>
        <div className="mt-8 grid items-start gap-6 xl:grid-cols-3"><div className="space-y-6 xl:col-span-2">
          <Card><div className="flex flex-wrap items-start justify-between gap-4"><div><Eyebrow>YOUR SCHEDULE</Eyebrow><h2 className="mt-2 text-lg font-semibold">Upcoming appointments</h2><p className="mt-1 text-sm text-gray-500">A look at the day ahead.</p></div><span className="flex min-h-11 items-center gap-2 text-sm font-semibold text-gray-700">Today <ChevronDown size={16} /></span></div>
            <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[600px] text-left"><thead><tr className="border-b border-gray-100 text-xs uppercase tracking-[0.12em] text-gray-500"><th scope="col" className="px-3 py-3 font-semibold">Patient</th><th scope="col" className="px-3 py-3 font-semibold">Time</th><th scope="col" className="px-3 py-3 font-semibold">Doctor</th><th scope="col" className="px-3 py-3 font-semibold">Status</th></tr></thead><tbody>{data.appointments.map((a) => <tr key={a.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50"><td className="px-3 py-4"><div className="flex items-center gap-3"><Avatar initials={a.initials} /><div><p className="text-sm font-semibold">{a.patient}</p><p className="mt-1 text-xs text-gray-500">{a.detail}</p></div></div></td><td className="px-3 py-4 text-sm">{a.time}</td><td className="px-3 py-4 text-sm">{a.doctor}</td><td className="px-3 py-4"><Badge status={a.status} /></td></tr>)}</tbody></table></div>
          </Card>
          <Card className="border border-gray-100"><div className="flex flex-wrap items-end justify-between gap-3"><div><Eyebrow>AT A GLANCE</Eyebrow><h2 className="mt-2 text-lg font-semibold">A week of care</h2><p className="mt-1 text-sm text-gray-500">A sample of the upcoming schedule.</p></div><span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">12–16 May · Sample</span></div><ol aria-label="Sample weekly schedule" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{data.week.map((day) => <li key={day.label} className="min-w-0 rounded-lg bg-gray-50 p-3"><div className="border-b border-gray-200 pb-3"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">{day.label}</p><p className="mt-1 text-sm font-semibold">{day.date}</p></div><ul className="mt-3 space-y-2">{day.appointments.map((appointment) => <li key={appointment.id} className="rounded-md bg-primary-soft p-3"><p className="text-xs font-semibold">{appointment.time}</p><p className="mt-2 break-words text-sm font-semibold">{appointment.patient}</p><p className="mt-1 text-xs text-gray-700">{appointment.service}</p></li>)}</ul>{day.appointments.length === 0 && <p className="mt-3 text-xs text-gray-500">No appointments</p>}</li>)}</ol></Card>
        </div><div className="space-y-6"><Card className="bg-primary"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-700">A LITTLE HEAD START</p><h2 className="mt-2 text-xl font-semibold">Today&apos;s care list</h2><p className="mt-2 text-sm text-gray-700">The people on your schedule.</p></div><span className="flex size-10 items-center justify-center rounded-full bg-primary-soft"><ArrowDownLeft size={18} /></span></div><div className="mt-6">{data.queue.map((item) => <ListRow key={item.id} name={item.patient} detail={item.detail} initials={item.initials} />)}</div><p className="mt-4 flex items-center gap-2 text-sm font-semibold">Made for better days <ArrowRight size={16} /></p></Card>
          <Card className="border border-gray-100"><Eyebrow>COMING TOGETHER</Eyebrow><h2 className="mt-2 text-lg font-semibold">One connected workspace</h2><p className="mt-2 text-sm leading-6 text-gray-500">Patient bookings, clinical workflows and practice management—designed to work together.</p><div className="mt-6 flex items-center gap-2 text-sm font-semibold text-gray-700"><Search size={16} /> Phase 1 · Design preview</div></Card>
        </div></div>
        <p className="mt-8 text-xs text-gray-500">Preview only · All names and figures are fictional.</p>
      </main>
    </div>
  </div>;
}
