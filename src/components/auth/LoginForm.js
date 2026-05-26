import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import './LoginForm.css';

export function LoginForm() {
  const { login } = useAuth();
  const { showError } = useToast();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { role: resolved } = await login(email, password);
      if (resolved === 'admin') nav('/admin');
      else if (resolved === 'doctor') nav('/doctor');
      else nav('/patient');
    } catch (err) {
      showError(err.response?.data?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="bmc-login-form" onSubmit={onSubmit}>
      <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <Button type="submit" loading={busy} loadingLabel="Signing in…">
        Sign in
      </Button>
      <p className="bmc-login-form__footer">
        New patient? <Link to="/register/patient">Create an account</Link>
        <br />
        Physician? <Link to="/register/doctor">Apply as a doctor</Link>
      </p>
    </form>
  );
}
