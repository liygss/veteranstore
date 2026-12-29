import { useState } from 'react';

// Foto profil, atau inisial nama jika belum ada / gagal dimuat
const Avatar = ({ user, className = 'w-9 h-9 text-sm' }) => {
  const [failed, setFailed] = useState(null);
  const initials = (user?.name || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return user?.avatar && failed !== user.avatar ? (
    <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailed(user.avatar)}
      className={`${className} rounded-full object-cover shrink-0 bg-line`} />
  ) : (
    <span aria-hidden="true" className={`${className} rounded-full shrink-0 bg-primary-dark text-white font-semibold inline-flex items-center justify-center`}>
      {initials}
    </span>
  );
};

export default Avatar;
