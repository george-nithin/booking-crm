'use client';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  CalendarDays,
  Check,
  Clock3,
  Ellipsis,
  GripVertical,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { dayKey, displayTime, displayDate } from '@/lib/patient';
import { person, waitingToday, sequence, type Visit } from '@/lib/doctor';
import { Button, EmptyState, TextField } from '../ui';
import { Modal } from '../feedback';
import { Face, useDesk } from './context';
import { VisitDetails } from './visits';

type RowProps = {
  visit: Visit;
  selected: boolean;
  first: boolean;
  movable: boolean;
  picked: boolean;
  keyboard: (event: KeyboardEvent<HTMLButtonElement>) => void;
  cancel: () => void;
  choose: () => void;
  more: () => void;
};
function QueueRow({
  visit,
  selected,
  first,
  movable,
  picked,
  keyboard,
  cancel,
  choose,
  more,
}: RowProps) {
  const { data } = useDesk();
  const p = person(data, visit.patientId);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: visit.id,
    disabled: !movable,
    transition: { duration: 150, easing: 'ease' },
  });
  return (
    <li
      ref={setNodeRef}
      data-selected={selected}
      data-lifted={isDragging || picked}
      className="queue-item"
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {movable ? (
        <button
          className="queue-handle"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          onKeyDown={keyboard}
          onBlur={(e) => {
            if (picked && e.relatedTarget) cancel();
          }}
          aria-pressed={picked || isDragging}
          data-picked={picked}
          aria-label={'Reorder ' + p.name}
        >
          <GripVertical size={20} />
        </button>
      ) : (
        <span className="w-3 sm:w-5" />
      )}
      <button
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left sm:gap-4"
        onClick={choose}
        onPointerDown={(e) => {
          if (movable && e.pointerType === 'mouse') listeners?.onPointerDown(e);
        }}
        aria-pressed={selected}
      >
        <Face patient={p} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold tracking-panel">{p.name}</span>
          <span className="muted mt-1 block max-sm:text-xs">
            {visit.kind}
            <span className="inline-block whitespace-nowrap sm:hidden">
              &nbsp;· {displayTime(visit.time)}
            </span>
          </span>
        </span>
        {first && (
          <span className="hidden items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-focus md:inline-flex lg:hidden xl:inline-flex">
            <span className="size-2 rounded-full bg-primary" /> Up next
          </span>
        )}
        <span className="hidden w-28 items-center justify-end gap-2 text-sm font-medium text-gray-700 tabular-nums sm:inline-flex">
          <Clock3 size={16} />
          {displayTime(visit.time)}
        </span>
      </button>
      <button
        className="icon-btn sm:ml-3"
        onClick={more}
        aria-haspopup="dialog"
        aria-label={'Actions for ' + p.name}
      >
        <Ellipsis size={20} />
      </button>
    </li>
  );
}
const tabs = ['Waiting', 'Scheduled', 'Completed'] as const;
type Tab = (typeof tabs)[number];
export function Queue() {
  const { data, change, open, notify } = useDesk();
  const [tab, setTab] = useState<Tab>('Waiting');
  const [selection, setSelection] = useState('');
  const [action, setAction] = useState('');
  const [search, setSearch] = useState(false);
  const [term, setTerm] = useState('');
  const [lifted, setLifted] = useState('');
  const [picked, setPicked] = useState<{ id: string; target: number } | null>(null);
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (picked) {
      const handle = list.current?.querySelector<HTMLButtonElement>('[data-picked=true]');
      handle?.focus({ preventScroll: true });
      handle?.scrollIntoView({ block: 'nearest' });
    }
  }, [picked]);
  const today = dayKey();
  const visits = data.visits
    .filter((v) => v.date === today && v.state !== 'Cancelled')
    .sort(sequence);
  const active = data.visits.find((v) => v.state === 'In consultation');
  const waiting = waitingToday(data);
  const completed = visits.filter((v) => v.state === 'Completed');
  const groups = {
    Waiting: waiting,
    Scheduled: visits.filter((v) => v.state === 'Scheduled'),
    Completed: completed,
  };
  const filtered = term.trim().toLowerCase();
  const items = groups[tab].filter((v) =>
    person(data, v.patientId).name.toLowerCase().includes(filtered),
  );
  const canMove = !filtered && tab === 'Waiting' && items.length > 1;
  const origin = picked ? items.findIndex((v) => v.id === picked.id) : -1;
  const preview =
    picked && canMove && origin >= 0 ? arrayMove(items, origin, picked.target) : items;
  const focused =
    items.find((v) => v.id === selection) ??
    (tab === 'Waiting' && !filtered ? active : undefined) ??
    items[0];
  const actions = visits.find((v) => v.id === action);
  const index = data.order.indexOf(action);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const name = (id: string) => person(data, waiting.find((v) => v.id === id)!.patientId).name;
  function reorder(from: number, to: number) {
    if (from < 0 || to < 0 || from === to || to >= waiting.length) return;
    const old = waiting.map((v) => v.id);
    const patient = name(old[from]);
    setSelection('');
    void change({ type: 'order', order: arrayMove(old, from, to) })
      .then(() => notify({ text: patient + ' moved to position ' + (to + 1), undo: old }))
      .catch((e) => notify({ text: e.message }));
  }
  function dropped({ active, over }: DragEndEvent) {
    setLifted('');
    if (over && canMove)
      reorder(data.order.indexOf(String(active.id)), data.order.indexOf(String(over.id)));
  }
  // Keyboard moves use a provisional list and never depend on drag geometry or animation timing.
  function sortKey(e: KeyboardEvent<HTMLButtonElement>, id: string) {
    if (!canMove || lifted) return;
    if (e.key === 'Tab' || e.key === 'Escape') {
      setPicked(null);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (!picked) setPicked({ id, target: data.order.indexOf(id) });
      else {
        reorder(origin, picked.target);
        setPicked(null);
      }
    } else if (picked && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const target = Math.max(
        0,
        Math.min(items.length - 1, picked.target + (e.key === 'ArrowUp' ? -1 : 1)),
      );
      setPicked({ id, target });
    }
  }
  function choose(id: string) {
    setSelection(id);
    if (!window.matchMedia('(min-width: 1024px)').matches) open({ type: 'details', id });
  }
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <div className="flex flex-1 flex-wrap items-center gap-x-5">
          <h1 className="heading max-sm:text-2xl">Today’s queue</h1>
          <Link
            href="/doctor/calendar"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-gray-500 hover:text-ink hover:underline"
          >
            <CalendarDays size={18} />
            {displayDate(today, true)}
          </Link>
        </div>
        <Button
          variant="dark"
          className="max-sm:px-3"
          aria-label="Add walk-in"
          onClick={() => open({ type: 'walk' })}
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Add walk-in</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>
      {active && (
        <button
          className="mb-5 flex min-h-11 w-full flex-wrap items-center justify-between gap-3 rounded-lg bg-primary-soft p-4 text-left text-sm font-medium hover:underline"
          onClick={() => open({ type: 'consult', id: active.id })}
        >
          In consultation · {person(data, active.patientId).name}
          <span className="font-semibold">Resume visit →</span>
        </button>
      )}
      <div className="workbench">
        <section
          aria-label="Patient queue"
          className="min-w-0 rounded-xl border border-gray-100 bg-white px-2 pt-2 sm:px-5 sm:pt-3"
        >
          <div className="mx-1 mb-3 flex flex-wrap items-center justify-between gap-x-2 border-b border-gray-100">
            <div className="flex flex-wrap gap-x-2 sm:gap-x-6">
              {tabs.map((t) => (
                <button
                  key={t}
                  className="desk-tab sm:min-h-14"
                  aria-pressed={t === tab}
                  onClick={() => {
                    setTab(t);
                    setSelection('');
                    setTerm('');
                  }}
                >
                  {t}
                  <span
                    className={
                      'hidden rounded-full px-2 py-1 text-xs sm:inline ' +
                      (t === tab ? 'bg-primary-soft text-focus' : 'bg-gray-100')
                    }
                  >
                    {groups[t].length}
                  </span>
                </button>
              ))}
            </div>
            <button
              aria-label={search ? 'Close search' : 'Search queue'}
              className="icon-btn"
              onClick={() => {
                setSearch(!search);
                setTerm('');
              }}
            >
              {search ? <X size={18} /> : <Search size={20} />}
            </button>
          </div>
          {search && (
            <div className="mb-3 px-2">
              <TextField
                autoFocus
                id="queue-search"
                type="search"
                label="Search this list"
                value={term}
                maxLength={80}
                onChange={(e) => setTerm(e.target.value)}
              />
            </div>
          )}
          {!items.length ? (
            <div className="px-2 pb-6">
              <EmptyState
                title={filtered ? 'No matches' : 'No ' + tab.toLowerCase() + ' patients'}
                detail={
                  filtered
                    ? 'Try another name.'
                    : tab === 'Waiting'
                      ? 'Check in a scheduled patient or add a walk-in.'
                      : 'Appointments will appear here.'
                }
              />
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis]}
              onDragStart={(e) => {
                setPicked(null);
                setLifted(String(e.active.id));
              }}
              onDragEnd={dropped}
              onDragCancel={() => setLifted('')}
              accessibility={{
                screenReaderInstructions: {
                  draggable:
                    'Press Space to pick up, use up and down to move, Space to drop or Escape to cancel.',
                },
                announcements: {
                  onDragStart: ({ active }) => 'Picked up ' + name(String(active.id)),
                  onDragOver: ({ over }) =>
                    over
                      ? 'Position ' +
                        (data.order.indexOf(String(over.id)) + 1) +
                        ' of ' +
                        waiting.length
                      : undefined,
                  onDragEnd: ({ over }) =>
                    over
                      ? 'Dropped at position ' + (data.order.indexOf(String(over.id)) + 1)
                      : 'Move cancelled',
                  onDragCancel: () => 'Move cancelled',
                },
              }}
            >
              <SortableContext items={preview} strategy={verticalListSortingStrategy}>
                <ol ref={list} className="space-y-2" aria-label={tab + ' patients'}>
                  {preview.map((v) => (
                    <QueueRow
                      key={v.id}
                      visit={v}
                      selected={focused?.id === v.id}
                      first={
                        !active &&
                        tab === 'Waiting' &&
                        v.id === (picked ? preview[0]?.id : waiting[0]?.id)
                      }
                      movable={canMove}
                      picked={picked?.id === v.id}
                      keyboard={(event) => sortKey(event, v.id)}
                      cancel={() => setPicked(null)}
                      choose={() => choose(v.id)}
                      more={() => setAction(v.id)}
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          )}
          {canMove ? (
            <p className="muted mt-3 flex items-center justify-center gap-2 border-t border-gray-100 py-4">
              <GripVertical size={16} />
              {lifted || picked ? 'Drop to set the new order' : 'Drag patients to reorder'}
            </p>
          ) : (
            <div className="h-4" />
          )}
          <span className="sr-only" role="status">
            {picked ? 'Position ' + (picked.target + 1) + ' of ' + items.length : ''}
          </span>
        </section>
        <aside className="min-w-0 space-y-5" aria-label="Visit overview">
          {focused && (
            <div className="hidden lg:block">
              <VisitDetails id={focused.id} />
            </div>
          )}
          <section className="panel space-y-3 sm:py-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="title">Day progress</h2>
              <span className="muted">
                <strong className="text-base text-ink">{completed.length}</strong> of{' '}
                {visits.length} seen
              </span>
            </div>
            <div className="flex gap-1" aria-hidden="true">
              {visits.map((v, i) => (
                <span
                  key={v.id}
                  className={
                    'h-2 flex-1 rounded-full ' +
                    (i < completed.length ? 'bg-primary' : 'bg-gray-100')
                  }
                />
              ))}
            </div>
            <Link href="/doctor/calendar" className="inline-link gap-2">
              <CalendarDays size={16} />
              View schedule
            </Link>
          </section>
        </aside>
      </div>
      <Modal
        open={!!actions}
        title={actions ? person(data, actions.patientId).name : 'Queue actions'}
        onClose={() => setAction('')}
      >
        {actions && (
          <div className="grid gap-2">
            <button
              className="menu-link"
              onClick={() => {
                setAction('');
                open({ type: 'patient', id: actions.patientId });
              }}
            >
              View patient record
            </button>
            {actions.state === 'Scheduled' && (
              <button
                className="menu-link"
                onClick={() => {
                  setAction('');
                  void change({ type: 'arrive', id: actions.id })
                    .then(() =>
                      notify({
                        text: person(data, actions.patientId).name + ' added to the queue',
                      }),
                    )
                    .catch((e) => notify({ text: e.message }));
                }}
              >
                <Check size={18} />
                Check in patient
              </button>
            )}
            {index >= 0 &&
              (
                [
                  ['Move to front', 0, ArrowUpToLine],
                  ['Move up', index - 1, ArrowUp],
                  ['Move down', index + 1, ArrowDown],
                ] as const
              ).map(([label, pos, Icon]) => (
                <button
                  className="menu-link"
                  key={label}
                  disabled={pos < 0 || pos >= data.order.length || pos === index}
                  onClick={() => {
                    setAction('');
                    reorder(index, pos);
                  }}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
          </div>
        )}
      </Modal>
    </>
  );
}
