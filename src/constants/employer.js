// Employer enums + status badge tones + allowed status transitions.

export const EMPLOYER_STATUSES = ['Active', 'Suspended', 'Deregistered'];

export const EMPLOYER_STATUS_TONE = {
  Active: 'success', // green
  Suspended: 'warning', // orange
  Deregistered: 'danger', // red
};

// Which status actions are available from each current status (per AC).
export const EMPLOYER_STATUS_TRANSITIONS = {
  Active: [{ to: 'Suspended', label: 'Suspend', tone: 'danger' }],
  Suspended: [
    { to: 'Active', label: 'Reactivate', tone: 'primary' },
    { to: 'Deregistered', label: 'Deregister', tone: 'danger' },
  ],
  Deregistered: [],
};

// No "list sectors" endpoint exists; these seed the filter/datalist and are
// merged with any sectors present in the loaded data.
export const COMMON_INDUSTRY_SECTORS = [
  'Manufacturing',
  'Construction',
  'IT / Software',
  'Automotive',
  'Healthcare',
  'Hospitality',
  'Retail',
  'Electrical',
  'Textiles',
  'Agriculture',
  'Logistics',
  'Other',
];
