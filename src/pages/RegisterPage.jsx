// Employer self-registration.
//
// Only employers register themselves; all other roles (Trainee, Assessor,
// PlacementOfficer, StipendAdmin, Admin) are created by an administrator via
// Users → + Add User. This single form captures the company profile AND the
// login account; the backend (POST /api/auth/register-employer) creates the
// Employer company, then the linked Employer user whose instituteID points at
// the new company — so the employer lands on a working dashboard.

import { cloneElement, isValidElement, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useToast } from '../components/toast/ToastContext';
import { registerEmployer } from '../api/auth';
import { COMMON_INDUSTRY_SECTORS } from '../constants/employer';
import { PHONE_RE } from '../constants/trainee';
import './LoginPage.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordIssues(pw) {
  const issues = [];
  if (pw.length < 8) issues.push('at least 8 characters');
  if (!/[A-Z]/.test(pw)) issues.push('an uppercase letter');
  if (!/[0-9]/.test(pw)) issues.push('a number');
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push('a special character');
  return issues;
}

function validate(f) {
  const e = {};

  // Company profile
  if (!f.companyName.trim()) e.companyName = 'Company name is required';
  if (!f.industrySector.trim()) e.industrySector = 'Industry sector is required';
  if (!f.address.trim()) e.address = 'Address is required';
  if (!f.contactPerson.trim()) e.contactPerson = 'Contact person is required';
  const cap = String(f.apprenticeshipCapacity).trim();
  if (cap === '') e.apprenticeshipCapacity = 'Capacity is required';
  else if (!/^\d+$/.test(cap) || Number(cap) < 1)
    e.apprenticeshipCapacity = 'Capacity must be a whole number greater than 0';

  // Login account
  if (!f.name.trim()) e.name = 'Your name is required';
  else if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';

  if (!f.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address';

  if (!f.phone.trim()) e.phone = 'Phone is required';
  else if (!PHONE_RE.test(f.phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';

  const pwIssues = passwordIssues(f.password);
  if (!f.password) e.password = 'Password is required';
  else if (pwIssues.length) e.password = `Password needs ${pwIssues.join(', ')}`;

  if (!f.confirmPassword) e.confirmPassword = 'Please confirm your password';
  else if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';

  return e;
}

// Best-effort mapping of a Spring 400 validation body to per-field messages.
function parseApiFieldErrors(data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  if (Array.isArray(data.errors)) {
    data.errors.forEach((er) => {
      const field = er.field || er.fieldName;
      if (field) out[field] = er.defaultMessage || er.message || 'Invalid value';
    });
  } else if (data.fieldErrors && typeof data.fieldErrors === 'object') {
    Object.assign(out, data.fieldErrors);
  } else if (!data.message) {
    Object.entries(data).forEach(([k, v]) => {
      if (typeof v === 'string') out[k] = v;
    });
  }
  return out;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    companyName: '',
    industrySector: '',
    address: '',
    contactPerson: '',
    apprenticeshipCapacity: '',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [apiErrors, setApiErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;

  function set(field, value) {
    setForm((s) => ({ ...s, [field]: value }));
    if (apiErrors[field]) setApiErrors((a) => ({ ...a, [field]: undefined }));
  }
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));
  const err = (f) => apiErrors[f] || (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(Object.keys(form).reduce((a, k) => ({ ...a, [k]: true }), {}));
    setApiErrors({});
    if (!isValid) return;

    setSubmitting(true);
    try {
      await registerEmployer({
        companyName: form.companyName.trim(),
        industrySector: form.industrySector.trim(),
        address: form.address.trim(),
        contactPerson: form.contactPerson.trim(),
        apprenticeshipCapacity: Number(form.apprenticeshipCapacity),
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast.success('Registration successful. Please log in.');
      navigate('/login', { replace: true });
    } catch (error) {
      const status = error?.response?.status;
      if (status === 409) {
        setApiErrors({ email: 'An account with this email already exists' });
      } else if (status === 400) {
        const fieldErrors = parseApiFieldErrors(error.response?.data);
        if (Object.keys(fieldErrors).length) setApiErrors(fieldErrors);
        else toast.error(error.response?.data?.message || 'Please correct the highlighted fields.');
      } else if (status === 404 || status === 501) {
        toast.error('Employer registration is not available yet. Please contact the administrator.');
      } else {
        toast.error('Registration failed. Please try again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card login__card--wide">
        <header className="login__header">
          <div className="login__brand" aria-hidden="true">AT</div>
          <h1 className="login__title">Register as an Employer</h1>
          <p className="login__subtitle">
            Create your company profile and login. Other roles are set up by your administrator.
          </p>
        </header>

        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <h2 className="form__section-title">Company details</h2>
          <div className="form__grid">
            <Field label="Company Name" error={err('companyName')} required>
              <input type="text" className="field__input" autoComplete="organization" value={form.companyName} onChange={(e) => set('companyName', e.target.value)} onBlur={() => blur('companyName')} aria-invalid={Boolean(err('companyName'))} />
            </Field>

            <Field label="Industry Sector" error={err('industrySector')} required>
              <input type="text" className="field__input" list="reg-industry-sectors" value={form.industrySector} onChange={(e) => set('industrySector', e.target.value)} onBlur={() => blur('industrySector')} aria-invalid={Boolean(err('industrySector'))} />
              <datalist id="reg-industry-sectors">
                {COMMON_INDUSTRY_SECTORS.map((s) => <option key={s} value={s} />)}
              </datalist>
            </Field>

            <Field label="Contact Person" error={err('contactPerson')} required>
              <input type="text" className="field__input" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} onBlur={() => blur('contactPerson')} aria-invalid={Boolean(err('contactPerson'))} />
            </Field>

            <Field label="Apprenticeship Capacity" error={err('apprenticeshipCapacity')} required>
              <input type="number" min="1" className="field__input" value={form.apprenticeshipCapacity} onChange={(e) => set('apprenticeshipCapacity', e.target.value)} onBlur={() => blur('apprenticeshipCapacity')} aria-invalid={Boolean(err('apprenticeshipCapacity'))} />
            </Field>

            <Field label="Address" error={err('address')} required full>
              <textarea className="field__input" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} onBlur={() => blur('address')} aria-invalid={Boolean(err('address'))} />
            </Field>
          </div>

          <h2 className="form__section-title">Account details</h2>
          <div className="form__grid">
            <Field label="Your Name" error={err('name')} required>
              <input type="text" className="field__input" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} onBlur={() => blur('name')} aria-invalid={Boolean(err('name'))} />
            </Field>

            <Field label="Email" error={err('email')} required>
              <input type="email" className="field__input" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} onBlur={() => blur('email')} aria-invalid={Boolean(err('email'))} />
            </Field>

            <Field label="Phone" error={err('phone')} required>
              <input type="tel" className="field__input" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} onBlur={() => blur('phone')} aria-invalid={Boolean(err('phone'))} />
            </Field>

            <div className="field" />

            <Field label="Password" error={err('password')} required>
              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="field__input"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  onBlur={() => blur('password')}
                  aria-invalid={Boolean(err('password'))}
                />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </Field>

            <Field label="Confirm Password" error={err('confirmPassword')} required>
              <input
                type={showPassword ? 'text' : 'password'}
                className="field__input"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => set('confirmPassword', e.target.value)}
                onBlur={() => blur('confirmPassword')}
                aria-invalid={Boolean(err('confirmPassword'))}
              />
            </Field>
          </div>

          <button type="submit" className="btn btn--primary login__submit" disabled={!isValid || submitting} aria-busy={submitting}>
            {submitting ? (<><Spinner size={18} inline label="Registering" /><span>Creating account…</span></>) : 'Create Employer Account'}
          </button>
        </form>

        <p className="login__footnote login__footnote--center">
          Already have an account? <Link to="/login" className="login__link">Login</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, error, required, full, children }) {
  const id = label.replace(/\s+/g, '-').toLowerCase();
  return (
    <div className={`field ${full ? 'field--full' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {required && <span className="field__req" aria-hidden="true"> *</span>}
      </label>
      {/* Attach id/aria-describedby to bare inputs/selects; wrapped controls
          (password field) carry their own id. */}
      {isValidElement(children) && (children.type === 'input' || children.type === 'select' || children.type === 'textarea')
        ? cloneElement(children, { id, 'aria-describedby': error ? `${id}-error` : undefined })
        : children}
      {error && <p id={`${id}-error`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
