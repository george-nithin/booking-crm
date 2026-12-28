'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, Clock3, Languages, MapPin, SlidersHorizontal } from 'lucide-react';
import { money, type Doctor, type Offer } from '@/lib/patient';
import { ActionLink, Button, Checkbox, EmptyState, SelectField, TextField } from '../ui';
import { Modal } from '../feedback';
import { usePatient } from './context';
import { Missing, PageTitle, Portrait, ServiceIcon, Summary } from './shared';
import { PassRow } from './lists';

function Options({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: string[];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <SelectField label={label} value={value} onChange={(e) => change(e.target.value)}>
      <option value="">All</option>
      {[...new Set(items)].sort().map((item) => (
        <option key={item}>{item}</option>
      ))}
    </SelectField>
  );
}
export function Directory() {
  const { doctors: allDoctors, offers } = usePatient();
  const doctors = allDoctors.filter(
    (d) => !d.inactive && offers.some((o) => !o.inactive && o.doctorIds.includes(d.id)),
  );
  const [term, setTerm] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [language, setLanguage] = useState('');
  const matches = doctors.filter(
    (d) =>
      (!specialty || specialty === d.specialty) &&
      (!language || d.languages.includes(language)) &&
      (d.name + ' ' + d.specialty).toLowerCase().includes(term.trim().toLowerCase()),
  );
  function clear() {
    setTerm('');
    setSpecialty('');
    setLanguage('');
  }
  return (
    <>
      <PageTitle title="Find doctors">
        <ActionLink href="/patient/book">Book appointment</ActionLink>
      </PageTitle>
      <section
        className="panel mb-6 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
        aria-label="Filter doctors"
      >
        <TextField
          id="search"
          label="Search doctors"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          maxLength={80}
          placeholder="Name or specialty"
        />
        <Options
          label="Specialty"
          items={doctors.map((d) => d.specialty)}
          value={specialty}
          change={setSpecialty}
        />
        <Options
          label="Language"
          items={doctors.flatMap((d) => d.languages)}
          value={language}
          change={setLanguage}
        />
        <Button variant="ghost" onClick={clear} disabled={!term && !specialty && !language}>
          <SlidersHorizontal size={16} />
          Clear filters
        </Button>
      </section>
      <p className="muted mb-4" role="status">
        {matches.length} {matches.length === 1 ? 'doctor' : 'doctors'}
      </p>
      {matches.length ? (
        <div className="listing">
          {matches.map((person) => (
            <DoctorCard key={person.id} person={person} />
          ))}
        </div>
      ) : (
        <EmptyState title="No doctors match" detail="Clear filters or try another name." />
      )}
    </>
  );
}
export function DoctorCard({ person, children }: { person: Doctor; children?: ReactNode }) {
  const { offers } = usePatient();
  const price = Math.min(
    ...offers.filter((o) => !o.inactive && o.doctorIds.includes(person.id)).map((o) => o.price),
  );
  return (
    <article className="panel flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-4">
        <Portrait person={person} className="size-16" />
        <div>
          <h2 className="title">{person.name}</h2>
          <p className="muted">{person.specialty}</p>
        </div>
      </div>
      <p className="muted">
        {person.years} years of experience · From {money(price)}
      </p>
      <p className="flex items-center gap-2 text-sm">
        <Languages size={18} />
        {person.languages.join(', ')}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4">
        {children || (
          <>
            <Link className="inline-link" href={'/patient/doctors/' + person.id}>
              View profile <ArrowRight size={16} />
            </Link>
            <ActionLink href={'/patient/book?doctor=' + person.id}>Book visit</ActionLink>
          </>
        )}
      </div>
    </article>
  );
}
export function DoctorPage({ id }: { id: string }) {
  const { doctor, offers, location } = usePatient();
  const person = doctor(id);
  if (!person || person.inactive) return <Missing />;
  return (
    <>
      <PageTitle title="Doctor profile" back={['/patient/doctors', 'Find doctors']} />
      <div className="pair">
        <article className="panel space-y-6">
          <div className="flex flex-wrap items-center gap-5">
            <Portrait person={person} className="size-28" />
            <div>
              <h2 className="heading">{person.name}</h2>
              <p className="mt-2 text-gray-700">
                {person.specialty} · {person.qualification}
              </p>
            </div>
          </div>
          <p>{person.bio}</p>
          <Summary
            items={[
              ['Experience', person.years + ' years'],
              ['Languages', person.languages.join(', ')],
              ['Clinic', location],
              [
                'Clinic days',
                ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                  .filter((_, i) => !person.daysOff.includes(i))
                  .join(', '),
              ],
            ]}
          />
          <ActionLink href={'/patient/book?doctor=' + id}>
            Book appointment <ArrowRight size={16} />
          </ActionLink>
        </article>
        <section className="panel">
          <h2 className="title">Services & packages</h2>
          {offers
            .filter((o) => !o.inactive && o.doctorIds.includes(id))
            .map((o) => (
              <Link
                className="row hover:underline"
                href={'/patient/services/' + o.id + '?doctor=' + id}
                key={o.id}
              >
                <ServiceIcon offer={o} />
                <span className="flex-1 font-medium">
                  {o.name}
                  <span className="muted block">
                    {money(o.price)} · {o.visits} {o.visits === 1 ? 'visit' : 'visits'}
                  </span>
                </span>
                <ArrowRight size={18} />
              </Link>
            ))}
        </section>
      </div>
    </>
  );
}
export function OfferCard({ item, children }: { item: Offer; children: ReactNode }) {
  return (
    <article className="panel flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <ServiceIcon offer={item} />
        <p className="text-xl font-semibold">{money(item.price)}</p>
      </div>
      <div>
        <h2 className="title">{item.name}</h2>
        <p className="muted mt-1">{item.description}</p>
      </div>
      <p className="mt-auto flex items-center gap-2 text-sm">
        <Clock3 size={16} />
        {item.minutes} min
        {item.visits > 1 ? ' · ' + item.visits + ' visits · ' + item.validity + ' days' : ''}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4">
        {children}
      </div>
    </article>
  );
}
export function Services({ packages }: { packages: boolean }) {
  const { offers } = usePatient();
  const [selected, setSelected] = useState<string[]>([]);
  const [compare, setCompare] = useState(false);
  const items = offers.filter((o) => !o.inactive && o.visits > 1 === packages);
  const choices = items.filter((o) => selected.includes(o.id));
  return (
    <>
      <PageTitle title="Services & packages">
        <ActionLink variant="secondary" href="/patient/packages">
          My packages <ArrowRight size={16} />
        </ActionLink>
      </PageTitle>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-white p-1">
          {['Services', 'Packages'].map((label, i) => (
            <Link
              className="menu-link"
              key={label}
              href={i ? '/patient/services?tab=packages' : '/patient/services'}
              aria-current={packages === !!i ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </div>
        <Button variant="dark" disabled={choices.length < 2} onClick={() => setCompare(true)}>
          Compare ({choices.length})
        </Button>
      </div>
      <div className="listing">
        {items.map((o) => (
          <OfferCard key={o.id} item={o}>
            <Checkbox
              label="Compare"
              aria-label={'Compare ' + o.name}
              checked={selected.includes(o.id)}
              onChange={(e) =>
                setSelected(
                  e.target.checked ? [...selected, o.id] : selected.filter((id) => id !== o.id),
                )
              }
            />
            <ActionLink href={'/patient/services/' + o.id} variant="secondary">
              View details
            </ActionLink>
          </OfferCard>
        ))}
      </div>
      <Modal
        open={compare}
        onClose={() => setCompare(false)}
        title={'Compare ' + (packages ? 'packages' : 'services')}
        wide
      >
        <div
          className="overflow-x-auto scroll-pl-20 p-1 sm:scroll-pl-28"
          tabIndex={0}
          role="region"
          aria-label="Comparison"
        >
          <table className="comparison">
            <thead>
              <tr>
                <th scope="col">Details</th>
                {choices.map((o) => (
                  <th scope="col" key={o.id}>
                    {o.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                'Price',
                'Visits',
                'Time per visit',
                ...(packages ? ['Validity', 'Cost per visit'] : []),
                'Includes',
                'Booking',
              ].map((row) => (
                <tr key={row} className="border-t border-gray-100 align-top">
                  <th scope="row" className="font-medium">
                    {row}
                  </th>
                  {choices.map((o) => (
                    <td key={o.id}>
                      {
                        (
                          {
                            Price: money(o.price),
                            Visits: o.visits,
                            'Time per visit': o.minutes + ' min',
                            Validity: o.validity + ' days',
                            'Cost per visit': money(o.price / o.visits),
                            Includes: o.includes.join(', '),
                            Booking: (
                              <ActionLink href={'/patient/book?offer=' + o.id}>Book</ActionLink>
                            ),
                          } as Record<string, ReactNode>
                        )[row]
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
export function ServicePage({ id, doctorId }: { id: string; doctorId?: string }) {
  const { offer, doctor, location } = usePatient();
  const item = offer(id);
  if (!item || item.inactive) return <Missing />;
  const pkg = item.visits > 1;
  const provider = doctorId && item.doctorIds.includes(doctorId) ? doctor(doctorId) : null;
  return (
    <div className="mx-auto max-w-flow">
      <PageTitle
        title={item.name}
        back={[
          provider
            ? '/patient/doctors/' + provider.id
            : '/patient/services' + (pkg ? '?tab=packages' : ''),
          provider ? provider.name : 'Services & packages',
        ]}
      />
      <div className="pair">
        <section className="panel space-y-5">
          <ServiceIcon offer={item} />
          <p>{item.description}</p>
          <Summary
            items={[
              [pkg ? 'Package price' : 'Price', money(item.price)],
              ['Duration', item.minutes + ' minutes per visit'],
              ...(pkg
                ? ([
                    ['Visits', item.visits],
                    ['Valid for', item.validity + ' days from first scheduled visit'],
                  ] as [string, ReactNode][])
                : []),
            ]}
          />
          <h2 className="title">Included in each visit</h2>
          <ul className="space-y-3">
            {item.includes.map((text) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <Check size={18} />
                {text}
              </li>
            ))}
          </ul>
          <p className="muted flex items-center gap-2">
            <MapPin size={18} />
            {location}
          </p>
          <ActionLink
            href={'/patient/book?offer=' + id + (provider ? '&doctor=' + provider.id : '')}
          >
            {pkg ? 'Book first visit' : 'Book appointment'}
          </ActionLink>
        </section>
        <section className="panel">
          <h2 className="title">Available doctors</h2>
          {item.doctorIds.map((doctorId) => (
            <Link
              key={doctorId}
              className="row hover:underline"
              href={'/patient/doctors/' + doctorId}
            >
              <Portrait person={doctor(doctorId)} />
              {doctor(doctorId).name}
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
export function Packages() {
  const { patient } = usePatient();
  return (
    <>
      <PageTitle title="My packages">
        <ActionLink href="/patient/services?tab=packages">Explore packages</ActionLink>
      </PageTitle>
      {patient.passes.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {patient.passes.map((p) => (
            <PassRow key={p.id} pass={p} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No packages yet"
          detail="Book a package to see its remaining visits here."
        />
      )}
    </>
  );
}
