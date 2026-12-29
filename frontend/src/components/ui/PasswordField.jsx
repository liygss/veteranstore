import { useState } from 'react';

const PasswordField = ({ id, label, value, onChange, autoComplete, minLength, hint }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} required minLength={minLength} autoComplete={autoComplete} value={value}
          onChange={e => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} className="input pr-12" />
        <button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'} className="btn-icon absolute right-0 top-0">
          <i className={`fa-solid ${visible ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true"></i>
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
    </div>
  );
};

export default PasswordField;
