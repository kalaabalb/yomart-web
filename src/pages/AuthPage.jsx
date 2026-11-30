import { ArrowRight, Eye, EyeOff, LifeBuoy, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { loginCustomer, registerCustomer } from '../api/customer.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { getAuthReturnTarget } from '../auth/routes.js';
import { setCustomerSession } from '../auth/session.js';
import { validateLogin, validateRegistration } from '../auth/validation.js';

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, sessionNotice } = useAuth();
  const mode = location.pathname === '/register' ? 'register' : 'login';
  const [values, setValues] = useState({ identifier: '', name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(location.state?.notice || '');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (session) navigate(getAuthReturnTarget(location), { replace: true });
  }, [session, location, navigate]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    const validation = mode === 'login' ? validateLogin(values) : validateRegistration(values);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    setBusy(true);
    try {
      const result = mode === 'login'
        ? await loginCustomer(values.identifier.trim(), values.password)
        : await registerCustomer({ name: values.name.trim().toLowerCase(), email: values.email.trim().toLowerCase(), password: values.password });
      setCustomerSession(result?.token, result?.user);
      navigate(getAuthReturnTarget(location), { replace: true });
    } catch (error) {
      setMessage(error.message || 'We could not complete sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (session) return null;

  const checkoutIntent = location.state?.reason === 'checkout' ||
    location.state?.from?.pathname === '/checkout' || location.state?.from === '/checkout';
  const protectedIntent = Boolean(location.state?.from);
  return <div className={`page-wrap account-page auth-page auth-page-${mode}`} data-page-transition>
    <aside className="auth-side auth-side-brand">
      <Link className="auth-side-wordmark" to="/" aria-label="YoMart home">
        <img src="/yomart_gold_mark.png" alt="" /><span>YoMart</span>
      </Link>
      <div className="auth-laptop-art" aria-hidden="true"><span /></div>
      <div className="auth-side-copy">
        <span className="eyebrow">Your YoMart account</span>
        <h2>{mode === 'login' ? 'Welcome Back!' : 'Join YoMart.'}</h2>
        <p>{mode === 'login' ? 'Sign in to continue your shopping journey.' : 'Create an account to continue your shopping journey.'}</p>
      </div>
    </aside>

    <section className="account-card" aria-labelledby="auth-title">
      <nav className="auth-mode-tabs" aria-label="Account access">
        <Link to="/login" state={location.state} aria-current={mode === 'login' ? 'page' : undefined}>Sign In</Link>
        <Link to="/register" state={location.state} aria-current={mode === 'register' ? 'page' : undefined}>Create Account</Link>
      </nav>
      <h1 id="auth-title" className="auth-card-heading">{mode === 'login' ? 'Sign In' : 'Create Account'}</h1>
      <p className="auth-card-intro">{checkoutIntent
        ? 'An account is required to place an order. Your cart is saved while you sign in or register.'
        : protectedIntent
          ? 'Sign in or create an account to continue to the page you requested.'
          : mode === 'login' ? 'Sign in to continue your shopping journey.' : 'Create your YoMart customer account.'}</p>
      {(sessionNotice || message) && <div className="form-message form-message-error" role="alert">{message || sessionNotice}</div>}
      <form className="account-form" onSubmit={submit} noValidate>
        {mode === 'register' ? <>
          <label><span>Username</span><span className="auth-input-wrap"><UserRound size={18} aria-hidden="true" /><input autoComplete="username" placeholder="Choose a username" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} aria-invalid={Boolean(errors.name)} />{errors.name && <small>{errors.name}</small>}</span></label>
          <label><span>Email address <em>(required)</em></span><span className="auth-input-wrap"><Mail size={18} aria-hidden="true" /><input type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} aria-invalid={Boolean(errors.email)} />{errors.email && <small>{errors.email}</small>}</span></label>
        </> : <label><span>Username or email</span><span className="auth-input-wrap"><UserRound size={18} aria-hidden="true" /><input autoComplete="username" placeholder="Enter your username or email" value={values.identifier} onChange={(event) => setValues({ ...values, identifier: event.target.value })} aria-invalid={Boolean(errors.identifier)} />{errors.identifier && <small>{errors.identifier}</small>}</span></label>}
        <label><span>Password</span><span className="auth-input-wrap"><LockKeyhole size={18} aria-hidden="true" /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? 'Enter your password' : 'Create a password'} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} aria-invalid={Boolean(errors.password)} /><button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>{errors.password && <small>{errors.password}</small>}</span></label>
        {mode === 'register' && <label><span>Confirm password</span><span className="auth-input-wrap"><LockKeyhole size={18} aria-hidden="true" /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" value={values.confirmPassword} onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })} aria-invalid={Boolean(errors.confirmPassword)} />{errors.confirmPassword && <small>{errors.confirmPassword}</small>}</span></label>}
        {mode === 'login' && <p className="auth-forgot-note">Password recovery is not currently available.</p>}
        <button className="button button-primary account-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'} <ArrowRight size={17} /></button>
      </form>
      <p className="account-limitation">{mode === 'login'
        ? 'Use your username or email address to sign in.'
        : 'Email is required to create an account. Email verification is not currently available.'}</p>
    </section>

    <aside className="auth-side auth-side-help">
      <img className="auth-help-art" src="/homepage-headphones-hero.png" alt="" aria-hidden="true" />
      <div className="auth-help-copy">
        <LifeBuoy size={20} aria-hidden="true" />
        <span className="eyebrow">Customer support</span>
        <h2>Need Help?</h2>
        <p>Find answers and view the contact options currently published by YoMart.</p>
        <Link className="button button-ghost" to="/support">Visit Support <ArrowRight size={15} /></Link>
      </div>
    </aside>
  </div>;
}
