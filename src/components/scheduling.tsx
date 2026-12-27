'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { dayKey, offset, type Slot } from '@/lib/patient';
import { Button, EmptyState } from './ui';

export function SlotPicker({
  slots,
  selected,
  onSelect,
  loading,
  error,
  onRetry,
}: {
  slots: Slot[];
  selected?: string;
  onSelect: (id: string) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  if (loading)
    return (
      <p role="status" className="muted">
        Loading available times…
      </p>
    );
  if (error)
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  if (!slots.length) return <EmptyState title="No times available" detail="Try another date." />;
  return (
    <div role="group" aria-label="Available appointment times" className="grid grid-cols-2 gap-3">
      {slots.map((s) => (
        <button
          key={s.id}
          type="button"
          className="choice disabled:line-through"
          aria-pressed={selected === s.id}
          disabled={!s.available}
          onClick={() => onSelect(s.id)}
        >
          {s.label}
          {!s.available && <span className="sr-only"> unavailable</span>}
        </button>
      ))}
    </div>
  );
}

export function Calendar({
  selected,
  onSelect,
  marked = [],
  min = '',
  max = '9999-12-31',
}: {
  selected?: string;
  onSelect: (date: string) => void;
  marked?: string[];
  min?: string;
  max?: string;
}) {
  const today = dayKey();
  const [cursor, setCursor] = useState(selected || today);
  const focusDay = useRef(false);
  const activeDay = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (focusDay.current) activeDay.current?.focus();
    focusDay.current = false;
  }, [cursor]);
  const month = new Date(cursor + 'T12:00');
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const first = dayKey(start),
    last = dayKey(end);
  const label = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const cells = Array.from(
    { length: Math.ceil((end.getDate() + start.getDay()) / 7) * 7 },
    (_, i) => offset(i - start.getDay(), first),
  );
  function goTo(date: string) {
    setCursor(date < min ? min : date > max ? max : date);
  }
  function navigate(e: KeyboardEvent<HTMLButtonElement>, date: string) {
    const moves: Record<string, number> = {
      ArrowUp: -7,
      ArrowDown: 7,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const next = offset(moves[e.key], date);
    if (next < min || next > max) return;
    focusDay.current = true;
    goTo(next);
  }
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="title" aria-live="polite">
          {label}
        </h2>
        <div className="flex">
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous month"
            disabled={first <= min}
            onClick={() => goTo(offset(-1, first))}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next month"
            disabled={last >= max}
            onClick={() => goTo(offset(1, last))}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <table className="mt-2 w-full table-fixed text-center" aria-label={label}>
        <thead>
          <tr>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <th key={d} className="pb-2 text-xs font-medium text-gray-500" scope="col">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, i) => (
            <tr key={i}>
              {cells.slice(i * 7, i * 7 + 7).map((date) => {
                const markedDay = marked.includes(date),
                  current = date === today,
                  active = selected === date;
                const day = new Date(date + 'T12:00');
                return (
                  <td key={date}>
                    {date < first || date > last ? (
                      <span aria-hidden="true" className="text-sm text-gray-500">
                        {day.getDate()}
                      </span>
                    ) : (
                      <button
                        type="button"
                        ref={cursor === date ? activeDay : null}
                        disabled={date < min || date > max}
                        tabIndex={cursor === date ? 0 : -1}
                        onKeyDown={(e) => navigate(e, date)}
                        aria-label={
                          day.toLocaleDateString('en-GB', { dateStyle: 'full' }) +
                          (markedDay ? ', appointment' : '')
                        }
                        aria-pressed={active}
                        aria-current={current ? 'date' : undefined}
                        className="flex h-11 w-full items-center justify-center rounded-full text-sm"
                        onClick={() => {
                          setCursor(date);
                          onSelect(date);
                        }}
                      >
                        <span
                          className={
                            'relative grid aspect-square w-full max-w-10 place-items-center rounded-full ' +
                            (active
                              ? 'bg-primary font-semibold text-ink'
                              : current
                                ? 'bg-ink text-white'
                                : 'hover:bg-gray-100') +
                            (current && selected ? ' ring-1 ring-focus' : '')
                          }
                        >
                          {day.getDate()}
                          {markedDay && (
                            <span
                              className={
                                'absolute bottom-1 size-1 rounded-full ' +
                                (current && !active ? 'bg-white' : 'bg-focus')
                              }
                            />
                          )}
                        </span>
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
