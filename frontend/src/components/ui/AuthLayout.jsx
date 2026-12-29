// Kerangka halaman masuk, daftar, dan reset password
const AuthLayout = ({ title, subtitle, error, children }) => (
  <div className="page max-w-md">
    <div className="card p-6 md:p-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
      {error && <p role="alert" className="text-sm text-red-800 bg-red-50 rounded-lg p-3 mt-4">{error}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
);

export default AuthLayout;
