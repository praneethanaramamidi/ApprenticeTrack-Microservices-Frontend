// Stipend detail: calculation details, attendance breakdown (daily OJT logs for
// the month), and a status timeline. Audit-log trail is best-effort (the
// audit-logs endpoint is admin-only, so it may be unavailable to a StipendAdmin).

import { useEffect, useMemo, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import StatusBadge from '../ui/StatusBadge';
import { listOjtLogs } from '../../api/ojtLogs';
import { OJT_LOG_STATUS_TONE } from '../../constants/ojtLog';
import { ELIGIBILITY_THRESHOLD, STIPEND_STATUS_TONE, stipendAttendanceTone } from '../../constants/stipend';
import { monthLabel } from '../../constants/attendance';
import { formatCurrency, formatDate } from '../dashboard/format';

export default function StipendDetailModal({ stipend, resolved, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const data = await listOjtLogs({ placementId: stipend.placementID, page: 0, size: 200, sort: 'logDate,asc' });
        if (alive) setLogs(data.content || []);
      } catch {
        if (alive) setLogs([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [stipend.placementID]);

  const monthLogs = useMemo(
    () =>
      logs.filter((l) => {
        if (!l.logDate) return false;
        const d = new Date(l.logDate);
        return d.getMonth() + 1 === Number(stipend.month) && d.getFullYear() === Number(stipend.year);
      }),
    [logs, stipend.month, stipend.year]
  );

  const pct = Number(stipend.attendancePercent) || 0;
  const withheld = stipend.status === 'Withheld';

  return (
    <Modal title={`Stipend · ${monthLabel(stipend.month)} ${stipend.year}`} onClose={onClose} size="lg">
      <dl className="detail-grid">
        <Row label="Trainee" value={resolved?.traineeName || `#${stipend.traineeID}`} />
        <Row label="Employer" value={resolved?.employerName || '—'} />
        <Row label="Placement" value={`#${stipend.placementID}`} />
        <Row
          label="Attendance"
          value={<span className={`pct pct--${stipendAttendanceTone(pct)}`}>{pct}%</span>}
        />
        <Row label="Stipend Amount" value={formatCurrency(stipend.stipendAmount)} />
        <Row
          label="Status"
          value={<StatusBadge status={stipend.status} tone={STIPEND_STATUS_TONE[stipend.status] || 'neutral'} />}
        />
      </dl>

      {withheld && (
        <div className="result-warning" role="note">
          <span aria-hidden="true">⚠️</span>
          <span>
            Withheld due to low attendance ({pct}% is below the {ELIGIBILITY_THRESHOLD}% eligibility
            threshold).
          </span>
        </div>
      )}

      <h3 className="detail-section-title">Calculation</h3>
      <p className="calc-note">
        The stipend is prorated by attendance. Records with attendance below{' '}
        {ELIGIBILITY_THRESHOLD}% are withheld (amount ₹0).
      </p>

      <h3 className="detail-section-title">Status Timeline</h3>
      <ol className="timeline">
        <li className="timeline__item">
          <span className="timeline__dot" />
          <div>
            <span className="timeline__title">Calculated</span>
            <span className="timeline__meta">{monthLabel(stipend.month)} {stipend.year}</span>
          </div>
        </li>
        {stipend.status === 'Disbursed' && (
          <li className="timeline__item">
            <span className="timeline__dot timeline__dot--success" />
            <div>
              <span className="timeline__title">Disbursed</span>
              <span className="timeline__meta">{formatDate(stipend.disbursedDate)}</span>
            </div>
          </li>
        )}
      </ol>

      <h3 className="detail-section-title">Attendance Breakdown (daily logs)</h3>
      {loading ? (
        <p className="widget__empty"><Spinner size={18} inline label="Loading" /> Loading…</p>
      ) : monthLogs.length === 0 ? (
        <p className="widget__empty">No OJT logs recorded for this month.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Hours</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {monthLogs.map((l) => (
                <tr key={l.logID}>
                  <td data-label="Date">{formatDate(l.logDate)}</td>
                  <td data-label="Hours">{l.hoursWorked ?? '—'}</td>
                  <td data-label="Status">
                    <StatusBadge status={l.status} tone={OJT_LOG_STATUS_TONE[l.status] || 'neutral'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function Row({ label, value }) {
  return (
    <div className="detail-grid__row">
      <dt className="detail-grid__label">{label}</dt>
      <dd className="detail-grid__value">{value ?? '—'}</dd>
    </div>
  );
}
