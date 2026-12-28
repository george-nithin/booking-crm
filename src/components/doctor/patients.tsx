'use client';
import { useState } from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { details, sequence } from '@/lib/doctor';
import { displayDate } from '@/lib/patient';
import { Face, useDesk } from './context';
import { PageTitle } from '../patient/shared';
import { Button, EmptyState, SelectField, TextField } from '../ui';
export function Patients() {
  const { data, open } = useDesk();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('');
  const matches = data.people
    .filter(
      (p) =>
        (p.name + ' ' + p.id).toLowerCase().includes(term.trim().toLowerCase()) &&
        (!filter ||
          (filter === 'assigned'
            ? p.ownerId === data.doctor.id
            : filter === 'case'
              ? data.files.some((f) => f.patientId === p.id && !f.closed)
              : data.followUps.some((f) => f.patientId === p.id && !f.done))),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <PageTitle title="Patients">
        <Button variant="secondary" onClick={() => open({ type: 'followUps' })}>
          <Bell size={18} />
          Follow-ups
        </Button>
      </PageTitle>
      <section className="panel">
        <div className="mb-4 grid items-end gap-4 sm:grid-cols-2">
          <TextField
            id="patient-search"
            type="search"
            label="Search patients"
            placeholder="Name or patient ID"
            maxLength={80}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
          <SelectField label="Show" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All patients</option>
            <option value="assigned">Assigned to me</option>
            <option value="case">Open cases</option>
            <option value="follow">Pending follow-ups</option>
          </SelectField>
        </div>
        <p className="muted mb-2" role="status">
          {matches.length} {matches.length === 1 ? 'patient' : 'patients'}
        </p>
        {!matches.length ? (
          <EmptyState title="No patients found" detail="Try a different name or filter." />
        ) : (
          matches.map((p) => {
            const latest = data.visits
              .filter((v) => v.patientId === p.id && v.state === 'Completed')
              .sort(sequence)
              .pop();
            return (
              <button
                className="row w-full text-left hover:bg-gray-50"
                key={p.id}
                onClick={() => open({ type: 'patient', id: p.id })}
              >
                <Face patient={p} />
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block font-semibold">{p.name}</span>
                    <span className="muted">{details(p)}</span>
                    {p.ownerId && p.ownerId !== data.doctor.id && (
                      <span className="muted block">
                        Assigned to {data.roster?.find((d) => d.id === p.ownerId)?.name}
                      </span>
                    )}
                  </span>
                  <span className="muted">
                    {latest ? 'Last visit · ' + displayDate(latest.date) : 'No past visits'}
                  </span>
                </span>
                <ChevronRight size={18} />
              </button>
            );
          })
        )}
      </section>
    </>
  );
}
