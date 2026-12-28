'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarPlus, ChevronRight, Printer, ReceiptText } from 'lucide-react';
import {
  compareDate,
  displayDate,
  displayTime,
  money,
  status,
  type Booking,
  type Payment,
} from '@/lib/patient';
import { ActionLink, Badge, Button, EmptyState } from '../ui';
import { Modal } from '../feedback';
import { useAction, usePatient } from './context';
import { BookingRows } from './lists';
import { PageTitle, Portrait, Summary, Message, Missing } from './shared';

const paymentLabels: Record<Payment, string> = {
  paid: 'Paid',
  pending: 'Pending',
  failed: 'Failed',
  refunded: 'Refunded',
  covered: 'Package credit',
  void: 'Voided',
};
export function hasInvoice(b: Booking) {
  return ['paid', 'refunded', 'covered'].includes(b.payment);
}
export function PaymentBadge({ booking: b }: { booking: Booking }) {
  const tone = (
    {
      paid: 'confirmed',
      pending: 'pending',
      failed: 'failed',
      refunded: 'completed',
      covered: 'completed',
      void: 'cancelled',
    } as const
  )[b.payment];
  return <Badge status={tone} label={paymentLabels[b.payment]} />;
}

export function Bookings() {
  const { patient } = usePatient();
  const [filter, setFilter] = useState('Upcoming');
  const items = patient.bookings
    .filter((b) => {
      const state = status(b);
      if (filter === 'Upcoming') return state === 'confirmed' || state === 'pending';
      return filter === 'All' || filter.toLowerCase() === state;
    })
    .sort(compareDate);
  if (filter !== 'Upcoming') items.reverse();
  return (
    <>
      <PageTitle title="My bookings">
        <ActionLink href="/patient/book">
          <CalendarPlus size={18} />
          Book appointment
        </ActionLink>
      </PageTitle>
      <div className="mb-5 flex flex-wrap gap-2">
        {['Upcoming', 'Completed', 'Cancelled', 'Failed', 'All'].map((name) => (
          <button
            className="choice"
            key={name}
            aria-pressed={name === filter}
            onClick={() => setFilter(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <section className="panel">
        <h2 className="title mb-2">
          {filter} appointments ({items.length})
        </h2>
        <BookingRows items={items} empty="No matching appointments" />
      </section>
    </>
  );
}

function CancelButton({ booking: b }: { booking: Booking }) {
  const { submit, cancellation } = usePatient();
  const { error, run, busy } = useAction();
  const [open, setOpen] = useState(false);
  if (
    b.payment !== 'pending' &&
    cancellation?.notice &&
    Date.parse(b.date + 'T' + b.time) - Date.now() < cancellation.notice * 3600000
  )
    return <p className="muted">The cancellation deadline has passed. Contact the clinic.</p>;
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Cancel appointment
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Cancel this appointment?">
        <div className="space-y-4">
          <p>
            This will release your slot on {displayDate(b.date)} at {displayTime(b.time)}.
          </p>
          <p className="muted">
            {b.creditId
              ? 'The visit will be returned to your package.'
              : b.payment === 'pending'
                ? 'Your pending payment will be voided.'
                : 'We’ll request a refund of ' +
                  money(b.amount) +
                  ' to the original payment method.'}
          </p>
          <Message error={error} />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep appointment
            </Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={() =>
                void run(async () => {
                  await submit({ type: 'cancel', id: b.id });
                  setOpen(false);
                })
              }
            >
              Confirm cancellation
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function BookingDetail({
  id,
  confirmation = false,
  moved = false,
}: {
  id: string;
  confirmation?: boolean;
  moved?: boolean;
}) {
  const { patient, doctor, offer, location, submit } = usePatient();
  const { run, busy, error } = useAction();
  const b = patient.bookings.find((b) => b.id === id);
  if (!b) return <Missing />;
  const person = doctor(b.doctorId),
    item = offer(b.offerId);
  const state = status(b);
  const title =
    state === 'confirmed'
      ? confirmation
        ? moved
          ? 'Appointment rescheduled'
          : 'Booking confirmed'
        : 'Booking details'
      : state === 'failed'
        ? 'Payment failed'
        : state === 'pending'
          ? 'Payment pending'
          : state === 'completed'
            ? 'Visit details'
            : 'Booking cancelled';
  return (
    <div className="mx-auto max-w-reading">
      <PageTitle title={title} back={['/patient/bookings', 'My bookings']}>
        <Badge status={state} />
      </PageTitle>
      <section className="panel space-y-6">
        <div className="flex items-center gap-4">
          <Portrait person={person} className="size-16" />
          <div>
            <h2 className="title">{person.name}</h2>
            <p className="muted">{person.specialty}</p>
          </div>
        </div>
        <Summary
          items={[
            ['Booking reference', id],
            ['Patient', patient.profile.name],
            ['Date', displayDate(b.date, true)],
            ['Time', displayTime(b.time) + ' · ' + item.minutes + ' min'],
            ['Service or package', item.name],
            ['Location', location],
          ]}
        />
        <div className="row flex-wrap justify-between border-t">
          <div>
            <p className="muted">{b.method || 'Mock card'}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <span className="title">{money(b.amount)}</span>
              <PaymentBadge booking={b} />
            </div>
          </div>
          {hasInvoice(b) && (
            <ActionLink href={'/patient/invoice/' + id} variant="secondary">
              <ReceiptText size={18} />
              View invoice
            </ActionLink>
          )}
        </div>
        {state === 'failed' && (
          <p role="alert">
            No payment was taken and the time was released. Choose an available slot to try again.
          </p>
        )}
        {state === 'pending' && (
          <p role="status">
            We’re holding your slot until the appointment starts. Check payment status to simulate a
            successful payment.
          </p>
        )}
        {state === 'cancelled' && (
          <p role="status">
            {b.refund
              ? 'Refund status · ' + b.refund
              : b.creditId
                ? 'The visit was returned to your package.'
                : 'Payment voided. No money was charged.'}
          </p>
        )}
        <Message error={error} />
        <div className="flex flex-wrap gap-3">
          {state === 'pending' && (
            <Button
              variant="dark"
              loading={busy}
              onClick={() =>
                void run(async () => {
                  await submit({ type: 'settle', id });
                })
              }
            >
              Check payment status
            </Button>
          )}
          {state === 'confirmed' && b.visitStage && (
            <p role="status">
              {b.visitStage === 'Waiting'
                ? 'Checked in · Waiting for the doctor'
                : 'Consultation in progress'}
            </p>
          )}
          {state === 'confirmed' && !b.visitStage && (
            <ActionLink href={'/patient/book?move=' + id}>Reschedule</ActionLink>
          )}
          {!b.visitStage && (state === 'confirmed' || state === 'pending') && (
            <CancelButton booking={b} />
          )}
          {b.refund && <ActionLink href={'/patient/refunds#' + id}>Track refund</ActionLink>}
          {item.visits > 1 && hasInvoice(b) && (
            <ActionLink variant="secondary" href="/patient/packages">
              My packages
            </ActionLink>
          )}
          {(state === 'failed' || state === 'completed' || state === 'cancelled') && (
            <ActionLink
              variant={b.refund ? 'secondary' : 'dark'}
              href={
                b.creditId
                  ? '/patient/packages'
                  : '/patient/book?offer=' + item.id + '&doctor=' + person.id
              }
            >
              {state === 'failed' ? 'Retry payment' : 'Book again'}
            </ActionLink>
          )}
        </div>
      </section>
    </div>
  );
}

export function Invoice({ id }: { id: string }) {
  const { patient, doctor, offer, location } = usePatient();
  const b = patient.bookings.find((b) => b.id === id);
  if (!b || !hasInvoice(b)) return <Missing />;
  return (
    <div className="mx-auto max-w-reading">
      <div className="no-print">
        <PageTitle title="Invoice" back={['/patient/bookings/' + id, 'Booking details']}>
          <Button variant="dark" onClick={() => window.print()}>
            <Printer size={18} />
            Print or save PDF
          </Button>
        </PageTitle>
      </div>
      <InvoiceDocument
        booking={b}
        patientName={patient.profile.name}
        location={location}
        doctorName={doctor(b.doctorId).name}
        offerName={offer(b.offerId).name}
      />
    </div>
  );
}

export function InvoiceDocument({
  booking: b,
  patientName,
  location,
  doctorName,
  offerName,
}: {
  booking: Booking;
  patientName: string;
  location: string;
  doctorName: string;
  offerName: string;
}) {
  return (
    <article className="panel space-y-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="title">Careline · Invoice {b.id}</h2>
          <p className="muted mt-1">{location}</p>
        </div>
        <PaymentBadge booking={b} />
      </div>
      <Summary
        items={[
          ['Billed to', patientName],
          ['Issue date', displayDate(b.created)],
          ['Doctor', doctorName],
          ['Payment method', b.method || 'Mock card'],
        ]}
      />
      <div className="row justify-between border-t">
        <div>
          <p className="font-medium">{offerName}</p>
          <p className="muted">
            {displayDate(b.date)} · {displayTime(b.time)}
          </p>
        </div>
        <p>{money(b.amount)}</p>
      </div>
      <p className="flex items-center justify-between gap-3 font-semibold">
        Total paid <span className="text-2xl">{money(b.amount)}</span>
      </p>
      {b.refund && (
        <p>
          Refund of {money(b.amount)} · {b.refund}
        </p>
      )}
      <p className="muted">Demo invoice for a simulated transaction. No money was charged.</p>
    </article>
  );
}

function Transactions({ refunds = false }: { refunds?: boolean }) {
  const { patient, offer, doctor } = usePatient();
  const items = patient.bookings
    .filter((b) => !refunds || b.refund)
    .sort((a, b) =>
      refunds ? b.cancelled!.localeCompare(a.cancelled!) : b.created.localeCompare(a.created),
    );
  if (!items.length)
    return (
      <EmptyState
        title={refunds ? 'No refunds yet' : 'No payments yet'}
        detail={
          refunds
            ? 'Refunds for cancelled appointments will appear here.'
            : 'Payment attempts and package visits will appear here.'
        }
      />
    );
  return (
    <ul>
      {items.map((b) => (
        <li id={b.id} key={b.id} className="border-b border-gray-100 last:border-0">
          <Link
            className="flex items-center gap-3 rounded-md py-5 hover:bg-gray-50"
            href={
              hasInvoice(b) && !refunds ? '/patient/invoice/' + b.id : '/patient/bookings/' + b.id
            }
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-semibold">{offer(b.offerId).name}</p>
                <p className="muted">
                  {doctor(b.doctorId).name} · {b.id}
                </p>
                <p className="muted">
                  {refunds
                    ? 'Requested ' + displayDate(b.cancelled!)
                    : displayDate(b.created) + ' · ' + (b.method || 'Mock card')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{money(b.amount)}</span>
                {refunds ? (
                  <Badge
                    status={b.refund === 'Refunded' ? 'confirmed' : 'pending'}
                    label={b.refund}
                  />
                ) : (
                  <PaymentBadge booking={b} />
                )}
              </div>
            </div>
            <ChevronRight size={18} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function History({ payments }: { payments: boolean }) {
  const { patient } = usePatient();
  const visits = patient.bookings
    .filter((b) => status(b) === 'completed')
    .sort((a, b) => compareDate(b, a));
  return (
    <>
      <PageTitle title="History">
        <ActionLink href="/patient/refunds" variant="secondary">
          Track refunds <ArrowRight size={16} />
        </ActionLink>
      </PageTitle>
      <div className="mb-5 flex gap-2">
        {['Visits', 'Payments'].map((tab, i) => (
          <ActionLink
            key={tab}
            variant={payments === !!i ? 'dark' : 'secondary'}
            href={'/patient/history' + (i ? '?tab=payments' : '')}
          >
            {tab}
          </ActionLink>
        ))}
      </div>
      <section className="panel space-y-3">
        <h2 className="title">{payments ? 'Payment history' : 'Visit history'}</h2>
        {payments ? <Transactions /> : <BookingRows items={visits} empty="No completed visits" />}
      </section>
    </>
  );
}
export function Refunds() {
  const { cancellation } = usePatient();
  return (
    <div className="mx-auto max-w-reading">
      <PageTitle title="Refunds" back={['/patient/history?tab=payments', 'Payment history']} />
      <section className="panel space-y-3">
        <h2 className="title">Refund status</h2>
        <p className="muted">
          Refunds go back to the original payment method within {cancellation?.days ?? 3} calendar{' '}
          {cancellation?.days === 1 ? 'day' : 'days'}.
        </p>
        <Transactions refunds />
      </section>
    </div>
  );
}
