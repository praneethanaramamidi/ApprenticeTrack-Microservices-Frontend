// Create / edit a competency unit within a course.

import { useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import { ASSESSMENT_METHODS } from '../../constants/assessment';

function emptyForm() {
  return { unitName: '', unitCode: '', performanceCriteria: '', evidenceRequired: '', assessmentMethod: ASSESSMENT_METHODS[0] };
}
function fromUnit(u) {
  return {
    unitName: u.unitName ?? '',
    unitCode: u.unitCode ?? '',
    performanceCriteria: u.performanceCriteria ?? '',
    evidenceRequired: u.evidenceRequired ?? '',
    assessmentMethod: u.assessmentMethod ?? ASSESSMENT_METHODS[0],
  };
}

export default function CompetencyUnitFormModal({ unit, courseID, onClose, onSubmit }) {
  const isEdit = Boolean(unit);
  const [form, setForm] = useState(() => (isEdit ? fromUnit(unit) : emptyForm()));
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => {
    const e = {};
    if (!form.unitName.trim()) e.unitName = 'Unit name is required';
    if (!form.unitCode.trim()) e.unitCode = 'Unit code is required';
    if (form.performanceCriteria.length > 2000) e.performanceCriteria = 'Maximum 2000 characters';
    if (form.evidenceRequired.length > 2000) e.evidenceRequired = 'Maximum 2000 characters';
    if (!form.assessmentMethod) e.assessmentMethod = 'Assessment method is required';
    return e;
  }, [form]);
  const isValid = Object.keys(errors).length === 0;
  const set = (f, v) => setForm((s) => ({ ...s, [f]: v }));
  const blur = (f) => setTouched((t) => ({ ...t, [f]: true }));
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ unitName: true, unitCode: true, performanceCriteria: true, evidenceRequired: true, assessmentMethod: true });
    if (!isValid) return;
    setSubmitting(true);
    try {
      const payload = {
        unitName: form.unitName.trim(),
        unitCode: form.unitCode.trim(),
        performanceCriteria: form.performanceCriteria.trim(),
        evidenceRequired: form.evidenceRequired.trim(),
        assessmentMethod: form.assessmentMethod,
      };
      if (!isEdit) payload.courseID = courseID;
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Edit Competency Unit' : 'Add Competency Unit'} onClose={onClose} size="md">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form__grid">
          <div className="field">
            <label className="field__label" htmlFor="unitName">Unit Name <span className="field__req" aria-hidden="true">*</span></label>
            <input id="unitName" type="text" className="field__input" value={form.unitName} onChange={(e) => set('unitName', e.target.value)} onBlur={() => blur('unitName')} aria-invalid={Boolean(err('unitName'))} />
            {err('unitName') && <p className="field__error" role="alert">{err('unitName')}</p>}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="unitCode">Unit Code <span className="field__req" aria-hidden="true">*</span></label>
            <input id="unitCode" type="text" className="field__input" value={form.unitCode} onChange={(e) => set('unitCode', e.target.value)} onBlur={() => blur('unitCode')} aria-invalid={Boolean(err('unitCode'))} />
            {err('unitCode') && <p className="field__error" role="alert">{err('unitCode')}</p>}
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="assessmentMethod">Assessment Method <span className="field__req" aria-hidden="true">*</span></label>
            <select id="assessmentMethod" className="field__input" value={form.assessmentMethod} onChange={(e) => set('assessmentMethod', e.target.value)}>
              {ASSESSMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="performanceCriteria">Performance Criteria</label>
            <textarea id="performanceCriteria" className="field__input" rows={3} maxLength={2000} value={form.performanceCriteria} onChange={(e) => set('performanceCriteria', e.target.value)} />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="evidenceRequired">Evidence Required</label>
            <textarea id="evidenceRequired" className="field__input" rows={3} maxLength={2000} value={form.evidenceRequired} onChange={(e) => set('evidenceRequired', e.target.value)} />
          </div>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!isValid || submitting} aria-busy={submitting}>
            {submitting && <Spinner size={16} inline label="Saving" />}
            {isEdit ? 'Save Changes' : 'Add Unit'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
