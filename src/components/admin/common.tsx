'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { AdminAction, Dashboard, Move, Right } from '@/lib/admin';
import { useAction } from '../patient/context';
import { EmptyState, Button, Badge, TextField } from '../ui';
import { Message } from '../patient/shared';
import { Modal } from '../feedback';
export type Notice = { text: string; undo?: Move; error?: boolean };
type Context = {
  data: Dashboard;
  can: (right: Right) => boolean;
  send: (action: AdminAction, text: string, undo?: Move) => Promise<void>;
  notify: (note: Notice | null) => void;
};
export const AdminContext = createContext<Context | null>(null);
export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw Error('Admin access required.');
  const doctor = (id: string) => ctx.data.catalog.doctors.find((d) => d.id === id)!;
  const patient = (id: string) => ctx.data.patients.find((p) => p.id === id)!;
  const offer = (id: string) => ctx.data.catalog.offers.find((o) => o.id === id)!;
  return { ...ctx, doctor, patient, offer };
}
export function useSave(close: () => void) {
  const { send } = useAdmin();
  const action = useAction();
  function save(cmd: AdminAction, message = 'Changes saved', undo?: Move) {
    void action.run(async () => {
      await send(cmd, message, undo);
      close();
    });
  }
  return { ...action, save };
}
export function Tabs({ items, active }: { items: [string, string][]; active: string }) {
  return (
    <nav className="admin-tabs" aria-label="Sections">
      {items.map(([url, label]) => (
        <Link key={url} href={'/admin/' + url} aria-current={url === active ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
export function SearchTable({
  rows,
  columns,
  label,
  actions,
  initial = '',
}: {
  rows: { id: string; match: string; cells: ReactNode[]; open?: () => void }[];
  columns: string[];
  label: string;
  actions?: ReactNode;
  initial?: string;
}) {
  const [search, setSearch] = useState(initial);
  const results = rows.filter((r) => r.match.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <section className="panel overflow-hidden">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 w-full items-center gap-2 rounded-full border border-gray-500 px-4 sm:max-w-form">
          <Search size={16} className="text-gray-500" />
          <input
            value={search}
            maxLength={100}
            aria-label={'Search ' + label}
            placeholder={'Search ' + label}
            className="min-h-11 min-w-0 flex-1 text-sm placeholder:text-gray-500"
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button className="icon-btn" aria-label="Clear search" onClick={() => setSearch('')}>
              <X size={16} />
            </button>
          )}
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="muted">
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </p>
          {actions}
        </div>
      </div>
      {results.length ? (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
          <table className="admin-table lg:min-w-reading">
            <thead className="max-lg:sr-only">
              <tr>
                {columns.map((c) => (
                  <th scope="col" key={c}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((row) => (
                <tr
                  key={row.id}
                  className={row.open ? 'cursor-pointer' : undefined}
                  onClick={
                    row.open
                      ? (e) => {
                          if (
                            e.target instanceof Element &&
                            e.target.closest('button,a,input,select,textarea,label')
                          )
                            return;
                          if (window.getSelection()?.type !== 'Range') row.open?.();
                        }
                      : undefined
                  }
                >
                  {row.cells.map((cell, i) => (
                    <td key={columns[i]}>
                      {i > 0 && (
                        <span aria-hidden className="text-xs font-medium text-gray-500 lg:hidden">
                          {columns[i]}
                        </span>
                      )}
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={'No ' + label + ' found'}
          detail={search ? 'Try a different search.' : 'Items will appear here when available.'}
        />
      )}
    </section>
  );
}
export function Line({ title, detail }: { title: string; detail?: string }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      {detail && <p className="muted mt-1">{detail}</p>}
    </div>
  );
}
export const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim();
export function Editor({
  title,
  close,
  command,
  children,
  label = 'Save changes',
}: {
  title: string;
  close: () => void;
  command: (form: FormData) => AdminAction;
  children: ReactNode;
  label?: string;
}) {
  const { busy, error, save, clearError } = useSave(close);
  return (
    <Modal open title={title} onClose={close}>
      <form
        className="space-y-4"
        onChange={error ? clearError : undefined}
        onClick={(e) => {
          if (error && e.target instanceof Element && e.target.closest('button[type="button"]'))
            clearError();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          save(command(new FormData(e.currentTarget)));
        }}
      >
        {children}
        <Message error={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="dark" type="submit" loading={busy}>
            {label}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function NameField({ name, label = 'Name' }: { name?: string; label?: string }) {
  return (
    <TextField
      id="name"
      label={label}
      required
      pattern=".*\S.*"
      maxLength={80}
      defaultValue={name}
    />
  );
}
export function Details({ label, name, value }: { label: string; name: string; value?: string }) {
  return (
    <label className="block space-y-2 text-sm font-medium">
      {label}
      <textarea
        className="field mt-2 block min-h-28 py-3"
        maxLength={2000}
        required
        name={name}
        defaultValue={value}
      />
    </label>
  );
}
export function Active({ inactive }: { inactive?: boolean }) {
  return (
    <Badge status={inactive ? 'cancelled' : 'confirmed'} label={inactive ? 'Inactive' : 'Active'} />
  );
}
export const split = (form: FormData, name: string) =>
  text(form, name)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
