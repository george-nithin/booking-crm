'use client';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import {
  dayKey,
  offset,
  displayDate,
  displayTime,
  status,
  money,
  usablePasses,
  type Outcome,
  type PatientService,
} from '@/lib/patient';
import { Calendar, SlotPicker } from '../scheduling';
import { Button, SelectField } from '../ui';
import { usePatient, useAction } from './context';
import { DoctorCard, OfferCard } from './catalog';
import { Message, Missing, PageTitle, Portrait, Summary } from './shared';

export type Start = { doctor?: string; offer?: string; move?: string; credit?: string };
type Availability = Awaited<ReturnType<PatientService['availability']>>;
type Timing = { date: string; time: string };
function Schedule({
  doctorId,
  when,
  change,
  max,
}: {
  doctorId: string;
  when: Timing;
  change: (when: Timing) => void;
  max: string;
}) {
  const { availability, doctor, location } = usePatient();
  const [result, setResult] = useState<Availability>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const { date, time } = when;
  useEffect(() => {
    let active = true;
    setResult(undefined);
    setFailed(false);
    availability(doctorId, date)
      .then((res) => {
        if (active) setResult(res);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [availability, doctorId, date, retry]);
  const person = doctor(doctorId);
  const alternatives = result?.alternatives.filter((a) => a.date <= max);
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <section className="panel">
        <Calendar
          key={date.slice(0, 7)}
          min={dayKey()}
          max={max}
          selected={date}
          onSelect={(date) => change({ date, time: '' })}
        />
      </section>
      <section className="panel space-y-5">
        <div className="flex items-center gap-3">
          <Portrait person={person} />
          <div>
            <h2 className="title">{person.name}</h2>
            <p className="muted">{location}</p>
          </div>
        </div>
        <p className="font-semibold" aria-live="polite">
          {displayDate(date, true)}
        </p>
        {result && !result.slots.some((s) => s.available) ? (
          <div className="space-y-3">
            <p role="status" className="rounded-md bg-warning-soft p-3 text-sm text-warning">
              This doctor is unavailable on the selected date.
            </p>
            {alternatives?.length ? (
              <>
                <h3 className="font-medium">Alternative slots</h3>
                {alternatives.map((a) => (
                  <button key={a.date} className="choice w-full" onClick={() => change(a)}>
                    {displayDate(a.date, true)} · {displayTime(a.time)}
                    <ChevronRight size={16} />
                  </button>
                ))}
              </>
            ) : (
              <p className="muted">Select another date in the calendar.</p>
            )}
          </div>
        ) : (
          <SlotPicker
            slots={result?.slots || []}
            loading={!result && !failed}
            error={failed ? 'Unable to load times.' : ''}
            onRetry={() => setRetry((n) => n + 1)}
            selected={time}
            onSelect={(time) => change({ date, time })}
          />
        )}
        <p className="muted">Times are shown in your local time.</p>
      </section>
    </div>
  );
}

function Steps({ labels, step }: { labels: string[]; step: number }) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      {labels.map((name, i) => (
        <li
          key={name}
          aria-current={step === i ? 'step' : undefined}
          className="flex items-center gap-2 text-sm font-medium"
        >
          <span
            className={
              'grid size-8 place-items-center rounded-full ' +
              (step === i
                ? 'bg-ink text-white'
                : i < step
                  ? 'bg-primary text-ink'
                  : 'bg-white text-gray-500')
            }
          >
            {i < step ? <Check size={16} /> : i + 1}
          </span>
          <span className={step === i ? '' : 'hidden sm:inline'}>{name}</span>
          {i < labels.length - 1 && <span className="hidden h-px w-8 bg-gray-200 sm:block" />}
        </li>
      ))}
    </ol>
  );
}

export function BookingFlow({ start }: { start: Start }) {
  const { patient, doctor, offer, offers, location, submit, cancellation } = usePatient();
  const router = useRouter();
  const moving = patient.bookings.find((b) => b.id === start.move);
  const pass = usablePasses(patient, offers).find((p) => p.id === start.credit);
  const fixed = moving || pass;
  const [service, setService] = useState(fixed?.offerId || start.offer || '');
  const [provider, setProvider] = useState(moving?.doctorId || start.doctor || '');
  const [step, setStep] = useState(service ? (provider ? 2 : 1) : 0);
  const [when, setWhen] = useState<Timing>({ date: dayKey(), time: '' });
  const [outcome, setOutcome] = useState<Outcome>('paid');
  const [payment, setPayment] = useState('Mock card');
  const [openingResult, setOpeningResult] = useState(false);
  const { run, error, busy } = useAction();
  const [issue, setIssue] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef(step);
  useLayoutEffect(() => {
    if (lastStep.current !== step) heading.current?.focus();
    lastStep.current = step;
  }, [step]);
  const item = offer(service),
    person = doctor(provider);
  const passLimit = (pass || patient.passes.find((p) => p.id === (moving?.creditId || moving?.id)))
    ?.expires;
  const max = passLimit && passLimit < offset(90) ? passLimit : offset(90);
  const reviewing = step === 3;
  const title = moving
    ? 'Reschedule appointment'
    : pass
      ? 'Book a package visit'
      : 'Book appointment';
  const labels = ['Service or package', 'Doctor', 'Date & time', fixed ? 'Review' : 'Payment'];
  const hasSelectedDoctor = !!start.doctor && !fixed;
  const visibleOffers = offers.filter(
    (o) => !o.inactive && (!hasSelectedDoctor || o.doctorIds.includes(start.doctor!)),
  );
  if (openingResult) return <p role="status">Opening booking details…</p>;
  if (
    (start.move && (!moving || moving.visitStage || status(moving) !== 'confirmed')) ||
    (start.credit && !pass) ||
    (service && (!item || item.inactive)) ||
    (provider && (!person || person.inactive)) ||
    (item && provider && !item.doctorIds.includes(provider))
  )
    return <Missing />;
  function go(next: number) {
    setIssue('');
    setStep(next);
  }
  function chooseOffer(id: string) {
    setService(id);
    setProvider(start.doctor || '');
    setWhen({ date: dayKey(), time: '' });
    go(start.doctor ? 2 : 1);
  }
  function back() {
    if (step === 3) go(2);
    else if (step === 2 && !moving) go(hasSelectedDoctor ? 0 : 1);
    else if (step === 1 && !pass) {
      setProvider('');
      go(0);
    } else
      router.push(
        moving
          ? '/patient/bookings/' + moving.id
          : pass
            ? '/patient/packages'
            : start.doctor
              ? '/patient/doctors/' + start.doctor
              : '/patient',
      );
  }
  function finish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!when.time || !item || !person || !reviewing) {
      setIssue('Choose a service, doctor and time.');
      return;
    }
    void run(async () => {
      const id = await submit(
        moving
          ? { type: 'move', id: moving.id, ...when }
          : {
              type: 'book',
              method: payment,
              outcome,
              selection: { doctorId: provider, offerId: service, ...when, creditId: pass?.id },
            },
      );
      setOpeningResult(true);
      router.replace('/patient/confirmation/' + id + (moving ? '?moved=yes' : ''));
    });
  }
  return (
    <div className={step >= 2 ? 'mx-auto max-w-flow' : ''}>
      <PageTitle title={title}>
        <Button variant="secondary" disabled={busy} onClick={back}>
          <ArrowLeft size={16} />
          Back
        </Button>
      </PageTitle>
      <Steps labels={labels} step={step} />
      <h2 ref={heading} tabIndex={-1} className="title mb-4 focus:outline-none">
        {
          [
            'Choose a service or package' + (person ? ' with ' + person.name : ''),
            'Choose a doctor',
            item?.name + ' · ' + item?.minutes + ' min',
            'Review your appointment',
          ][step]
        }
      </h2>
      {step === 0 && (
        <div className="listing">
          {visibleOffers.map((o) => (
            <OfferCard key={o.id} item={o}>
              <Button
                variant="dark"
                aria-label={'Select ' + o.name}
                onClick={() => chooseOffer(o.id)}
              >
                Select <ArrowRight size={16} />
              </Button>
            </OfferCard>
          ))}
        </div>
      )}
      {step === 1 && (
        <div className="listing">
          {item.doctorIds.map((id) => (
            <DoctorCard person={doctor(id)} key={id}>
              <Button
                variant="dark"
                aria-label={'Select doctor ' + doctor(id).name}
                onClick={() => {
                  setProvider(id);
                  setWhen({ date: dayKey(), time: '' });
                  go(2);
                }}
              >
                Select doctor <ArrowRight size={16} />
              </Button>
            </DoctorCard>
          ))}
        </div>
      )}
      {step === 2 && (
        <>
          {moving && (
            <p className="muted mb-4">
              Current appointment · {displayDate(moving.date)} at {displayTime(moving.time)}
            </p>
          )}
          <Schedule doctorId={provider} when={when} change={setWhen} max={max} />
          <div className="mt-5 flex flex-wrap items-center justify-end gap-4">
            <p className="muted" role="status">
              {when.time
                ? displayDate(when.date) + ' · ' + displayTime(when.time)
                : 'Choose a time to continue'}
            </p>
            <Button variant="dark" disabled={!when.time} onClick={() => go(3)}>
              Continue <ArrowRight size={16} />
            </Button>
          </div>
        </>
      )}
      {reviewing && (
        <form className="grid items-start gap-5 md:grid-cols-2" onSubmit={finish}>
          <section className="panel space-y-6">
            <div className="flex items-center gap-3">
              <Portrait person={person} />
              <div>
                <p className="title">{person.name}</p>
                <p className="muted">{person.specialty}</p>
              </div>
            </div>
            <Summary
              items={[
                ['Patient', patient.profile.name],
                ['Booking', item.name],
                ['Date', displayDate(when.date, true)],
                ['Time', displayTime(when.time)],
                ['Location', location],
                ['Duration', item.minutes + ' min'],
              ]}
            />
            <p className="muted">
              {cancellation?.notice
                ? 'Cancellations require at least ' + cancellation.notice + ' hours of notice.'
                : 'You can cancel before the appointment starts.'}{' '}
              A used package is non-refundable.
            </p>
          </section>
          <section className="panel space-y-5">
            <p className="flex flex-wrap items-center justify-between gap-3 font-medium">
              Total due <strong className="text-2xl">{money(fixed ? 0 : item.price)}</strong>
            </p>
            {fixed ? (
              <p>
                {moving
                  ? 'Your original booking will be updated at no extra cost.'
                  : 'One visit will be deducted from your package.'}
              </p>
            ) : (
              <>
                {item.visits > 1 && (
                  <p className="muted">
                    Includes this visit and {item.visits - 1} more within {item.validity} days.
                  </p>
                )}
                <SelectField
                  label="Payment method"
                  value={payment}
                  onChange={(e) => setPayment(e.target.value)}
                  required
                >
                  <option>Mock card</option>
                  <option>Mock UPI</option>
                </SelectField>
                <SelectField
                  label="Simulated payment result"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value as Outcome)}
                  required
                >
                  <option value="paid">Success</option>
                  <option value="failed">Failure</option>
                  <option value="pending">Pending</option>
                </SelectField>
                <p className="muted">Demo payment using {payment}. No money will be charged.</p>
              </>
            )}
            <Message error={issue || error} />
            <Button className="w-full" loading={busy} variant="dark" type="submit">
              {moving ? 'Confirm reschedule' : pass ? 'Confirm visit' : 'Pay ' + money(item.price)}
            </Button>
          </section>
        </form>
      )}
    </div>
  );
}
