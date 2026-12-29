import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { safeNext } from '../utils';
import AuthLayout from './ui/AuthLayout';
import GoogleButton from './ui/GoogleButton';
import PasswordField from './ui/PasswordField';

const Register = () => {
  const { register, currentUser } = useApp();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (currentUser) return <Navigate to={safeNext(params.get('next'))} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await register(name.trim(), email.trim(), password);
    setBusy(false);
    if (result.error) setError(result.error);
    else if (!result.data.session) setSent(true); // perlu verifikasi email dulu
  };

  if (sent) {
    return (
      <AuthLayout title="Cek emailmu">
        <p role="status" className="text-sm">Kami mengirim tautan verifikasi ke <strong className="wrap-anywhere">{email}</strong>. Buka tautannya untuk mengaktifkan akun. Jika tidak ada, cek folder spam.</p>
        <p className="text-sm text-muted mt-3">Sudah pernah mendaftar dengan email ini? Tidak ada email baru yang dikirim, langsung masuk saja.</p>
        <Link to="/login" className="btn-primary w-full mt-5">Ke halaman masuk</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Daftar" subtitle={<>Sudah punya akun? <Link to={`/login?${params}`} className="link">Masuk</Link></>} error={error}>
      <GoogleButton onError={setError} />
      <form onSubmit={submit} className="space-y-4">
        <div><label htmlFor="name" className="label">Nama lengkap</label>
          <input id="name" required maxLength={80} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="input" /></div>
        <div><label htmlFor="email" className="label">Email kampus</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="npm@student.upnjatim.ac.id" />
          <p className="hint">Hanya email mahasiswa UPN Jatim yang bisa mendaftar.</p></div>
        <PasswordField id="password" label="Password" autoComplete="new-password" minLength={8} hint="Minimal 8 karakter." value={password} onChange={setPassword} />
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Memproses...' : 'Daftar'}</button>
        <p className="text-xs text-muted">Dengan mendaftar kamu menyetujui <Link to="/bantuan#ketentuan" className="link">ketentuan dan privasi</Link>.</p>
      </form>
    </AuthLayout>
  );
};

export default Register;
