// Create / edit employer form in a modal, with client-side validation.
// Create and edit use the same fields (POST vs PUT).

import { cloneElement, isValidElement, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import { COMMON_INDUSTRY_SECTORS } from '../../constants/employer';

function emptyForm() {
  return {
    companyName: '',
    industrySector: '',
    address: '',
    contactPerson: '',
    apprenticeshipCapacity: '',
  };
}

function fromEmployer(e) {
  return {
    companyName: e.companyName ?? '',
    industrySector: e.industrySector ?? '',
    address: e.address ?? '',
    contactPerson: e.contactPerson ?? '',
    apprenticeshipCapacity: e.apprenticeshipCapacity ?? '',
  };
}

function validate(form) {
  const e = {};
  if (!form.companyName.trim()) e.companyName = 'Company name is required';
  if (!form.industrySector.trim()) e.industrySector = 'Industry sector is required';
  if (!form.address.trim()) e.address = 'Address is required';
  if (!form.contactPerson.trim()) e.contactPerson = 'Contact person is required';
  const cap = String(form.apprenticeshipCapacity).trim();
  if (cap === '') e.apprenticeshipCapacity = 'Capacity is required';
  else if (!/^\d+$/.test(cap) || Number(cap) < 1)
    e.apprenticeshipCapacity = 'Capacity must be a whole number greater than 0';
  return e;
}

export default function EmployerFormModal({ employer, onClose, onSubmit }) {
  const isEdit = Boolean(employer);
  const [form, setForm] = useState(() => (isEdit ? fromEmployer(employer) : emptyForm()));
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;

  const set = (f, v) => setForm((s) => ({ ...s, [f]: v }));
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(Object.keys(form).reduce((a, k) => ({ ...a, [k]: true }), {}));
    if (!isValid) return;

    const payload = {
      companyName: form.companyName.trim(),
      industrySector: form.industrySector.trim(),
      address: form.address.trim(),
      contactPerson: form.contactPerson.trim(),
      apprenticeshipCapacity: Number(form.apprenticeshipCapacity),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Edit Employer' : 'Register Employer'} onClose={onClose} size="lg">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__grid">
          <Field label="Company Name" error={err('companyName')} required>
            <input
              type="text"
              className="field__input"
              value={form.companyName}
              onChange={(e) => set('companyName', e.target.value)}
              onBlur={() => blur('companyName')}
              aria-invalid={Boolean(err('companyName'))}
            />
          </Field>

          <Field label="Industry Sector" error={err('industrySector')} required>
            <input
              type="text"
              className="field__input"
              list="industry-sectors"
              value={form.industrySector}
              onChange={(e) => set('industrySector', e.target.value)}
              onBlur={() => blur('industrySector')}
              aria-invalid={Boolean(err('industrySector'))}
            />
            <datalist id="industry-sectors">
              {COMMON_INDUSTRY_SECTORS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>

          <Field label="Contact Person" error={err('contactPerson')} required>
            <input
              type="text"
              className="field__input"
              value={form.contactPerson}
              onChange={(e) => set('contactPerson', e.target.value)}
              onBlur={() => blur('contactPerson')}
              aria-invalid={Boolean(err('contactPerson'))}
            />
          </Field>

          <Field label="Apprenticeship Capacity" error={err('apprenticeshipCapacity')} required>
            <input
              type="number"
              min="1"
              className="field__input"
              value={form.apprenticeshipCapacity}
              onChange={(e) => set('apprenticeshipCapacity', e.target.value)}
              onBlur={() => blur('apprenticeshipCapacity')}
              aria-invalid={Boolean(err('apprenticeshipCapacity'))}
            />
          </Field>

          <Field label="Address" error={err('address')} required full>
            <textarea
              className="field__input"
              rows={2}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              onBlur={() => blur('address')}
              aria-invalid={Boolean(err('address'))}
            />
          </Field>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={!isValid || submitting}
            aria-busy={submitting}
          >
            {submitting && <Spinner size={16} inline label="Saving" />}
            {isEdit ? 'Save Changes' : 'Register Employer'}
          </button>
        </div>
      </form>
    </Modal>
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
      {isValidElement(children)
        ? cloneElement(children, { id, 'aria-describedby': error ? `${id}-error` : undefined })
        : children}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
