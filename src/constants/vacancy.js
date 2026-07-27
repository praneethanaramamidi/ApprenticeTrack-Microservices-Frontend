// Vacancy enums, tones, and sort options.

export const VACANCY_STATUSES = ['Open', 'PartiallyFilled', 'Filled', 'Expired'];

export const VACANCY_STATUS_LABEL = {
  Open: 'Open',
  PartiallyFilled: 'Partially Filled',
  Filled: 'Filled',
  Expired: 'Expired',
};

export const VACANCY_STATUS_TONE = {
  Open: 'success',
  PartiallyFilled: 'warning',
  Filled: 'info',
  Expired: 'neutral',
};

// Sort options. `client: true` means fill % is computed and sorted in-browser
// (not a server-side sortable field).
export const VACANCY_SORTS = [
  { key: 'postedDate', label: 'Posted Date' },
  { key: 'stipendOffered', label: 'Stipend Offered' },
  { key: 'fill', label: 'Fill %', client: true },
];

export function fillPercent(v) {
  const total = Number(v.vacancyCount) || 0;
  if (total === 0) return 0;
  return ((Number(v.filledCount) || 0) / total) * 100;
}
