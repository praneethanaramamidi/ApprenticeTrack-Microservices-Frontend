// Expanded course content: the Competency Framework Editor for one course.
// Lists competency units with add / edit / remove.

import { useCallback, useEffect, useState } from 'react';
import Spinner from '../Spinner';
import StatusBadge from '../ui/StatusBadge';
import ConfirmDialog from '../ui/ConfirmDialog';
import CompetencyUnitFormModal from './CompetencyUnitFormModal';
import { useToast } from '../toast/ToastContext';
import {
  createCompetencyUnit,
  deleteCompetencyUnit,
  listCompetencyUnits,
  updateCompetencyUnit,
} from '../../api/assessment';
import { COMPETENCY_UNIT_STATUS_TONE } from '../../constants/course';

export default function CompetencyUnitsPanel({ courseID }) {
  const toast = useToast();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // status omitted -> return all units for the course (Active + Inactive).
      const data = await listCompetencyUnits({ courseID, status: '', size: 200 });
      setUnits(data.content || []);
    } catch {
      setError('Could not load competency units.');
      setUnits([]);
    } finally {
      setLoading(false);
    }
  }, [courseID]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(payload) {
    try {
      if (editing) {
        await updateCompetencyUnit(editing.unitID, payload);
        toast.success('Competency unit updated.');
      } else {
        await createCompetencyUnit(payload);
        toast.success('Competency unit added.');
      }
      setFormOpen(false);
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save competency unit.');
      throw err;
    }
  }

  async function handleRemove() {
    setRemoveBusy(true);
    try {
      await deleteCompetencyUnit(removing.unitID);
      toast.success(`Unit "${removing.unitCode}" removed.`);
      setRemoving(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to remove unit.');
    } finally {
      setRemoveBusy(false);
    }
  }

  return (
    <div className="units-panel">
      <div className="units-panel__head">
        <h3 className="units-panel__title">Competency Units</h3>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          + Add Unit
        </button>
      </div>

      {loading ? (
        <p className="widget__empty"><Spinner size={18} inline label="Loading" /> Loading units…</p>
      ) : error ? (
        <p className="field__error" role="alert">{error} <button type="button" className="btn btn--secondary btn--sm" onClick={load}>Retry</button></p>
      ) : units.length === 0 ? (
        <p className="widget__empty">No competency units defined yet. Add the first one.</p>
      ) : (
        <ul className="units-list">
          {units.map((u) => (
            <li key={u.unitID} className="unit-item">
              <div className="unit-item__main">
                <span className="unit-item__code">{u.unitCode}</span>
                <span className="unit-item__name">{u.unitName}</span>
                <span className="unit-item__method">{u.assessmentMethod}</span>
                <StatusBadge status={u.status} tone={COMPETENCY_UNIT_STATUS_TONE[u.status] || 'neutral'} />
              </div>
              {(u.performanceCriteria || u.evidenceRequired) && (
                <p className="unit-item__desc">
                  {u.performanceCriteria && <span><strong>Criteria:</strong> {u.performanceCriteria} </span>}
                  {u.evidenceRequired && <span><strong>Evidence:</strong> {u.evidenceRequired}</span>}
                </p>
              )}
              <div className="unit-item__actions">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setEditing(u); setFormOpen(true); }}>Edit</button>
                <button type="button" className="btn btn--danger-ghost btn--sm" onClick={() => setRemoving(u)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <CompetencyUnitFormModal
          unit={editing}
          courseID={courseID}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSubmit={handleSubmit}
        />
      )}

      {removing && (
        <ConfirmDialog
          title="Remove competency unit?"
          message={`Remove unit "${removing.unitCode} — ${removing.unitName}"? This cannot be undone.`}
          confirmLabel="Remove"
          busy={removeBusy}
          onConfirm={handleRemove}
          onCancel={() => (removeBusy ? null : setRemoving(null))}
        />
      )}
    </div>
  );
}
