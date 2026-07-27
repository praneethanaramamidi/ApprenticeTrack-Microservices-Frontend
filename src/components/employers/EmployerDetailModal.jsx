// Employer detail view: full profile + associated vacancies + active
// placements count. Vacancies and placement count come from separate services.

import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import StatusBadge from '../ui/StatusBadge';
import { listVacancies } from '../../api/vacancies';
import { countActivePlacements } from '../../api/placements';
import { EMPLOYER_STATUS_TONE } from '../../constants/employer';
import { formatDate } from '../dashboard/format';

const VACANCY_TONE = {
  Open: 'success',
  PartiallyFilled: 'warning',
  Filled: 'info',
  Expired: 'neutral',
};

export default function EmployerDetailModal({ employer, onClose }) {
  const [vacancies, setVacancies] = useState([]);
  const [vacancyTotal, setVacancyTotal] = useState(0);
  const [activePlacements, setActivePlacements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [vacPage, placeCount] = await Promise.all([
          listVacancies({ employerID: employer.employerID, page: 0, size: 50 }),
          countActivePlacements(employer.employerID),
        ]);
        if (!alive) return;
        setVacancies(vacPage.content || []);
        setVacancyTotal(vacPage.totalElements ?? (vacPage.content?.length || 0));
        setActivePlacements(placeCount);
      } catch {
        if (alive) setError('Could not load associated vacancies and placements.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [employer.employerID]);

  return (
    <Modal title={employer.companyName} onClose={onClose} size="lg">
      <dl className="detail-grid">
        <Row label="Industry Sector" value={employer.industrySector} />
        <Row label="Contact Person" value={employer.contactPerson} />
        <Row label="Apprenticeship Capacity" value={employer.apprenticeshipCapacity} />
        <Row label="Registered" value={formatDate(employer.registrationDate)} />
        <Row
          label="Status"
          value={
            <StatusBadge
              status={employer.status}
              tone={EMPLOYER_STATUS_TONE[employer.status] || 'neutral'}
            />
          }
        />
        <Row label="Address" value={employer.address} full />
      </dl>

      <div className="detail-stats">
        <div className="detail-stat">
          <span className="detail-stat__value">{vacancyTotal}</span>
          <span className="detail-stat__label">Vacancies</span>
        </div>
        <div className="detail-stat">
          <span className="detail-stat__value">{activePlacements}</span>
          <span className="detail-stat__label">Active Placements</span>
        </div>
      </div>

      <h3 className="detail-section-title">Vacancies</h3>
      {loading ? (
        <p className="widget__empty">
          <Spinner size={18} inline label="Loading" /> Loading…
        </p>
      ) : error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : vacancies.length === 0 ? (
        <p className="widget__empty">No vacancies posted by this employer.</p>
      ) : (
        <ul className="detail-list">
          {vacancies.map((v) => (
            <li key={v.vacancyID} className="detail-list__item">
              <div>
                <span className="detail-list__main">{v.tradeRequired}</span>
                <span className="detail-list__meta">
                  {v.filledCount ?? 0}/{v.vacancyCount} filled · posted {formatDate(v.postedDate)}
                </span>
              </div>
              <StatusBadge status={v.status} tone={VACANCY_TONE[v.status] || 'neutral'} />
            </li>
          ))}
        </ul>
      )}

      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function Row({ label, value, full }) {
  return (
    <div className={`detail-grid__row ${full ? 'detail-grid__row--full' : ''}`}>
      <dt className="detail-grid__label">{label}</dt>
      <dd className="detail-grid__value">{value ?? '—'}</dd>
    </div>
  );
}
