'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BUYBACK_REASON, BUYBACK_TERMS } from '@/lib/contact-inquiry';
import { Honeypot } from '@/components/contact/Honeypot';
import { TextAreaField, TextField } from '@/components/contact/fields';

const GENERIC_ERROR = 'Something went wrong. Please try again or email us directly.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Fields = { firstName: string; lastName: string; email: string; phone: string; description: string; honeypot: string };
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = { firstName: '', lastName: '', email: '', phone: '', description: '', honeypot: '' };

function validate(f: Fields): Errors {
  const errors: Errors = {};
  if (!f.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!f.lastName.trim()) errors.lastName = 'Enter your last name.';
  if (!EMAIL_RE.test(f.email.trim())) errors.email = 'Enter a valid email address.';
  if (!f.phone.trim()) errors.phone = 'Enter a phone number.';
  if (!f.description.trim()) errors.description = 'Describe the coins or bullion you want to sell.';
  return errors;
}

/**
 * The /sell buyback form: contact details, a required phone number and a
 * description of the coins. Posts to /api/contact as reason SELLING, so it
 * gets the same rate limit, spam checks and save-then-email handling as the
 * contact form, and arrives under its own "Buyback request" subject.
 */
export function BuybackForm() {
  const [form, setForm] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(false);
  // False until hydrated: a pre-hydration native submit would drop the lead and
  // put name/email/phone in the URL, so the button stays disabled until then.
  const [ready, setReady] = useState(false);

  // Monotonic time since the form mounted; the server flags anything under 3s.
  const loadedAt = useRef<number | null>(null);
  useEffect(() => {
    loadedAt.current = performance.now();
    setReady(true);
  }, []);

  const set = (key: keyof Fields, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const elapsedMs = loadedAt.current === null ? 0 : Math.round(performance.now() - loadedAt.current);
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: BUYBACK_REASON,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          message: form.description,
          honeypot: form.honeypot,
          elapsedMs,
        }),
      });
      if (response.ok) {
        setDone(true);
        return;
      }
      const data = await response.json().catch(() => ({}));
      setSubmitError(typeof data.error === 'string' ? data.error : GENERIC_ERROR);
    } catch {
      setSubmitError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div data-buyback-success className="mt-8 rounded-lg border border-green-500/20 bg-green-500/10 p-6 text-center">
        <h2 className="text-lg font-semibold text-green-400">Thanks, we got your request</h2>
        <p className="mt-2 text-green-300">Our team will review what you have and reach out by phone or email.</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="relative mt-8 space-y-6">
      <Honeypot value={form.honeypot} onChange={(v) => set('honeypot', v)} />

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <TextField id="firstName" label="First name" autoComplete="given-name" maxLength={120} value={form.firstName} onChange={(v) => set('firstName', v)} error={errors.firstName} />
        <TextField id="lastName" label="Last name" autoComplete="family-name" maxLength={120} value={form.lastName} onChange={(v) => set('lastName', v)} error={errors.lastName} />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <TextField id="email" label="Email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(v) => set('email', v)} error={errors.email} />
        <TextField id="phone" label="Phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={(v) => set('phone', v)} error={errors.phone} />
      </div>
      <TextAreaField
        id="description"
        label="What are you selling?"
        placeholder="List every coin or bar: type, year, grade and grading service if certified, and quantity."
        maxLength={10000}
        value={form.description}
        onChange={(v) => set('description', v)}
        error={errors.description}
      />

      {Object.keys(errors).length > 0 && (
        <p className="text-sm text-red-300" role="alert">
          Please fix the highlighted fields.
        </p>
      )}
      {submitError && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4" role="alert">
          <p className="text-sm text-red-300">{submitError}</p>
        </div>
      )}

      <p className="text-xs text-slate-400">{BUYBACK_TERMS}</p>

      <button
        type="submit"
        disabled={!ready || submitting}
        className="w-full rounded-md bg-gold px-6 py-3 font-medium text-black hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Sending…' : 'Request an offer'}
      </button>
    </form>
  );
}
