import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { homePathForRole } from '../auth/roles';
import Spinner from '../components/Spinner';
import './LoginPage.css';

// Simple, robust email pattern for client-side format validation.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value) {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_RE.test(value.trim())) return 'Enter a valid email address';
  return '';
}

function validatePassword(value) {
  if (!value) return 'Password is required';
  return '';
}

// Map the ?reason= query param to a friendly informational banner.
const REASON_MESSAGES = {
  'session-expired':
    'Your session has expired. Please sign in again to continue.',
  'logged-out': 'You have been signed out.',
};

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [info, setInfo] = useState('');

  const emailRef = useRef(null);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (isAuthenticated) {
      navigate(homePathForRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Show informational banner (e.g. after session expiry) and focus email.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reason = params.get('reason');
    if (reason && REASON_MESSAGES[reason]) {
      setInfo(REASON_MESSAGES[reason]);
    }
    emailRef.current?.focus();
  }, [location.search]);

  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  const isValid = !emailError && !passwordError;

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched({ email: true, password: true });
    if (!isValid) return;

    setFormError('');
    setSubmitting(true);
    try {
      const profile = await login(email.trim(), password);
      navigate(homePathForRole(profile.role), { replace: true });
    } catch (err) {
      // Deliberately generic: never reveal which field was wrong.
      const status = err?.response?.status;
      if (status === 401 || status === 400) {
        setFormError('Invalid email or password. Please try again.');
      } else if (status === 503) {
        setFormError(
          'The authentication service is temporarily unavailable. Please try again shortly.'
        );
      } else {
        setFormError(
          'Something went wrong while signing you in. Please try again.'
        );
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <header className="login__header">
          <div className="login__brand" aria-hidden="true">
            AT
          </div>
          <h1 className="login__title">ApprenticeTrack</h1>
          <p className="login__subtitle">Sign in to your account</p>
        </header>

        {info && (
          <div className="login__banner login__banner--info" role="status">
            {info}
          </div>
        )}

        {formError && (
          <div className="login__banner login__banner--error" role="alert">
            {formError}
          </div>
        )}

        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="email" className="field__label">
              Email
            </label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              className="field__input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              aria-required="true"
              aria-invalid={touched.email && Boolean(emailError)}
              aria-describedby={
                touched.email && emailError ? 'email-error' : undefined
              }
              disabled={submitting}
            />
            {touched.email && emailError && (
              <p id="email-error" className="field__error" role="alert">
                {emailError}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="password" className="field__label">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="field__input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              aria-required="true"
              aria-invalid={touched.password && Boolean(passwordError)}
              aria-describedby={
                touched.password && passwordError ? 'password-error' : undefined
              }
              disabled={submitting}
            />
            {touched.password && passwordError && (
              <p id="password-error" className="field__error" role="alert">
                {passwordError}
              </p>
            )}
          </div>

          <div className="login__row">
            <Link to="/forgot-password" className="login__link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="btn btn--primary login__submit"
            disabled={!isValid || submitting}
            aria-busy={submitting}
          >
            {submitting ? (
              <>
                <Spinner size={18} inline label="Signing in" />
                <span>Signing in…</span>
              </>
            ) : (
              'Login'
            )}
          </button>
        </form>

        <p className="login__footnote login__footnote--center">
          Don&apos;t have an account? <Link to="/register" className="login__link">Create one</Link>
        </p>
      </div>

      <p className="login__footnote">
        ApprenticeTrack · Skilling &amp; Placement Platform
      </p>
    </div>
  );
}
