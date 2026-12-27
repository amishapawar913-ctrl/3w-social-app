import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      onLogin(await api(`/auth/${signup ? 'signup' : 'login'}`, Object.fromEntries(new FormData(e.target))));
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>{signup ? 'Create your account' : 'Log in to Social'}</h1>
      {signup && <input name="username" placeholder="Username" maxLength="30" required />}
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password (6+ characters)" minLength="6" required />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'Have an account? Log in' : 'New here? Sign up'}
      </button>
    </form>
  );
}
