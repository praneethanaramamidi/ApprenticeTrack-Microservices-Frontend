// Public auth endpoints (registration + password reset). All called without a
// bearer token.

import api from './client';

/**
 * Public employer self-registration. Creates the employer company AND a linked
 * Employer login account in one call (role is forced to Employer server-side).
 * body: {
 *   companyName, industrySector, address, contactPerson, apprenticeshipCapacity,
 *   name, email, phone, password
 * }
 * Backend: POST /api/auth/register-employer (auth-service, public).
 */
export function registerEmployer(body) {
  return api
    .post('/api/auth/register-employer', body, { skipAuth: true })
    .then((r) => r.data);
}

export function forgotPassword(email) {
  return api.post('/api/auth/forgot-password', { email }, { skipAuth: true }).then((r) => r.data);
}

/** GET /api/auth/reset-password?token= -> validates the token (throws on invalid). */
export function validateResetToken(token) {
  return api.get('/api/auth/reset-password', { params: { token }, skipAuth: true }).then((r) => r.data);
}

export function resetPassword({ token, newPassword, confirmPassword }) {
  return api
    .post('/api/auth/reset-password', { token, newPassword, confirmPassword }, { skipAuth: true })
    .then((r) => r.data);
}
