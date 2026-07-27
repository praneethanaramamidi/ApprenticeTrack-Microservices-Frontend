// New placement form: searchable eligible trainee, vacancy dropdown (open /
// partially filled selectable, filled disabled), supervisor name + phone.
// employerID is taken from the selected vacancy (backend requires it in body).

import { useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import SearchableSelect from '../ui/SearchableSelect';
import { listTrainees } from '../../api/trainees';
import { PHONE_RE } from '../../constants/trainee';

// Eligible = Active trainees (not already Placed/Completed/Dropout).
async function fetchEligibleTrainees(query) {
  const page = await listTrainees({
    name: query || undefined,
    status: 'Active',
    page: 0,
    size: 10,
    sort: 'name,asc',
  });
  return (page.content || []).map((t) => ({
    value: t.traineeID,
    label: `${t.name} (#${t.traineeID})`,
    name: t.name,
  }));
}

export default function PlacementFormModal({ vacancies, initialVacancyId, onClose, onSubmit }) {
  const [traineeID, setTraineeID] = useState(null);
  const [traineeName, setTraineeName] = useState('');
  const [vacancyID, setVacancyID] = useState(initialVacancyId ? String(initialVacancyId) : '');
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorPhone, setSupervisorPhone] = useState('');
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const selectedVacancy = useMemo(
    () => vacancies.find((v) => String(v.vacancyID) === String(vacancyID)),
    [vacancies, vacancyID]
  );

  const errors = {
    trainee: traineeID ? '' : 'Please select a trainee',
    vacancy: vacancyID ? '' : 'Please select a vacancy',
    supervisorName: supervisorName.trim() ? '' : 'Supervisor name is required',
    supervisorPhone: !supervisorPhone.trim()
      ? 'Supervisor phone is required'
      : PHONE_RE.test(supervisorPhone.trim())
        ? ''
        : 'Enter a valid 10-digit mobile number',
  };
  const isValid = Object.values(errors).every((e) => !e);
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ trainee: true, vacancy: true, supervisorName: true, supervisorPhone: true });
    if (!isValid) return;
    setSubmitting(true);
    try {
      await onSubmit({
        traineeID: Number(traineeID),
        vacancyID: Number(vacancyID),
        employerID: selectedVacancy.employerID,
        supervisorName: supervisorName.trim(),
        supervisorPhone: supervisorPhone.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="New Placement" onClose={onClose} size="md">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="trainee">
            Trainee <span className="field__req" aria-hidden="true">*</span>
          </label>
          <SearchableSelect
            value={traineeID}
            selectedLabel={traineeName}
            placeholder="Search eligible trainees…"
            fetchOptions={fetchEligibleTrainees}
            invalid={Boolean(err('trainee'))}
            onSelect={(opt) => {
              setTraineeID(opt.value);
              setTraineeName(opt.name);
              setTouched((t) => ({ ...t, trainee: true }));
            }}
          />
          <p className="field__hint">Only Active trainees are eligible for placement.</p>
          {err('trainee') && <p className="field__error" role="alert">{err('trainee')}</p>}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="vacancy">
            Vacancy <span className="field__req" aria-hidden="true">*</span>
          </label>
          <select
            id="vacancy"
            className="field__input"
            value={vacancyID}
            onChange={(e) => {
              setVacancyID(e.target.value);
              setTouched((t) => ({ ...t, vacancy: true }));
            }}
            aria-invalid={Boolean(err('vacancy'))}
          >
            <option value="">Select a vacancy…</option>
            {vacancies.map((v) => {
              const filled = v.filledCount ?? 0;
              const isFull = v.status === 'Filled' || v.status === 'Expired' || filled >= v.vacancyCount;
              return (
                <option key={v.vacancyID} value={v.vacancyID} disabled={isFull}>
                  {v.companyName || `Employer #${v.employerID}`} - {v.tradeRequired} ({filled}/
                  {v.vacancyCount} filled){v.status === 'Filled' ? ' — Full' : v.status === 'Expired' ? ' — Expired' : ''}
                </option>
              );
            })}
          </select>
          {err('vacancy') && <p className="field__error" role="alert">{err('vacancy')}</p>}
        </div>

        <div className="form__grid">
          <div className="field">
            <label className="field__label" htmlFor="supervisorName">
              Supervisor Name <span className="field__req" aria-hidden="true">*</span>
            </label>
            <input
              id="supervisorName"
              type="text"
              className="field__input"
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, supervisorName: true }))}
              aria-invalid={Boolean(err('supervisorName'))}
            />
            {err('supervisorName') && <p className="field__error" role="alert">{err('supervisorName')}</p>}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="supervisorPhone">
              Supervisor Phone <span className="field__req" aria-hidden="true">*</span>
            </label>
            <input
              id="supervisorPhone"
              type="tel"
              className="field__input"
              value={supervisorPhone}
              onChange={(e) => setSupervisorPhone(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, supervisorPhone: true }))}
              aria-invalid={Boolean(err('supervisorPhone'))}
            />
            {err('supervisorPhone') && <p className="field__error" role="alert">{err('supervisorPhone')}</p>}
          </div>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={!isValid || submitting} aria-busy={submitting}>
            {submitting && <Spinner size={16} inline label="Creating" />}
            Create Placement
          </button>
        </div>
      </form>
    </Modal>
  );
}
