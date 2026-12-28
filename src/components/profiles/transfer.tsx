'use client';
import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import type { Handoff } from '@/lib/doctor';
import type { PatientChart } from '@/lib/profiles';
import { displayDate, displayTime } from '@/lib/patient';
import { Modal } from '../feedback';
import { Button, Checkbox, SelectField, TextField } from '../ui';
import { Portrait, Message } from '../patient/shared';
import { useAction } from '../patient/context';

export type TransferAction = (handoff: Handoff) => Promise<void>;
export function CareOwner({ chart, transfer }: { chart: PatientChart; transfer?: TransferAction }) {
  const [show, open] = useState(false);
  const { patient, doctors, transfers } = chart;
  const owner = patient.ownerId;
  if (!owner) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div>
        <p className="text-sm">
          <span className="text-gray-500">Assigned doctor · </span>
          <strong>{doctors[owner]}</strong>
        </p>
        {transfers.length > 0 && (
          <details className="text-sm">
            <summary className="inline-link cursor-pointer">
              Transfer history ({transfers.length})
            </summary>
            {transfers.map((t) => (
              <div key={t.id} className="mb-3">
                <p>
                  {displayDate(t.date)} · {doctors[t.from]} → {doctors[t.to]}
                </p>
                {t.reason && <p className="muted">{t.reason}</p>}
              </div>
            ))}
          </details>
        )}
      </div>
      {transfer && (
        <Button variant="secondary" onClick={() => open(true)}>
          <ArrowRightLeft size={16} />
          Transfer patient
        </Button>
      )}
      {show && transfer && (
        <TransferForm chart={chart} from={owner} save={transfer} close={() => open(false)} />
      )}
    </div>
  );
}
function TransferForm({
  chart,
  from,
  save,
  close,
}: {
  chart: PatientChart;
  from: string;
  save: TransferAction;
  close: () => void;
}) {
  const { patient, doctors, owned, candidates } = chart;
  const [to, choose] = useState('');
  const selected = candidates.find((c) => c.doctor.id === to);
  const { run, busy, error, clearError } = useAction();
  const active = owned.some((v) => v.state === 'In consultation');
  return (
    <Modal open title="Transfer patient" onClose={close}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void run(async () => {
            await save({
              from,
              to,
              patientId: patient.id,
              reason: String(form.get('handover')).trim(),
              appointments: form.getAll('move').map(String),
            });
            close();
          });
        }}
      >
        <div>
          <p className="font-semibold">{patient.name}</p>
          <p className="muted">
            {patient.id} · Currently with {doctors[from]}
          </p>
        </div>
        {active ? (
          <p role="alert">Finish the consultation before transferring care.</p>
        ) : !candidates.length ? (
          <p role="status">No other active doctors are available.</p>
        ) : (
          <>
            <SelectField
              required
              label="Receiving doctor"
              value={to}
              onChange={(e) => {
                choose(e.target.value);
                clearError();
              }}
            >
              <option value="">Choose a doctor</option>
              {candidates.map(({ doctor: d }) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.specialty}
                </option>
              ))}
            </SelectField>
            {selected && (
              <div className="flex items-center gap-3 rounded-lg bg-primary-soft p-3">
                <Portrait person={selected.doctor} className="size-12" />
                <p className="text-sm">
                  {selected.doctor.name} will take over ongoing care, open cases and follow-ups.
                  Past visits keep their original doctor.
                </p>
              </div>
            )}
            {selected && owned.length > 0 && (
              <fieldset key={to}>
                <legend className="text-sm font-medium">Move appointments with this patient</legend>
                <p className="muted mt-1">
                  Only selected visits move. Times and payment details stay the same.
                </p>
                {owned.map((a) => (
                  <div className="border-b border-gray-100 py-1" key={a.id}>
                    <Checkbox
                      name="move"
                      value={a.id}
                      disabled={!!selected.issues[a.id]}
                      label={
                        a.kind +
                        ' · ' +
                        displayDate(a.date) +
                        ' · ' +
                        displayTime(a.time) +
                        ' · ' +
                        a.state
                      }
                    />
                    {selected.issues[a.id] && (
                      <p className="mb-2 text-xs text-warning">
                        {selected.issues[a.id]} · Stays with {doctors[from]}
                      </p>
                    )}
                  </div>
                ))}
              </fieldset>
            )}
            <TextField
              id="handover"
              label="Reason for transfer"
              required
              maxLength={240}
              pattern=".*\S.*"
              placeholder="Continuity of care"
            />
          </>
        )}
        <Message error={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          {!active && !!candidates.length && (
            <Button variant="dark" loading={busy} disabled={!selected}>
              Confirm transfer
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
