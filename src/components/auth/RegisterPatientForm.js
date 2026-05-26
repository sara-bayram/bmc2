import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { registerPatient } from '../../services/authApi';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import './LoginForm.css';

export function RegisterPatientForm() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    gender: '',
    address: '',
    date_of_birth: '',
  });
  const [busy, setBusy] = useState(false);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await registerPatient(form);
      localStorage.setItem('bmc_token', data.token);
      localStorage.setItem('bmc_role', data.role);
      await refresh();
      showSuccess('Account created. Welcome to your patient portal.');
      nav('/patient');
    } catch (err) {
      showError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="bmc-login-form" onSubmit={onSubmit}>
      <Input label="First name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} required />
      <Input label="Last name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} required />
      <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
      <Input label="Password" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required />
      <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
      <Input label="Date of birth" type="date" value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} />
      <Input label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)} />
      <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} />
      <Button type="submit" loading={busy} loadingLabel="Creating your account…">
        Create patient account
      </Button>
      <p className="bmc-login-form__footer">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
