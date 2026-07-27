// Loads a result's full breakdown + resolves unit names and batch code, renders
// the printable ResultCard, and offers PDF export (print) and optional Publish.

import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Spinner from '../Spinner';
import ResultCard from './ResultCard';
import { getTradeTest, getTradeTestResult } from '../../api/assessment';

export default function ResultDetailModal({ resultId, onClose, onPublish, publishing }) {
  const [result, setResult] = useState(null);
  const [batchLabel, setBatchLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getTradeTestResult(resultId);
        if (!alive) return;
        setResult(res);
        // Resolve batch code for the card (best-effort).
        const test = await getTradeTest(res.testID).catch(() => null);
        if (!alive) return;
        if (test?.batchCode) setBatchLabel(test.batchCode);
      } catch {
        if (alive) setError('Could not load the result details.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [resultId]);

  function handlePrint() {
    window.print();
  }

  return (
    <Modal title="Result Details" onClose={onClose} size="lg">
      {loading ? (
        <p className="widget__empty">
          <Spinner size={18} inline label="Loading" /> Loading…
        </p>
      ) : error || !result ? (
        <p className="field__error" role="alert">{error || 'Result not found.'}</p>
      ) : (
        <>
          <ResultCard result={result} batchLabel={batchLabel} />
          <p className="print-hint">Tip: choose “Save as PDF” as the destination in the print dialog.</p>
          <div className="modal__actions no-print">
            <button type="button" className="btn btn--secondary" onClick={handlePrint}>
              Export to PDF
            </button>
            {onPublish && result.status === 'Draft' && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onPublish(result)}
                disabled={publishing}
                aria-busy={publishing}
              >
                {publishing && <Spinner size={16} inline label="Publishing" />}
                Publish
              </button>
            )}
            <button type="button" className="btn btn--secondary" onClick={onClose}>Close</button>
          </div>
        </>
      )}
    </Modal>
  );
}
