// Assessment enums, tones, and the client-side outcome computation.

export const TRADE_TEST_STATUSES = ['Scheduled', 'Conducted', 'ResultsDeclared', 'Cancelled'];

export const TRADE_TEST_STATUS_TONE = {
  Scheduled: 'info',
  Conducted: 'warning',
  ResultsDeclared: 'success',
  Cancelled: 'neutral',
};

// CompetencyResultAssessmentMethod (same value set as the unit's enum).
export const ASSESSMENT_METHODS = ['Practical', 'Written', 'Observation', 'Portfolio'];

export const COMPETENCY_OUTCOMES = ['Competent', 'NotYetCompetent'];
export const OUTCOME_TONE = {
  Competent: 'success', // green
  NotYetCompetent: 'danger', // red
};

// Pass threshold — mirrors backend `assessment.pass-threshold-percent` (default 60,
// inclusive >=). If the backend value is changed in config-server, update this.
export const PASS_THRESHOLD_PERCENT = 60;

// No maxMarks exists on CompetencyUnit server-side; this is the client default.
export const DEFAULT_MAX_MARKS = 100;

/** Real-time outcome, matching the backend rule. Returns '' when marks blank. */
export function computeOutcome(marksObtained, maxMarks) {
  const m = Number(marksObtained);
  const max = Number(maxMarks);
  if (marksObtained === '' || marksObtained == null || Number.isNaN(m) || !max) return '';
  return m >= (max * PASS_THRESHOLD_PERCENT) / 100 ? 'Competent' : 'NotYetCompetent';
}
