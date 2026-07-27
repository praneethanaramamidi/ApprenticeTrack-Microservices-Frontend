import { useCallback, useEffect, useMemo, useState } from 'react';
import AppHeader from '../components/layout/AppHeader';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/ui/StatusBadge';
import CapacityBar from '../components/batches/CapacityBar';
import PlacementFormModal from '../components/placements/PlacementFormModal';
import { useToast } from '../components/toast/ToastContext';
import { listVacancies } from '../api/vacancies';
import { listEmployers } from '../api/employers';
import { createPlacement } from '../api/placements';
import {
  fillPercent,
  VACANCY_SORTS,
  VACANCY_STATUS_LABEL,
  VACANCY_STATUS_TONE,
  VACANCY_STATUSES,
} from '../constants/vacancy';
import { formatCurrency, formatDate } from '../components/dashboard/format';

const PAGE_SIZE = 12;

export default function VacancyBoardPage() {
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [pageInfo, setPageInfo] = useState({ totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  const [employers, setEmployers] = useState([]);
  const [seenTrades, setSeenTrades] = useState([]);

  const [tradeFilter, setTradeFilter] = useState('');
  const [employerFilter, setEmployerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortKey, setSortKey] = useState('postedDate');
  const [sortDir, setSortDir] = useState('desc');

  const [matchVacancy, setMatchVacancy] = useState(null);

  useEffect(() => {
    listEmployers({ page: 0, size: 500 })
      .then((p) => setEmployers(p.content || []))
      .catch(() => {});
  }, []);

  const sortMeta = VACANCY_SORTS.find((s) => s.key === sortKey);
  const serverSort = sortMeta?.client ? 'postedDate,desc' : `${sortKey},${sortDir}`;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listVacancies({
        tradeRequired: tradeFilter || undefined,
        employerID: employerFilter || undefined,
        status: statusFilter || undefined,
        page,
        size: PAGE_SIZE,
        sort: serverSort,
      });
      const content = data.content || [];
      setRows(content);
      setPageInfo({ totalPages: data.totalPages ?? 0, totalElements: data.totalElements ?? 0 });
      setSeenTrades((prev) => {
        const s = new Set(prev);
        content.forEach((v) => v.tradeRequired && s.add(v.tradeRequired));
        return Array.from(s);
      });
    } catch {
      setError('Could not load vacancies. Please try again.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tradeFilter, employerFilter, statusFilter, serverSort, page]);

  useEffect(() => {
    load();
  }, [load]);

  const tradeOptions = useMemo(() => [...seenTrades].sort((a, b) => a.localeCompare(b)), [seenTrades]);

  // Fill % sorting is client-side (computed field).
  const visibleRows = useMemo(() => {
    if (sortKey !== 'fill') return rows;
    const sorted = [...rows].sort((a, b) => fillPercent(a) - fillPercent(b));
    return sortDir === 'desc' ? sorted.reverse() : sorted;
  }, [rows, sortKey, sortDir]);

  async function handleMatch(payload) {
    try {
      await createPlacement(payload);
      toast.success('Trainee matched to vacancy.');
      setMatchVacancy(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create placement.');
      throw err;
    }
  }

  return (
    <div className="dash">
      <AppHeader />
      <main className="page">
        <div className="page__heading">
          <div>
            <h1 className="page__title">Vacancy Board</h1>
            <p className="page__subtitle">Browse apprenticeship vacancies and match trainees.</p>
          </div>
        </div>

        <div className="toolbar">
          <div className="toolbar__filter">
            <label htmlFor="trade-filter" className="field__label field__label--sm">Trade</label>
            <select id="trade-filter" className="field__input" value={tradeFilter} onChange={(e) => { setTradeFilter(e.target.value); setPage(0); }}>
              <option value="">All trades</option>
              {tradeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="toolbar__filter">
            <label htmlFor="employer-filter" className="field__label field__label--sm">Employer</label>
            <select id="employer-filter" className="field__input" value={employerFilter} onChange={(e) => { setEmployerFilter(e.target.value); setPage(0); }}>
              <option value="">All employers</option>
              {employers.map((emp) => <option key={emp.employerID} value={emp.employerID}>{emp.companyName}</option>)}
            </select>
          </div>
          <div className="toolbar__filter">
            <label htmlFor="status-filter" className="field__label field__label--sm">Status</label>
            <select id="status-filter" className="field__input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
              <option value="">All statuses</option>
              {VACANCY_STATUSES.map((s) => <option key={s} value={s}>{VACANCY_STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          <div className="toolbar__filter">
            <label htmlFor="sort-key" className="field__label field__label--sm">Sort by</label>
            <select id="sort-key" className="field__input" value={sortKey} onChange={(e) => { setSortKey(e.target.value); setPage(0); }}>
              {VACANCY_SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div className="toolbar__filter toolbar__filter--reset">
            <button
              type="button"
              className="btn btn--secondary"
              aria-label={`Sort ${sortDir === 'desc' ? 'descending' : 'ascending'}`}
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            >
              {sortDir === 'desc' ? '↓ Desc' : '↑ Asc'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="table__state"><Spinner size={24} label="Loading" /> Loading vacancies…</div>
        ) : error ? (
          <div className="empty-state"><p>{error}</p><button type="button" className="btn btn--secondary btn--sm" onClick={load}>Retry</button></div>
        ) : visibleRows.length === 0 ? (
          <div className="empty-state"><p>No vacancies match your filters.</p></div>
        ) : (
          <div className="vacancy-board">
            {visibleRows.map((v) => {
              const matchable = v.status === 'Open' || v.status === 'PartiallyFilled';
              return (
                <article key={v.vacancyID} className="vacancy-card">
                  <header className="vacancy-card__head">
                    <div>
                      <h2 className="vacancy-card__trade">{v.tradeRequired}</h2>
                      <p className="vacancy-card__employer">{v.companyName || `Employer #${v.employerID}`}</p>
                    </div>
                    <StatusBadge status={VACANCY_STATUS_LABEL[v.status] || v.status} tone={VACANCY_STATUS_TONE[v.status] || 'neutral'} />
                  </header>

                  <div className="vacancy-card__fill">
                    <CapacityBar enrolled={v.filledCount} capacity={v.vacancyCount} />
                  </div>

                  <dl className="vacancy-card__meta">
                    <div><dt>Stipend</dt><dd>{formatCurrency(v.stipendOffered)}</dd></div>
                    <div><dt>Posted</dt><dd>{formatDate(v.postedDate)}</dd></div>
                  </dl>

                  <button
                    type="button"
                    className="btn btn--primary btn--sm vacancy-card__match"
                    onClick={() => setMatchVacancy(v)}
                    disabled={!matchable}
                    title={matchable ? 'Match a trainee to this vacancy' : 'This vacancy has no open slots'}
                  >
                    Match Trainee
                  </button>
                </article>
              );
            })}
          </div>
        )}

        <div className="pagination">
          <span className="pagination__info">{pageInfo.totalElements > 0 ? `${pageInfo.totalElements} total` : ' '}</span>
          <div className="pagination__controls">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={loading || page === 0}>← Previous</button>
            <span className="pagination__page">Page {pageInfo.totalPages === 0 ? 0 : page + 1} of {pageInfo.totalPages}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage((p) => p + 1)} disabled={loading || page + 1 >= pageInfo.totalPages}>Next →</button>
          </div>
        </div>
      </main>

      {matchVacancy && (
        <PlacementFormModal
          vacancies={rows}
          initialVacancyId={matchVacancy.vacancyID}
          onClose={() => setMatchVacancy(null)}
          onSubmit={handleMatch}
        />
      )}
    </div>
  );
}
