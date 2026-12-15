import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { FormField } from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { FieldErrors } from '../types';
import { hasErrors, validateLogin, validateRegister } from '../utils/validation';

type Mode = 'login' | 'register';

// Login and register are similar enough that one component with a mode flag
// reads better than two near-identical files.
export function AuthPage({ mode }: { mode: Mode }) {
  const isRegister = mode === 'register';
  useDocumentTitle(isRegister ? 'Sign up' : 'Log in');

  const { user, login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={redirectTo} replace />;

  const update = (field: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const clientErrors = isRegister
      ? validateRegister(form.name, form.email, form.password)
      : validateLogin(form.email, form.password);

    if (hasErrors(clientErrors)) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(form.name.trim(), form.email.trim(), form.password);
        toast.success('Welcome aboard!');
      } else {
        await login(form.email.trim(), form.password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && hasErrors(err.fieldErrors)) setErrors(err.fieldErrors);
      else setFormError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  };

  return (
    <section className="auth">
      <form className="form card" onSubmit={handleSubmit} noValidate>
        <span className="eyebrow auth__badge">{isRegister ? 'Join in' : 'Hello again'}</span>
        <h1>{isRegister ? 'Create an account' : 'Welcome back'}</h1>
        <p className="muted">
          {isRegister ? 'Sign up to start publishing posts.' : 'Log in to write and manage posts.'}
        </p>

        {formError && (
          <div className="alert alert--error" role="alert">
            {formError}
          </div>
        )}

        {isRegister && (
          <FormField id="name" label="Name" error={errors.name}>
            {(props) => (
              <input {...props} value={form.name} onChange={update('name')} autoComplete="name" />
            )}
          </FormField>
        )}

        <FormField id="email" label="Email" error={errors.email}>
          {(props) => (
            <input
              {...props}
              type="email"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
            />
          )}
        </FormField>

        <FormField
          id="password"
          label="Password"
          error={errors.password}
          hint={isRegister ? 'At least 8 characters, with a letter and a number' : undefined}
        >
          {(props) => (
            <input
              {...props}
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          )}
        </FormField>

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </button>

        <p className="muted auth__switch">
          {isRegister ? (
            <>
              Already have an account?{' '}
              <Link to="/login" state={location.state}>
                Log in
              </Link>
            </>
          ) : (
            <>
              New here?{' '}
              <Link to="/register" state={location.state}>
                Create an account
              </Link>
            </>
          )}
        </p>
      </form>
    </section>
  );
}
