import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useToast } from '../components/toast/ToastContext';
import { resetPassword, validateResetToken } from '../api/auth';
import PasswordStrength, { isStrongPassword } from '../components/auth/PasswordStrength';
import './LoginPage.css';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();

  const [tokenState, setTokenState] = useState('validating'); // validating | valid | invalid
  const [tokenMessage, setTokenMessage] = useState('');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Validate the token on load.
  useEffect(() => {
    let alive = true;
    if (!token) {
      setTokenState('invalid');
      setTokenMessage('This reset link is missing its token.');
      return undefined;
    }
    validateResetToken(token)
      .then(() => alive && setTokenState('valid'))
      .catch((err) => {
        if (!alive) return;
        setTokenState('invalid');
        setTokenMessage(err?.response?.data?.message || 'This reset link is invalid or has expired.');
      });
    return () => { alive = false; };
  }, [token]);

  const errors = useMemo(() => {
    const e = {};
    if (!password) e.password = 'Password is required';
    else if (!isStrongPassword(password)) e.password = 'Password does not meet the requirements';
    if (!confirm) e.confirm = 'Please confirm your password';
    else if (confirm !== password) e.confirm = 'Passwords do not match';
    return e;
  }, [password, confirm]);
  const isValid = Object.keys(errors).length === 0;
  const err = (f) => (touched[f] && errors[f] ? errors[f] : '');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ password: true, confirm: true });
    setFormError('');
    if (!isValid) return;
    setSubmitting(true);
    try {
      await resetPassword({ token, newPassword: password, confirmPassword: confirm });
      toast.success('Password reset successfully. Please login with your new password.');
      navigate('/login', { replace: true });
    } catch (error) {
      const status = error?.response?.status;
      const msg = error?.response?.data?.message || '';
      if (status === 400 && /used|already/i.test(msg)) {
        setFormError('This reset link has already been used. Request a new one.');
      } else if (status === 400) {
        setFormError(msg || 'This reset link is invalid or has expired. Request a new one.');
      } else {
        setFormError('Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <header className="login__header">
          <div className="login__brand" aria-hidden="true">AT</div>
          <h1 className="login__title">Reset password</h1>
          <p className="login__subtitle">Choose a new password</p>
        </header>

        {tokenState === 'validating' ? (
          <div className="login__center-state">
            <Spinner size={28} label="Validating link" /> <span>Validating your reset link…</span>
          </div>
        ) : tokenState === 'invalid' ? (
          <>
            <div className="login__banner login__banner--error" role="alert">{tokenMessage}</div>
            <Link to="/forgot-password" className="btn btn--primary login__submit">Request a new reset link</Link>
          </>
        ) : (
          <form className="login__form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="login__banner login__banner--error" role="alert">
                {formError}
                {' '}
                <Link to="/forgot-password" className="login__link">Request a new one</Link>
              </div>
            )}

            <div className="field">
              <label className="field__label" htmlFor="password">New Password</label>
              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="field__input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  aria-invalid={Boolean(err('password'))}
                />
                <button type="button" className="password-toggle" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <PasswordStrength password={password} />
              {err('password') && <p className="field__error" role="alert">{err('password')}</p>}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="confirm">Confirm Password</label>
              <input
                id="confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="field__input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
                aria-invalid={Boolean(err('confirm'))}
              />
              {err('confirm') && <p className="field__error" role="alert">{err('confirm')}</p>}
            </div>

            <button type="submit" className="btn btn--primary login__submit" disabled={!isValid || submitting} aria-busy={submitting}>
              {submitting ? (<><Spinner size={18} inline label="Resetting" /><span>Resetting…</span></>) : 'Reset Password'}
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
