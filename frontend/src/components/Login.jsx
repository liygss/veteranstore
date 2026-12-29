import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { safeNext } from '../utils';
import AuthLayout from './ui/AuthLayout';
import GoogleButton from './ui/GoogleButton';
import PasswordField from './ui/PasswordField';

const Login = () => {
  const { login, requestPasswordReset, currentUser } = useApp();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (currentUser) return <Navigate to={safeNext(params.get('next'))} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await (forgot ? requestPasswordReset(email) : login(email, password));
    setBusy(false);
    if (result.error) setError(result.error);
    else if (forgot) setSent(true);
  };
  const switchMode = () => { setForgot(f => !f); setError(null); setSent(false); };

  const emailField = (
    <div>
      <label htmlFor="email" className="label">Email kampus</label>
      <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="npm@student.upnjatim.ac.id" />
    </div>
  );

  if (forgot) {
    return (
      <AuthLayout title="Lupa password" subtitle="Kami kirim tautan untuk membuat password baru." error={error}>
        {sent ? <p role="status" className="text-sm bg-primary-light rounded-lg p-3">Jika {email} terdaftar, tautannya sudah dikirim. Cek juga folder spam.</p>
          : <form onSubmit={submit} className="space-y-4">{emailField}<button disabled={busy} className="btn-primary w-full">{busy ? 'Mengirim...' : 'Kirim tautan'}</button></form>}
        <button onClick={switchMode} className="link text-sm mt-5 min-h-11">Kembali ke halaman masuk</button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Masuk" subtitle={<>Belum punya akun? <Link to={`/register?${params}`} className="link">Daftar</Link></>} error={error}>
      <GoogleButton onError={setError} />
      <form onSubmit={submit} className="space-y-4">
        {emailField}
        <PasswordField id="password" label="Password" autoComplete="current-password" value={password} onChange={setPassword} />
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Memproses...' : 'Masuk'}</button>
      </form>
      <button onClick={switchMode} className="link text-sm mt-3 min-h-11">Lupa password?</button>
    </AuthLayout>
  );
};

export default Login;
