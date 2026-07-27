// Printable trainee result card: prominent outcome, the mark, and a reassessment
// warning. Wrapped in .print-area so the browser's print / "Save as PDF"
// produces just this card.

import StatusBadge from '../ui/StatusBadge';
import { RESULT_OUTCOME_TONE, RESULT_STATUS_TONE } from '../../constants/result';
import { formatDate } from '../dashboard/format';

export default function ResultCard({ result, batchLabel }) {
  const outcomeTone = RESULT_OUTCOME_TONE[result.overallOutcome] || 'neutral';
  const hasMark = result.marksObtained != null;

  return (
    <div className="result-card print-area">
      <header className="result-card__head">
        <div>
          <h2 className="result-card__name">{result.traineeName || `Trainee #${result.traineeID}`}</h2>
          <p className="result-card__sub">
            {result.courseName || `Course #${result.courseID}`}
            {batchLabel ? ` · ${batchLabel}` : ''} · Test #{result.testID}
          </p>
        </div>
        <StatusBadge status={result.status} tone={RESULT_STATUS_TONE[result.status] || 'neutral'} />
      </header>

      <div className={`result-outcome result-outcome--${outcomeTone}`}>
        <span className="result-outcome__label">Overall Outcome</span>
        <span className="result-outcome__value">{result.overallOutcome}</span>
      </div>

      <div className="detail-grid" style={{ marginTop: 12 }}>
        <div className="detail-grid__row">
          <dt className="detail-grid__label">Marks</dt>
          <dd className="detail-grid__value">{hasMark ? `${result.marksObtained} / ${result.maxMarks ?? 100}` : 'Absent'}</dd>
        </div>
      </div>

      {result.reassessmentRequired && (
        <div className="result-warning" role="note">
          <span aria-hidden="true">⚠️</span>
          <span>Reassessment required — the trainee did not pass this trade test.</span>
        </div>
      )}

      <footer className="result-card__foot">
        {result.status === 'Published' && result.publishedDate
          ? `Published on ${formatDate(result.publishedDate)}`
          : 'Draft — not yet published'}
      </footer>
    </div>
  );
}
