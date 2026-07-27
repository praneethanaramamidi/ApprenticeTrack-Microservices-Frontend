// Expandable competency unit card: status, marks, and (on expand) criteria,
// evidence, assessment date, and assessor name.

import { useState } from 'react';
import StatusBadge from '../ui/StatusBadge';
import { getUser } from '../../api/users';
import { formatDate } from '../dashboard/format';

const STATUS_META = {
  Competent: { tone: 'success', label: 'Competent' },
  NotYetCompetent: { tone: 'danger', label: 'Not Yet Competent' },
  NotAttempted: { tone: 'neutral', label: 'Not Attempted' },
};

export default function UnitProgressCard({ unit }) {
  const [open, setOpen] = useState(false);
  const [assessor, setAssessor] = useState('');
  const meta = STATUS_META[unit.status] || STATUS_META.NotAttempted;
  const result = unit.result;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && result?.assessedByID && !assessor) {
      getUser(result.assessedByID)
        .then((u) => setAssessor(u?.name || `User #${result.assessedByID}`))
        .catch(() => setAssessor(`User #${result.assessedByID}`));
    }
  }

  return (
    <div className={`unit-card unit-card--${meta.tone}`}>
      <button type="button" className="unit-card__head" aria-expanded={open} onClick={toggle}>
        <div className="unit-card__title">
          <span className="unit-card__code">{unit.unitCode}</span>
          <span className="unit-card__name">{unit.unitName}</span>
        </div>
        <div className="unit-card__right">
          {result && (
            <span className="unit-card__marks">{result.marksObtained}/{result.maxMarks}</span>
          )}
          <StatusBadge status={meta.label} tone={meta.tone} />
          <span className="unit-card__chev" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </div>
      </button>

      <p className="unit-card__method">Assessment method: {unit.assessmentMethod}</p>

      {open && (
        <div className="unit-card__body">
          <dl className="unit-card__details">
            <div><dt>Performance Criteria</dt><dd>{unit.performanceCriteria || '—'}</dd></div>
            <div><dt>Evidence Required</dt><dd>{unit.evidenceRequired || '—'}</dd></div>
            {result && (
              <>
                <div><dt>Assessment Date</dt><dd>{formatDate(result.assessmentDate)}</dd></div>
                <div><dt>Assessor</dt><dd>{assessor || 'Loading…'}</dd></div>
              </>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}
