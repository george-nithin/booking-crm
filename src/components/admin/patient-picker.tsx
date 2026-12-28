'use client';
import { useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import type { Person } from '@/lib/doctor';
import { Face } from '../doctor/context';
import { Line } from './common';

export function PatientLabel({ patient }: { patient: Person }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Face patient={patient} />
      <Line title={patient.name} detail={patient.id} />
    </div>
  );
}

export function PatientPicker({ patients }: { patients: Person[] }) {
  const id = useId();
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const patient = patients.find((p) => p.id === selected);
  const matches = patients.filter((p) =>
    (p.name + ' ' + p.id).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const active = matches[index];
  function highlight(i: number) {
    setIndex(i);
    requestAnimationFrame(() =>
      document.getElementById(id + '-option-' + i)?.scrollIntoView({ block: 'nearest' }),
    );
  }
  function show() {
    if (open) return;
    setOpen(true);
    highlight(
      Math.max(
        0,
        matches.findIndex((p) => p.id === selected),
      ),
    );
    input.current?.select();
  }
  function choose(p: Person) {
    setSelected(p.id);
    setQuery('');
    setOpen(false);
    input.current?.setCustomValidity('');
  }
  return (
    <div className="relative">
      <label className="mb-2 block text-sm font-medium" htmlFor={id}>
        Patient
      </label>
      <input type="hidden" name="patient" value={patient?.id ?? ''} />
      <div
        className="field flex items-center gap-3 py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus"
        onMouseDown={(e) => {
          if (e.target !== input.current) e.preventDefault();
        }}
        onClick={(e) => {
          if (open && e.target !== input.current) {
            setOpen(false);
            return;
          }
          input.current?.focus();
          show();
        }}
      >
        {patient ? <Face patient={patient} /> : <Search className="text-gray-500" size={18} />}
        <input
          ref={input}
          id={id}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={id + '-list'}
          aria-activedescendant={open && active ? id + '-option-' + index : undefined}
          className="min-w-0 flex-1 text-sm font-medium placeholder:text-gray-500"
          required
          placeholder="Search by name or ID"
          value={patient ? patient.name + ' · ' + patient.id : query}
          onBlur={(e) => {
            setOpen(false);
            e.currentTarget.scrollLeft = 0;
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected('');
            setOpen(true);
            setIndex(0);
            e.target.setCustomValidity('Choose a patient from the list.');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (!open) show();
              else if (matches.length)
                highlight(
                  (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length,
                );
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (active) choose(active);
            }
          }}
        />
        <ChevronDown
          aria-hidden
          size={18}
          className={'text-gray-500 ' + (open ? 'rotate-180' : '')}
        />
      </div>
      <div
        hidden={!open}
        className="absolute inset-x-0 top-full z-10 mt-1 rounded-md border border-gray-200 bg-white p-1 shadow-overlay"
        onMouseDown={(e) => e.preventDefault()}
      >
        <ul
          id={id + '-list'}
          aria-label="Patients"
          role="listbox"
          className="max-h-64 overflow-y-auto overscroll-contain"
        >
          {matches.map((p, i) => (
            <li
              key={p.id}
              id={id + '-option-' + i}
              role="option"
              aria-selected={selected === p.id}
              className={
                'flex cursor-pointer items-center justify-between gap-2 rounded-sm p-2 text-sm ' +
                (index === i ? 'bg-primary-soft' : 'hover:bg-gray-50')
              }
              onMouseMove={() => setIndex(i)}
              onClick={() => choose(p)}
            >
              <PatientLabel patient={p} />
              {selected === p.id && <Check size={18} className="text-focus" />}
            </li>
          ))}
        </ul>
        {open && !matches.length && (
          <p role="status" className="muted p-3">
            No patients found. Try a different name or ID.
          </p>
        )}
      </div>
    </div>
  );
}
