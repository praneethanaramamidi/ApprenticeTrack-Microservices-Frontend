// Central role definitions and role -> landing route mapping.
// Roles come from the backend UserRole enum (case-sensitive Java names).

export const ROLES = {
  TRAINEE: 'Trainee',
  EMPLOYER: 'Employer',
  ASSESSOR: 'Assessor',
  PLACEMENT_OFFICER: 'PlacementOfficer',
  STIPEND_ADMIN: 'StipendAdmin',
  ADMIN: 'Admin',
};

// Where each role lands after login (Module 4.1 spec).
export const ROLE_HOME = {
  Trainee: '/trainee',
  Employer: '/employer',
  Assessor: '/assessor',
  PlacementOfficer: '/placement',
  StipendAdmin: '/stipend',
  Admin: '/admin',
};

// Human-friendly labels for the destination dashboards.
export const ROLE_DASHBOARD_LABEL = {
  Trainee: 'Trainee Portal',
  Employer: 'Employer Console',
  Assessor: 'Assessor Workbench',
  PlacementOfficer: 'Placement Officer Console',
  StipendAdmin: 'Stipend Admin Dashboard',
  Admin: 'Admin Console',
};

export function homePathForRole(role) {
  return ROLE_HOME[role] || '/login';
}
