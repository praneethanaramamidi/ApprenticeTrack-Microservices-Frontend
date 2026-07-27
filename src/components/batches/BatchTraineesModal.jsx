// Shows the trainees enrolled in a batch, from /api/enrollments?batchID=.

import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import StatusBadge from '../ui/StatusBadge';
import CapacityBar from './CapacityBar';
import { listEnrollments } from '../../api/enrollments';
import { ENROLLMENT_STATUS_LABEL, ENROLLMENT_STATUS_TONE } from '../../constants/enrollment';
import { formatDate } from '../dashboard/format';

export default function BatchTraineesModal({ batch, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const data = await listEnrollments({ batchID: batch.batchID, size: 200, sort: 'enrollmentDate,desc' });
        if (alive) setRows(data.content || []);
      } catch {
        if (alive) setError('Could not load enrolled trainees.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [batch.batchID]);

  return (
    <Modal title={`${batch.batchCode} · Enrolled Trainees`} onClose={onClose} size="lg">
      <div className="batch-cap-row">
        <span className="text-muted">Capacity utilisation</span>
        <CapacityBar enrolled={batch.enrolledTraineeCount ?? rows.length} capacity={batch.capacity} />
      </div>

      {loading ? (
        <p className="widget__empty"><Spinner size={18} inline label="Loading" /> Loading…</p>
      ) : error ? (
        <p className="field__error" role="alert">{error}</p>
      ) : rows.length === 0 ? (
        <p className="widget__empty">No trainees enrolled in this batch yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Trainee</th>
                <th scope="col">Enrolled</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((en) => (
                <tr key={en.enrollmentID}>
                  <td data-label="Trainee">{en.traineeName || `Trainee #${en.traineeID}`}</td>
                  <td data-label="Enrolled">{formatDate(en.enrollmentDate)}</td>
                  <td data-label="Status">
                    <StatusBadge status={ENROLLMENT_STATUS_LABEL[en.status] || en.status} tone={ENROLLMENT_STATUS_TONE[en.status] || 'neutral'} />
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
