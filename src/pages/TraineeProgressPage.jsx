import { useCallback, useEffect, useMemo, useState } from 'react';
import AppHeader from '../components/layout/AppHeader';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/ui/StatusBadge';
import { useAuth } from '../auth/AuthContext';
import { getTraineeByUser } from '../api/trainees';
import { listEnrollments } from '../api/enrollments';
import { getCourse } from '../api/courses';
import { listTradeTestResults } from '../api/assessment';
import { ENROLLMENT_STATUS_LABEL, ENROLLMENT_STATUS_TONE } from '../constants/enrollment';
import { RESULT_OUTCOME_TONE } from '../constants/result';
import { formatDate } from '../components/dashboard/format';

// Pick the most relevant enrollment: an in-progress one, else the most recent.
function pickEnrollment(list) {
  const active = list.find((e) => ['Enrolled', 'OJTInProgress', 'AssessmentPending'].includes(e.status));
  return active || list[0] || null;
}

export default function TraineeProgressPage() {
  const { user } = useAuth();

  const [boot, setBoot] = useState({ loading: true, error: '', traineeID: null, enrollments: [] });
  const [enrollmentId, setEnrollmentId] = useState('');
  const [data, setData] = useState(null); // { course, enrollment, results }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const trainee = await getTraineeByUser(user.userID);
        const page = await listEnrollments({ traineeID: trainee.traineeID, size: 50, sort: 'enrollmentDate,desc' });
        const list = page.content || [];
        if (!alive) return;
        const chosen = pickEnrollment(list);
        setBoot({ loading: false, error: '', traineeID: trainee.traineeID, enrollments: list });
        setEnrollmentId(chosen ? String(chosen.enrollmentID) : '');
      } catch (err) {
        if (alive)
          setBoot({
            loading: false,
            error: err?.response?.status === 404 ? 'No trainee profile is linked to your account yet.' : 'Could not load your profile.',
            traineeID: null,
            enrollments: [],
          });
      }
    })();
    return () => { alive = false; };
  }, [user.userID]);

  const enrollment = useMemo(
    () => boot.enrollments.find((e) => String(e.enrollmentID) === String(enrollmentId)) || null,
    [boot.enrollments, enrollmentId]
  );

  const load = useCallback(async () => {
    if (!enrollment || !boot.traineeID) return;
    setLoading(true);
    setError('');
    try {
      const [course, resultPage] = await Promise.all([
        getCourse(enrollment.courseID).catch(() => null),
        listTradeTestResults({ traineeID: boot.traineeID, status: 'Published', size: 100, sort: 'finalResultID,desc' }),
      ]);
      // Only this course's trade-test results.
      const results = (resultPage.content || []).filter((r) => String(r.courseID) === String(enrollment.courseID));
      setData({ course, enrollment, results });
    } catch {
      setError('Could not load your progress. Please try again.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [enrollment, boot.traineeID]);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    const results = data?.results || [];
    const passed = results.filter((r) => r.overallOutcome === 'Pass').length;
    const attempted = results.length;
    return { attempted, passed, hasPass: passed > 0 };
  }, [data]);

  if (boot.loading) {
    return (
      <div className="dash"><AppHeader /><main className="page"><div className="table__state"><Spinner size={24} label="Loading" /> Loading…</div></main></div>
    );
  }

  return (
    <div className="dash">
      <AppHeader />
      <main className="page">
        <div className="page__heading">
          <div>
            <h1 className="page__title">My Progress</h1>
            <p className="page__subtitle">Your course enrolment and trade-test outcomes.</p>
          </div>
          {boot.enrollments.length > 1 && (
            <div className="toolbar__filter">
              <label htmlFor="enrollment-select" className="field__label field__label--sm">Course</label>
              <select id="enrollment-select" className="field__input" value={enrollmentId} onChange={(e) => setEnrollmentId(e.target.value)}>
                {boot.enrollments.map((en) => (
                  <option key={en.enrollmentID} value={en.enrollmentID}>{en.courseName || `Course #${en.courseID}`}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {boot.error ? (
          <div className="empty-state"><p>{boot.error}</p></div>
        ) : !enrollment ? (
          <div className="empty-state"><p>You are not enrolled in any course yet.</p></div>
        ) : error ? (
          <div className="empty-state"><p>{error}</p><button type="button" className="btn btn--secondary btn--sm" onClick={load}>Retry</button></div>
        ) : loading || !data ? (
          <div className="table__state"><Spinner size={22} label="Loading" /> Loading your progress…</div>
        ) : (
          <>
            <section className="progress-hero">
              <div className="progress-hero__info">
                <h2 className="progress-hero__course">{data.course?.courseName || enrollment.courseName || `Course #${enrollment.courseID}`}</h2>
                <p className="progress-hero__sub">
                  {data.course?.qualificationLevel && <span className="badge badge--info">{data.course.qualificationLevel}</span>}{' '}
                  <StatusBadge status={ENROLLMENT_STATUS_LABEL[enrollment.status] || enrollment.status} tone={ENROLLMENT_STATUS_TONE[enrollment.status] || 'neutral'} />
                </p>
              </div>
              <div className="progress-hero__meter">
                <div className="progress-hero__count">
                  {stats.passed > 0
                    ? 'Trade test passed 🎉'
                    : `${stats.attempted} trade-test result(s) so far`}
                </div>
              </div>
            </section>

            {stats.hasPass && (
              <div className="congrats-banner" role="status">
                🎉 You have passed your trade test! Your certificate may now be issued.
              </div>
            )}

            {data.results.length === 0 ? (
              <div className="empty-state">
                <p>No published trade-test results yet.</p>
                <p className="empty-state__hint">Your results appear here once your assessor declares them.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Trade Test</th>
                      <th scope="col">Marks</th>
                      <th scope="col">Outcome</th>
                      <th scope="col">Reassessment</th>
                      <th scope="col">Published</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((r) => (
                      <tr key={r.finalResultID}>
                        <td data-label="Trade Test">Test #{r.testID}</td>
                        <td data-label="Marks">{r.marksObtained != null ? `${r.marksObtained} / ${r.maxMarks ?? 100}` : '—'}</td>
                        <td data-label="Outcome">
                          <StatusBadge status={r.overallOutcome} tone={RESULT_OUTCOME_TONE[r.overallOutcome] || 'neutral'} />
                        </td>
                        <td data-label="Reassessment">{r.reassessmentRequired ? '⚠️ Required' : '—'}</td>
                        <td data-label="Published">{formatDate(r.publishedDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
