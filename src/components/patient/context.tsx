'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Catalog, Patient, Identity, Command } from '@/lib/patient';
import { patientService } from '@/lib/services/patient-service';
import { Button } from '../ui';

interface Session extends Catalog {
  user: Patient | null;
  authenticate: (request: Identity) => Promise<void>;
  submit: (request: Command) => Promise<string | undefined>;
  resetCode: typeof patientService.resetCode;
  availability: typeof patientService.availability;
}
const Context = createContext<Session | null>(null);
export function useSession() {
  const value = useContext(Context);
  if (!value) throw Error('Missing patient provider');
  return value;
}
export function usePatient() {
  const session = useSession();
  if (session.user?.role !== 'patient') throw Error('Patient access required');
  return {
    ...session,
    patient: session.user,
    doctor: (id: string) => session.doctors.find((d) => d.id === id)!,
    offer: (id: string) => session.offers.find((o) => o.id === id)!,
  };
}
export function PatientProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [user, setUser] = useState<Patient | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [data, account] = await Promise.all([
        patientService.catalog(),
        patientService.current(),
      ]);
      setUser(account);
      setCatalog(data);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
    const sync = (event: StorageEvent) => {
      if (event.key?.startsWith('careline.')) void load();
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [load]);
  async function authenticate(request: Identity) {
    setUser(await patientService.authenticate(request));
  }
  async function submit(request: Command) {
    const result = await patientService.submit(request);
    setUser(result.patient);
    return result.bookingId;
  }
  if (failed)
    return (
      <main className="portal py-10">
        <p role="alert" className="mb-4">
          We couldn’t open your demo account. Check that browser storage is enabled.
        </p>
        <Button onClick={load}>Try again</Button>
      </main>
    );
  if (!catalog)
    return (
      <p role="status" className="portal py-10">
        Opening Careline…
      </p>
    );
  return (
    <Context.Provider
      value={{
        ...catalog,
        user,
        authenticate,
        submit,
        resetCode: patientService.resetCode,
        availability: patientService.availability,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useAction() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, clearError: () => setError('') };
}
