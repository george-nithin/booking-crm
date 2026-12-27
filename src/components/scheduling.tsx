'use client';
import { Button, EmptyState } from './ui';

export interface TimeSlot { id: string; label: string; available: boolean }
export function SlotPicker({ slots, selected, onSelect, loading = false, error, onRetry }: { slots: TimeSlot[]; selected?: string; onSelect: (id: string) => void; loading?: boolean; error?: string; onRetry?: () => void }) {
  if (loading) return <p role="status" className="text-sm text-gray-500">Loading available times…</p>;
  if (error) return <div role="alert" className="space-y-3 text-sm text-error"><p>{error}</p>{onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}</div>;
  if (!slots.length) return <EmptyState title="No times available" detail="Try another date." />;
  return <div role="group" aria-label="Available appointment times" className="grid grid-cols-2 gap-3 sm:grid-cols-3">{slots.map((slot) => <button key={slot.id} type="button" aria-pressed={selected === slot.id} disabled={!slot.available} onClick={() => onSelect(slot.id)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${selected === slot.id ? 'border-primary bg-primary text-ink' : 'border-gray-200 bg-white hover:bg-gray-100'}`}>{slot.label}{!slot.available && ' (unavailable)'}</button>)}</div>;
}

export function Calendar({ month, selected, onMonthChange, onSelect }: { month: Date; selected?: string; onMonthChange: (month: Date) => void; onSelect: (date: string) => void }) {
  const year = month.getFullYear(), index = month.getMonth();
  const firstDay = new Date(year, index, 1).getDay(), days = new Date(year, index + 1, 0).getDate();
  const iso = (day: number) => `${year}-${String(index + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const today = new Date(); const todayId = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return <div><div className="flex items-center justify-between gap-2"><Button variant="ghost" aria-label="Previous month" onClick={() => onMonthChange(new Date(year, index - 1, 1))}>←</Button><h3 className="text-sm font-semibold" aria-live="polite">{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h3><Button variant="ghost" aria-label="Next month" onClick={() => onMonthChange(new Date(year, index + 1, 1))}>→</Button></div><div className="mt-3 grid grid-cols-7 gap-1 text-center">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className="py-2 text-xs font-semibold text-gray-500">{d}</span>)}{Array.from({ length: firstDay }, (_, i) => <span key={`blank-${i}`} />)}{Array.from({ length: days }, (_, i) => { const day = i + 1, date = iso(day); return <button key={date} type="button" aria-label={new Date(year, index, day).toLocaleDateString('en', { dateStyle: 'full' })} aria-pressed={selected === date} onClick={() => onSelect(date)} className={`min-h-11 rounded-md text-sm ${selected === date ? 'bg-primary font-semibold text-ink' : 'hover:bg-gray-100'} ${todayId === date ? 'ring-1 ring-focus' : ''}`}>{day}</button>; })}</div></div>;
}
