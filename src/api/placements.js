// Placement API — routed through the gateway.

import api from './client';

export function listPlacements({
  traineeID,
  employerID,
  vacancyID,
  status,
  page = 0,
  size = 10,
  sort = 'placementDate,desc',
} = {}) {
  const params = { page, size, sort };
  if (traineeID) params.traineeID = traineeID;
  if (employerID) params.employerID = employerID;
  if (vacancyID) params.vacancyID = vacancyID;
  if (status) params.status = status;
  return api.get('/api/placements', { params }).then((r) => r.data);
}

export function getPlacement(id) {
  return api.get(`/api/placements/${id}`).then((r) => r.data);
}

/** body: { traineeID, vacancyID, employerID, supervisorName, supervisorPhone, placementDate? } */
export function createPlacement(body) {
  return api.post('/api/placements', body).then((r) => r.data);
}

/** PUT status. body { status } */
export function updatePlacementStatus(id, status) {
  return api.put(`/api/placements/${id}/status`, { status }).then((r) => r.data);
}

/** The trainee's current active placement (or null if none). */
export function getActivePlacementForTrainee(traineeID) {
  return listPlacements({ traineeID, status: 'Active', page: 0, size: 1 }).then(
    (page) => (page.content && page.content[0]) || null
  );
}

/** Cheap count of an employer's active placements via Page.totalElements. */
export function countActivePlacements(employerID) {
  return listPlacements({ employerID, status: 'Active', page: 0, size: 1 }).then(
    (page) => page.totalElements ?? 0
  );
}
