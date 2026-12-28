'use client';
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { dayKey, displayDate, displayTime, money } from '@/lib/patient';
import type { Transaction } from '@/lib/admin';
import { Badge, Button } from '../ui';
import { PageTitle, Message, Summary } from '../patient/shared';
import { PaymentBadge, hasInvoice, InvoiceDocument } from '../patient/records';
import { Modal } from '../feedback';
import { Line, SearchTable, Tabs, useAdmin, useSave } from './common';

type Section = 'payments' | 'invoices' | 'refunds' | 'purchases';
export function Finance({ section, find }: { section: Section; find: string }) {
  const { data, patient, offer } = useAdmin();
  const [id, select] = useState('');
  const selected = data.payments.find((b) => b.id === id);
  const refunds = section === 'refunds';
  const invoices = section === 'invoices';
  const payments = data.payments
    .filter((b) => (refunds ? !!b.refund : !invoices || hasInvoice(b)))
    .sort((a, b) =>
      refunds ? b.cancelled!.localeCompare(a.cancelled!) : b.created.localeCompare(a.created),
    );
  return (
    <>
      <PageTitle title="Billing" />
      <Tabs
        active={section}
        items={[
          ['payments', 'Payments'],
          ['invoices', 'Invoices'],
          ['refunds', 'Refunds'],
          ['purchases', 'Purchased packages'],
        ]}
      />
      {section === 'purchases' ? (
        <SearchTable
          label="purchased packages"
          initial={find}
          columns={['Package', 'Patient', 'Visits used', 'Expires', 'Status']}
          rows={data.passes.map((p) => {
            const item = offer(p.offerId);
            const name = patient(p.patientId).name;
            const status =
              p.expires < dayKey() ? 'Expired' : p.used >= item.visits ? 'Used up' : 'Active';
            return {
              id: p.id,
              match: [item.name, name, p.id, status].join(' '),
              cells: [
                <Line key="package" title={item.name} detail={p.id} />,
                name,
                p.used + ' of ' + item.visits,
                displayDate(p.expires),
                <Badge
                  key="status"
                  status={status === 'Active' ? 'confirmed' : 'completed'}
                  label={status}
                />,
              ],
            };
          })}
        />
      ) : (
        <SearchTable
          label={section}
          initial={find}
          columns={[
            'Patient',
            refunds ? 'Cancelled' : 'Created',
            'Service',
            'Amount',
            'Status',
            'Details',
          ]}
          rows={payments.map((b) => {
            const name = patient(b.patientId).name;
            const service = offer(b.offerId).name;
            return {
              id: b.id,
              match: [name, b.id, b.patientId, service, b.payment, b.refund].join(' '),
              cells: [
                <Line key="name" title={name} detail={b.id} />,
                displayDate(refunds ? b.cancelled! : b.created),
                service,
                money(b.amount),
                refunds ? (
                  <Badge
                    key="status"
                    status={b.refund === 'Refunded' ? 'confirmed' : 'pending'}
                    label={b.refund}
                  />
                ) : (
                  <PaymentBadge key="payment" booking={b} />
                ),
                <Button key="open" variant="secondary" onClick={() => select(b.id)}>
                  {invoices
                    ? 'Invoice'
                    : refunds && b.payment === 'paid'
                      ? 'Review'
                      : b.payment === 'pending'
                        ? 'Collect'
                        : 'View'}
                </Button>,
              ],
            };
          })}
        />
      )}
      {selected && <PaymentDetails b={selected} invoice={invoices} close={() => select('')} />}
    </>
  );
}
function PaymentDetails({
  b,
  close,
  invoice,
}: {
  b: Transaction;
  close: () => void;
  invoice: boolean;
}) {
  const { patient, doctor, offer, data } = useAdmin();
  const { busy, error, save } = useSave(close);
  const [print, show] = useState(invoice);
  const patientName = patient(b.patientId).name;
  const doctorName = doctor(b.doctorId).name;
  const offerName = offer(b.offerId).name;
  return (
    <Modal open title={print ? 'Invoice' : 'Payment details'} onClose={close} wide={print}>
      {print ? (
        <div className="invoice-print space-y-4">
          <InvoiceDocument
            booking={b}
            patientName={patientName}
            location={data.catalog.location}
            doctorName={doctorName}
            offerName={offerName}
          />
          <Button variant="dark" className="no-print" onClick={() => window.print()}>
            <Printer size={18} />
            Print or save PDF
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Line title={patientName} detail={b.id} />
            <PaymentBadge booking={b} />
          </div>
          <Summary
            items={[
              ['Doctor', doctorName],
              ['Service', offerName],
              ['Appointment', displayDate(b.date) + ' · ' + displayTime(b.time)],
              ['Amount', money(b.amount)],
              ['Payment method', b.method || 'Mock card'],
              ['Refund', b.refund ?? 'None'],
            ]}
          />
          <Message error={error} />
          <div className="flex flex-wrap gap-2">
            {b.payment === 'pending' && (
              <Button
                variant="dark"
                loading={busy}
                onClick={() => save({ type: 'settle', id: b.id }, 'Payment received')}
              >
                Mark {money(b.amount)} as paid
              </Button>
            )}
            {b.refund && b.payment === 'paid' && (
              <Button
                variant="dark"
                loading={busy}
                onClick={() => save({ type: 'refund', id: b.id }, 'Refund issued')}
              >
                Issue refund of {money(b.amount)}
              </Button>
            )}
            {hasInvoice(b) && (
              <Button variant="secondary" onClick={() => show(true)}>
                View invoice
              </Button>
            )}
          </div>
          <p className="muted">All payments and refunds in this demo are simulated.</p>
        </div>
      )}
    </Modal>
  );
}
