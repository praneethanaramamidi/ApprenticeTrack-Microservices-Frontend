// Post / edit an apprenticeship vacancy. employerID is supplied by the page
// (the employer's own id) on create; edit sends only the editable fields.

import { cloneElement, isValidElement, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';

function emptyForm() {
  return { tradeRequired: '', vacancyCount: '', stipendOffered: '' };
}
function fromVacancy(v) {
  return {
    tradeRequired: v.tradeRequired ?? '',
    vacancyCount: v.vacancyCount ?? '',
    stipendOffered: v.stipendOffered ?? '',
  };
}

function validate(f) {
  const e = {};
  if (!f.tradeRequired.trim()) e.tradeRequired = 'Trade required is required';
  const count = String(f.vacancyCount).trim();
  if (count === '') e.vacancyCount = 'Vacancy count is required';
  else if (!/^\d+$/.test(count) || Number(count) < 1) e.vacancyCount = 'Must be a whole number greater than 0';
  const stipend = String(f.stipendOffered).trim();
  if (stipend === '') e.stipendOffered = 'Stipend is required';
  else if (!/^\d{1,8}(\.\d{1,2})?$/.test(stipend) || Number(stipend) < 0)
    e.stipendOffered = 'Enter a non-negative amount (max 2 decimals)';
  return e;
}

export default function VacancyFormModal({ vacancy, onClose, onSubmit }) {
  const isEdit = Boolean(vacancy);
  const [form, setForm] = useState(() => (isEdit ? fromVacancy(vacancy) : emptyForm()));
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;
  const set = (f, v) => setForm((s) => ({ ...s, [f]: v }));
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ tradeRequired: true, vacancyCount: true, stipendOffered: true });
    if (!isValid) return;
    setSubmitting(true);
    try {
      await onSubmit({
        tradeRequired: form.tradeRequired.trim(),
        vacancyCount: Number(form.vacancyCount),
        stipendOffered: Number(form.stipendOffered),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Edit Vacancy' : 'Post Vacancy'} onClose={onClose} size="md">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__grid">
          <Field label="Trade Required" error={err('tradeRequired')} required>
            <input type="text" className="field__input" value={form.tradeRequired} onChange={(e) => set('tradeRequired', e.target.value)} onBlur={() => blur('tradeRequired')} aria-invalid={Boolean(err('tradeRequired'))} />
          </Field>
          <Field label="Vacancy Count" error={err('vacancyCount')} required>
            <input type="number" min="1" className="field__input" value={form.vacancyCount} onChange={(e) => set('vacancyCount', e.target.value)} onBlur={() => blur('vacancyCount')} aria-invalid={Boolean(err('vacancyCount'))} />
          </Field>
          <Field label="Stipend Offered (₹/month)" error={err('stipendOffered')} required>
            <input type="number" min="0" step="0.01" className="field__input" value={form.stipendOffered} onChange={(e) => set('stipendOffered', e.target.value)} onBlur={() => blur('stipendOffered')} aria-invalid={Boolean(err('stipendOffered'))} />
          </Field>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!isValid || submitting} aria-busy={submitting}>
            {submitting && <Spinner size={16} inline label="Saving" />}
            {isEdit ? 'Save Changes' : 'Post Vacancy'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, error, required, children }) {
  const id = label.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}{required && <span className="field__req" aria-hidden="true"> *</span>}
      </label>
      {isValidElement(children) ? cloneElement(children, { id, 'aria-describedby': error ? `${id}-error` : undefined }) : children}
      {error && <p id={`${id}-error`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
