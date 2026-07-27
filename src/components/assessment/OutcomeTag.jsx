// Colour-coded competency outcome indicator (Competent=green, NotYetCompetent=red).

import { OUTCOME_TONE } from '../../constants/assessment';

export default function OutcomeTag({ outcome }) {
  if (!outcome) return <span className="text-muted">—</span>;
  const label = outcome === 'NotYetCompetent' ? 'Not Yet Competent' : 'Competent';
  return <span className={`badge badge--${OUTCOME_TONE[outcome] || 'neutral'}`}>{label}</span>;
}
