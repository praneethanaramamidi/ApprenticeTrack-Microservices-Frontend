import { useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { forgotPassword } from '../api/auth';
import './LoginPage.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const emailError = !email.trim()
    ? 'Email is required'
    : !EMAIL_RE.test(email.trim())
      ? 'Enter a valid email address'
      : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    setError('');
    if (emailError) return;
    setSubmitting(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      if (err?.response?.status === 429) {
        setError('Too many requests. Please try again in an hour.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <header className="login__header">
          <div className="login__brand" aria-hidden="true">AT</div>
          <h1 className="login__title">Forgot password</h1>
          <p className="login__subtitle">We&apos;ll email you a reset link</p>
        </header>

        {sent ? (
          <div className="login__banner login__banner--info" role="status">
            If an account exists with this email, a reset link has been sent. Check your inbox.
          </div>
        ) : (
          <form className="login__form" onSubmit={handleSubmit} noValidate>
            {error && <div className="login__banner login__banner--error" role="alert">{error}</div>}

            <div className="field">
              <label className="field__label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="field__input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                aria-invalid={touched && Boolean(emailError)}
                aria-describedby={touched && emailError ? 'email-error' : undefined}
                disabled={submitting}
              />
              {touched && emailError && <p id="email-error" className="field__error" role="alert">{emailError}</p>}
            </div>

            <button type="submit" className="btn btn--primary login__submit" disabled={Boolean(emailError) || submitting} aria-busy={submitting}>
              {submitting ? (<><Spinner size={18} inline label="Sending" /><span>Sending…</span></>) : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="login__footnote login__footnote--center">
          <Link to="/login" className="login__link">← Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
