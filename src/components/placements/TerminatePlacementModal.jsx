// Terminate confirmation with an OPTIONAL reason field.
//
// NOTE: the backend PlacementStatusUpdateRequestDTO accepts only { status } —
// there is no reason field, so the reason entered here is NOT persisted. It is
// collected per the acceptance criteria and will be sent once the backend adds
// a reason field. Until then it is UI-only.

import { useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';

export default function TerminatePlacementModal({ placement, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm(reason.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Terminate placement?" onClose={busy ? () => {} : onClose} size="sm">
      <p className="confirm__message">
        Terminate the placement for <strong>{placement.traineeName || `Trainee #${placement.traineeID}`}</strong>?
        This frees up the vacancy slot and cannot be undone.
      </p>
      <div className="field">
        <label className="field__label" htmlFor="terminate-reason">
          Reason (optional)
        </label>
        <textarea
          id="terminate-reason"
          className="field__input"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <p className="field__hint">Not stored by the backend yet — recorded for your reference.</p>
      </div>
      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger" onClick={handleConfirm} disabled={busy} aria-busy={busy}>
          {busy && <Spinner size={16} inline label="Terminating" />}
          Terminate
        </button>
      </div>
    </Modal>
  );
}
