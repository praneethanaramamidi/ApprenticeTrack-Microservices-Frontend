// Searchable placement picker. Lets a user choose a placement by trainee/employer
// name instead of having to know the numeric placement ID. Wraps SearchableSelect
// over a one-time client-side cache of placements (the backend has no name search).

import { useCallback, useRef } from 'react';
import SearchableSelect from '../ui/SearchableSelect';
import { listPlacements } from '../../api/placements';

export function placementLabel(p) {
  const trainee = p.traineeName || `Trainee #${p.traineeID}`;
  const employer = p.employerName || `Employer #${p.employerID}`;
  return `${trainee} — ${employer} (#${p.placementID})`;
}

export default function PlacementSelect({ value, selectedLabel, onSelect, invalid = false }) {
  const cacheRef = useRef(null);

  const loadAll = useCallback(async () => {
    if (cacheRef.current) return cacheRef.current;
    const page = await listPlacements({ page: 0, size: 500, sort: 'placementDate,desc' });
    const opts = (page.content || []).map((p) => ({
      value: p.placementID,
      traineeID: p.traineeID,
      label: placementLabel(p),
      _search: `${p.traineeName || ''} ${p.employerName || ''} ${p.placementID}`.toLowerCase(),
    }));
    cacheRef.current = opts;
    return opts;
  }, []);

  const fetchOptions = useCallback(
    async (query) => {
      const all = await loadAll();
      const q = query.toLowerCase();
      const matched = q ? all.filter((o) => o._search.includes(q)) : all;
      return matched.slice(0, 50);
    },
    [loadAll]
  );

  return (
    <SearchableSelect
      value={value}
      selectedLabel={selectedLabel}
      placeholder="Search placement by trainee or employer…"
      fetchOptions={fetchOptions}
      onSelect={onSelect}
      invalid={invalid}
    />
  );
}
