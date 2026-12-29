import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';
import AuthLayout from './ui/AuthLayout';
import PasswordField from './ui/PasswordField';
import { Loading } from './ui/States';

// Dibuka dari tautan email (Supabase membuat sesi otomatis) atau dari halaman profil
const ResetPassword = () => {
  const { currentUser, authReady, updatePassword, showToast } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!authReady) return <Loading />;
  if (!currentUser) {
    return <AuthLayout title="Tautan tidak berlaku"><p className="text-sm">Tautan ini salah atau sudah kedaluwarsa. Minta tautan baru lewat &ldquo;Lupa password&rdquo;.</p>
      <Link to="/login" className="btn-primary w-full mt-5">Ke halaman masuk</Link></AuthLayout>;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await updatePassword(password);
    setBusy(false);
    if (result.error) return setError(result.error);
    showToast('Password diperbarui');
    navigate('/');
  };

  return (
    <AuthLayout title="Password baru" subtitle={currentUser.email} error={error}>
      <form onSubmit={submit} className="space-y-4">
        <PasswordField id="password" label="Password baru" autoComplete="new-password" minLength={8} hint="Minimal 8 karakter." value={password} onChange={setPassword} />
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Menyimpan...' : 'Simpan password'}</button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
