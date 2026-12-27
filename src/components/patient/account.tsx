'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { dayKey, type Profile } from '@/lib/patient';
import { useAction, useSession, usePatient } from './context';
import { Message, Brand, PageTitle } from './shared';
import { TextField, Button, ActionLink } from '../ui';

function Email({ value, readOnly }: { value?: string; readOnly?: boolean }) {
  return (
    <TextField
      id="email"
      label="Email address"
      type="email"
      defaultValue={value}
      autoComplete="email"
      maxLength={100}
      readOnly={readOnly}
      required
    />
  );
}
function Name({ value }: { value?: string }) {
  return (
    <TextField
      id="name"
      label="Full name"
      autoComplete="name"
      defaultValue={value}
      pattern=".*\S.*"
      title="Enter your name"
      maxLength={60}
      required
    />
  );
}
const titles = { login: 'Sign in', signup: 'Create account', reset: 'Reset password' };
export function Auth({ mode }: { mode: keyof typeof titles }) {
  const { authenticate, resetCode } = useSession();
  const router = useRouter();
  const { run, busy, error } = useAction();
  const [code, setCode] = useState('');
  const [done, setDone] = useState(false);
  const reset = mode === 'reset',
    login = mode === 'login';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) || '');
    void run(async () => {
      const email = value('email'),
        password = value('password');
      if (reset && !code) {
        setCode(await resetCode(email));
        return;
      }
      if (!login && password !== value('confirmation')) throw Error('Passwords must match.');
      if (reset) {
        await authenticate({ type: 'reset', email, password, code: value('code') });
        setDone(true);
      } else {
        await authenticate({ type: mode, email, password, name: value('name') });
        router.replace('/patient');
      }
    });
  }
  return (
    <main className="portal flex min-h-screen flex-col items-center gap-6 py-10">
      <Brand />
      <div className="panel w-full max-w-form space-y-5 sm:p-8">
        <h1 className="heading">{titles[mode]}</h1>
        {done ? (
          <>
            <Message success="Password updated. You can sign in now." />
            <ActionLink href="/patient/login">Sign in</ActionLink>
          </>
        ) : (
          <>
            <p className="muted">
              This demo stores data in this browser. Use fictional details and a test password.
            </p>
            <form className="space-y-4" onSubmit={submit}>
              {mode === 'signup' && <Name />}
              <Email readOnly={!!code} />
              {code && (
                <>
                  <p role="status" className="rounded-md bg-primary-soft p-3 text-sm">
                    Your simulated email code is <strong>{code}</strong>. It expires in 10 minutes.
                  </p>
                  <TextField
                    label="Verification code"
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    required
                  />
                  <Button type="button" variant="ghost" onClick={() => setCode('')}>
                    Request a new code
                  </Button>
                </>
              )}
              {(!reset || code) && (
                <>
                  <TextField
                    label={
                      login
                        ? 'Password'
                        : (reset ? 'New password' : 'Password') + ' (8+ characters)'
                    }
                    id="password"
                    type="password"
                    autoComplete={login ? 'current-password' : 'new-password'}
                    minLength={8}
                    maxLength={128}
                    required
                  />
                  {!login && (
                    <TextField
                      label="Confirm password"
                      id="confirmation"
                      type="password"
                      autoComplete="new-password"
                      required
                    />
                  )}
                </>
              )}
              <Message error={error} />
              <Button type="submit" className="w-full" variant="dark" loading={busy}>
                {reset && !code ? 'Get reset code' : titles[mode]}
              </Button>
            </form>
            {login && (
              <Button
                className="w-full"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await authenticate({ type: 'demo' });
                    router.replace('/patient');
                  })
                }
              >
                Open demo account
              </Button>
            )}
            <div className="flex flex-wrap justify-between">
              {login ? (
                <>
                  <Link className="inline-link" href="/patient/reset">
                    Forgot password?
                  </Link>
                  <Link className="inline-link" href="/patient/signup">
                    Sign up
                  </Link>
                </>
              ) : (
                <Link className="inline-link" href="/patient/login">
                  Back to sign in
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
export function ProfileForm() {
  const {
    patient: { profile },
    submit,
  } = usePatient();
  const { busy, run, error } = useAction();
  const [saved, setSaved] = useState(false);
  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const profile: Profile = {
      name: String(form.get('name')),
      email: String(form.get('email')),
      phone: String(form.get('phone')),
      dob: String(form.get('dob')),
    };
    void run(async () => {
      await submit({ type: 'update', profile });
      setSaved(true);
    });
  }
  return (
    <div className="mx-auto max-w-reading">
      <PageTitle title="My profile" back={['/patient', 'Overview']} />
      <form onSubmit={update} onChange={() => setSaved(false)} className="panel space-y-6">
        <p className="muted">
          Use fictional details for this demo. Changes are saved in this browser.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Name value={profile.name} />
          <Email value={profile.email} />
          <TextField
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            id="phone"
            defaultValue={profile.phone}
            pattern="[+]?[0-9]([ ]?[0-9]){6,14}"
            title="Enter 7 to 15 digits, with optional spaces and country prefix"
          />
          <TextField
            label="Date of birth (optional)"
            type="date"
            min="1900-01-01"
            max={dayKey()}
            defaultValue={profile.dob}
            id="dob"
          />
        </div>
        <Message error={error} success={saved ? 'Profile saved.' : ''} />
        <div className="flex flex-wrap justify-between gap-3">
          <Button loading={busy} variant="dark">
            Save changes
          </Button>
          <Link className="inline-link" href="/patient/reset">
            Reset password
          </Link>
        </div>
      </form>
    </div>
  );
}
