import { useCallback, useEffect, useRef, useState } from 'react';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import UserFormModal from '../components/users/UserFormModal';
import { useToast } from '../components/toast/ToastContext';
import { createUser, deleteUser, listUsers } from '../api/users';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../api/errors';
import { ROLES } from '../auth/roles';

const PAGE_SIZE = 10;
const ROLE_LIST = Object.values(ROLES);
const USER_STATUSES = ['Active', 'Inactive', 'Graduated'];
const STATUS_TONE = { Active: 'success', Inactive: 'neutral', Graduated: 'info' };

export default function UserManagementPage() {
  const toast = useToast();
  const { user: currentUser } = useAuth();

  const [removing, setRemoving] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const [rows, setRows] = useState([]);
  const [pageInfo, setPageInfo] = useState({ totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const debounceRef = useRef(null);

  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listUsers({
        role: role || undefined,
        status: status || undefined,
        search: search || undefined,
        page,
        size: PAGE_SIZE,
        sort: 'userID,asc',
      });
      setRows(data.content || []);
      setPageInfo({ totalPages: data.totalPages ?? 0, totalElements: data.totalElements ?? 0 });
    } catch (err) {
      setError(
        err?.response?.status === 401 || err?.response?.status === 403
          ? 'You are not authorised to view users (Admin only).'
          : 'Could not load users. Please try again.'
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [role, status, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  function onSearchChange(value) {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(0);
      setSearch(value.trim());
    }, 400);
  }

  async function handleCreate(payload) {
    const created = await createUser(payload); // throws -> modal shows the error
    toast.success(`User created (ID ${created.userID}). Role: ${created.role}.`);
    setFormOpen(false);
    if (page !== 0) setPage(0);
    else load();
  }

  async function handleRemove() {
    setRemoveBusy(true);
    try {
      await deleteUser(removing.userID);
      toast.success(`User "${removing.name}" deleted.`);
      setRemoving(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Failed to delete user.'));
    } finally {
      setRemoveBusy(false);
    }
  }

  const from = pageInfo.totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min((page + 1) * PAGE_SIZE, pageInfo.totalElements);

  return (
    <div className="dash">
      <main className="page">
        <div className="page__heading">
          <div>
            <h1 className="page__title">Users</h1>
            <p className="page__subtitle">Create and browse login accounts.</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => setFormOpen(true)}>
            + Add User
          </button>
        </div>

        <div className="toolbar">
          <div className="toolbar__search">
            <label htmlFor="user-search" className="sr-only">Search users by name or email</label>
            <input id="user-search" type="search" className="field__input" placeholder="Search name or email…" value={searchInput} onChange={(e) => onSearchChange(e.target.value)} />
          </div>
          <div className="toolbar__filter">
            <label htmlFor="role-filter" className="field__label field__label--sm">Role</label>
            <select id="role-filter" className="field__input" value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }}>
              <option value="">All roles</option>
              {ROLE_LIST.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="toolbar__filter">
            <label htmlFor="status-filter" className="field__label field__label--sm">Status</label>
            <select id="status-filter" className="field__input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
              <option value="">All statuses</option>
              {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">User ID</th>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col" className="table__actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="table__state"><Spinner size={22} label="Loading" /> Loading…</td></tr>
              ) : error ? (
                <tr><td colSpan={6} className="table__state table__state--error">{error} <button type="button" className="btn btn--secondary btn--sm" onClick={load}>Retry</button></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="table__state">No users found.</td></tr>
              ) : (
                rows.map((u) => (
                  <tr key={u.userID}>
                    <td data-label="User ID">#{u.userID}</td>
                    <td data-label="Name">{u.name}</td>
                    <td data-label="Email">{u.email || '—'}</td>
                    <td data-label="Role">{u.role}</td>
                    <td data-label="Status"><StatusBadge status={u.status} tone={STATUS_TONE[u.status] || 'neutral'} /></td>
                    <td data-label="Actions" className="table__actions">
                      {u.userID === currentUser?.userID ? (
                        <span className="text-muted">You</span>
                      ) : (
                        <button type="button" className="btn btn--danger-ghost btn--sm" onClick={() => setRemoving(u)}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="pagination__info">
            {pageInfo.totalElements > 0 ? `Showing ${from}–${to} of ${pageInfo.totalElements}` : ' '}
          </span>
          <div className="pagination__controls">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={loading || page === 0}>← Previous</button>
            <span className="pagination__page">Page {pageInfo.totalPages === 0 ? 0 : page + 1} of {pageInfo.totalPages}</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPage((p) => p + 1)} disabled={loading || page + 1 >= pageInfo.totalPages}>Next →</button>
          </div>
        </div>
      </main>

      {formOpen && <UserFormModal onClose={() => setFormOpen(false)} onSubmit={handleCreate} />}

      {removing && (
        <ConfirmDialog
          title="Delete user?"
          message={`Permanently delete "${removing.name}" (${removing.role})? This removes their login account and cannot be undone.`}
          confirmLabel="Delete"
          busy={removeBusy}
          onConfirm={handleRemove}
          onCancel={() => (removeBusy ? null : setRemoving(null))}
        />
      )}
    </div>
  );
}
