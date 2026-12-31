'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { REDEMPTION_REASON } from '@/lib/contact-inquiry';
import { REDEMPTION_CONTACT_EMAIL } from '@/lib/redemption';
import { Honeypot } from '@/components/contact/Honeypot';
import { TextAreaField, TextField } from '@/components/contact/fields';

const GENERIC_ERROR = `Something went wrong. Please try again or email ${REDEMPTION_CONTACT_EMAIL}.`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Fields = {
  redemptionCode: string;
  whatnotOrderNumber: string;
  whatnotUsername: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
  honeypot: string;
};
type Errors = Partial<Record<keyof Fields, string>>;

const EMPTY: Fields = {
  redemptionCode: '',
  whatnotOrderNumber: '',
  whatnotUsername: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  message: '',
  honeypot: '',
};

function validate(f: Fields): Errors {
  const errors: Errors = {};
  if (!f.redemptionCode.trim()) errors.redemptionCode = 'Enter the code printed on your card.';
  if (!f.whatnotOrderNumber.trim()) errors.whatnotOrderNumber = 'Enter your Whatnot order number.';
  if (!f.whatnotUsername.trim()) errors.whatnotUsername = 'Enter your Whatnot username.';
  if (!f.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!f.lastName.trim()) errors.lastName = 'Enter your last name.';
  if (!EMAIL_RE.test(f.email.trim())) errors.email = 'Enter a valid email address.';
  if (!f.phone.trim()) errors.phone = 'Enter a phone number.';
  return errors;
}

/**
 * The /redeem form. Posts to /api/contact as reason REDEMPTION, so it gets the
 * same rate limit, spam checks and save-then-email handling as the other
 * forms. The code is NOT validated here or on the server: a person checks it.
 */
export function RedemptionForm() {
  const [form, setForm] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(false);
  // False until hydrated: a pre-hydration native submit would drop the request
  // and put the code and contact details in the URL.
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
          reason: REDEMPTION_REASON,
          redemptionCode: form.redemptionCode,
          whatnotOrderNumber: form.whatnotOrderNumber,
          whatnotUsername: form.whatnotUsername,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          message: form.message,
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
      <div data-redemption-success className="mt-8 rounded-lg border border-green-500/20 bg-green-500/10 p-6">
        <h2 className="text-lg font-semibold text-green-400">Thanks, we got your request</h2>
        <p className="mt-2 text-green-300">
          Next, email a photo of your redemption card to{' '}
          <a href={`mailto:${REDEMPTION_CONTACT_EMAIL}`} className="underline">
            {REDEMPTION_CONTACT_EMAIL}
          </a>
          . Our team will review your request, verify your ID and reach out by email or phone.
        </p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="relative mt-8 space-y-6">
      <Honeypot value={form.honeypot} onChange={(v) => set('honeypot', v)} />

      <TextField id="redemptionCode" label="Redemption code" placeholder="Printed on your card" maxLength={40} value={form.redemptionCode} onChange={(v) => set('redemptionCode', v)} error={errors.redemptionCode} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <TextField id="whatnotOrderNumber" label="Whatnot order number" maxLength={60} value={form.whatnotOrderNumber} onChange={(v) => set('whatnotOrderNumber', v)} error={errors.whatnotOrderNumber} />
        <TextField id="whatnotUsername" label="Whatnot username" maxLength={100} value={form.whatnotUsername} onChange={(v) => set('whatnotUsername', v)} error={errors.whatnotUsername} />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <TextField id="firstName" label="First name" autoComplete="given-name" maxLength={120} value={form.firstName} onChange={(v) => set('firstName', v)} error={errors.firstName} />
        <TextField id="lastName" label="Last name" autoComplete="family-name" maxLength={120} value={form.lastName} onChange={(v) => set('lastName', v)} error={errors.lastName} />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <TextField id="email" label="Email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={(v) => set('email', v)} error={errors.email} />
        <TextField id="phone" label="Phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={(v) => set('phone', v)} error={errors.phone} />
      </div>
      <TextAreaField id="message" label="Anything else we should know?" optional maxLength={2000} value={form.message} onChange={(v) => set('message', v)} error={errors.message} />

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

      <p className="text-xs text-slate-400">
        Submitting this form is a request, not an approval. Every redemption is reviewed by our team. See the{' '}
        <a href="#terms" className="text-gold hover:underline">redemption terms</a> below.
      </p>

      <button
        type="submit"
        disabled={!ready || submitting}
        className="w-full rounded-md bg-gold px-6 py-3 font-medium text-black hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Sending…' : 'Submit redemption request'}
      </button>
    </form>
  );
}
