import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { registerDoctor } from '../../services/authApi';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/Button';
import { Input, TextArea } from '../common/Input';
import './LoginForm.css';

export function RegisterDoctorForm() {
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    specialization: '',
    qualification: '',
    bio: '',
    research_interests: '',
  });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await registerDoctor(form);
      showSuccess('Application submitted. An administrator will review your profile.');
      setDone(true);
    } catch (err) {
      showError(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="bmc-login-form">
        <p>Thank you. Your application was submitted and is pending administrator approval.</p>
        <p className="bmc-login-form__footer">
          <Link to="/login">Return to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <form className="bmc-login-form" onSubmit={onSubmit}>
      <Input label="First name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} required />
      <Input label="Last name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} required />
      <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
      <Input label="Password" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required />
      <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
      <Input label="Specialization" value={form.specialization} onChange={(e) => set('specialization', e.target.value)} />
      <Input label="Qualification" value={form.qualification} onChange={(e) => set('qualification', e.target.value)} />
      <TextArea label="Bio" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
      <TextArea label="Research interests" value={form.research_interests} onChange={(e) => set('research_interests', e.target.value)} />
      <Button type="submit" loading={busy} loadingLabel="Submitting application…">
        Submit application
      </Button>
      <p className="bmc-login-form__footer">
        <Link to="/login">Back to sign in</Link>
      </p>
    </form>
  );
}
