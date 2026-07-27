// Admin "Add User" — creates a login account of any role via POST /api/users.

import { cloneElement, isValidElement, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import { ROLES } from '../../auth/roles';
import { PHONE_RE } from '../../constants/trainee';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_LIST = Object.values(ROLES);

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Name is required';
  else if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!f.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (!f.password) e.password = 'Password is required';
  else if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (!f.role) e.role = 'Role is required';
  if (!f.phone.trim()) e.phone = 'Phone is required';
  else if (!PHONE_RE.test(f.phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';
  if (String(f.instituteID).trim() === '') e.instituteID = 'Institute ID is required';
  else if (!/^\d+$/.test(String(f.instituteID).trim())) e.instituteID = 'Institute ID must be a number';
  return e;
}

export default function UserFormModal({ defaultRole = '', onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: defaultRole,
    phone: '',
    instituteID: '',
  });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;
  const set = (f, v) => { setForm((s) => ({ ...s, [f]: v })); if (f === 'email') setApiError(''); };
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(Object.keys(form).reduce((a, k) => ({ ...a, [k]: true }), {}));
    setApiError('');
    if (!isValid) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        role: form.role,
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        instituteID: Number(form.instituteID),
      });
    } catch (error) {
      const status = error?.response?.status;
      if (status === 409) setApiError('An account with this email already exists.');
      else if (status === 401 || status === 403) setApiError('You are not authorised to create users.');
      else setApiError(error?.response?.data?.message || 'Failed to create user.');
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Add User" onClose={onClose} size="md">
      <form className="form" onSubmit={handleSubmit} noValidate>
        {apiError && <div className="login__banner login__banner--error" role="alert">{apiError}</div>}
        <div className="form__grid">
          <Field label="Name" error={err('name')} required>
            <input type="text" className="field__input" value={form.name} onChange={(e) => set('name', e.target.value)} onBlur={() => blur('name')} aria-invalid={Boolean(err('name'))} />
          </Field>
          <Field label="Role" error={err('role')} required>
            <select className="field__input" value={form.role} onChange={(e) => set('role', e.target.value)} onBlur={() => blur('role')} aria-invalid={Boolean(err('role'))}>
              <option value="">Select a role…</option>
              {ROLE_LIST.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Email" error={err('email')} required>
            <input type="email" className="field__input" value={form.email} onChange={(e) => set('email', e.target.value)} onBlur={() => blur('email')} aria-invalid={Boolean(err('email'))} />
          </Field>
          <Field label="Phone" error={err('phone')} required>
            <input type="tel" className="field__input" value={form.phone} onChange={(e) => set('phone', e.target.value)} onBlur={() => blur('phone')} aria-invalid={Boolean(err('phone'))} />
          </Field>
          <Field label="Institute ID" error={err('instituteID')} required>
            <input type="number" min="1" className="field__input" value={form.instituteID} onChange={(e) => set('instituteID', e.target.value)} onBlur={() => blur('instituteID')} aria-invalid={Boolean(err('instituteID'))} />
          </Field>
          <Field label="Password" error={err('password')} required>
            <div className="password-field">
              <input id="user-password" type={showPassword ? 'text' : 'password'} className="field__input" value={form.password} onChange={(e) => set('password', e.target.value)} onBlur={() => blur('password')} aria-invalid={Boolean(err('password'))} />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!isValid || submitting} aria-busy={submitting}>
            {submitting && <Spinner size={16} inline label="Creating" />}
            Create User
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, error, required, children }) {
  const id = label.replace(/\s+/g, '-').toLowerCase();
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}{required && <span className="field__req" aria-hidden="true"> *</span>}
      </label>
      {isValidElement(children) && (children.type === 'input' || children.type === 'select')
        ? cloneElement(children, { id, 'aria-describedby': error ? `${id}-error` : undefined })
        : children}
      {error && <p id={`${id}-error`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
