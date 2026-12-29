const QtyInput = ({ value, max, onChange }) => (
  <div className="inline-flex items-center border border-line rounded-lg bg-white">
    <button type="button" className="btn-icon" aria-label="Kurangi jumlah" disabled={value <= 1} onClick={() => onChange(value - 1)}>
      <i className={`fa-solid fa-minus text-xs ${value <= 1 ? 'opacity-30' : ''}`} aria-hidden="true"></i>
    </button>
    <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
    <button type="button" className="btn-icon" aria-label="Tambah jumlah" disabled={value >= max} onClick={() => onChange(value + 1)}>
      <i className={`fa-solid fa-plus text-xs ${value >= max ? 'opacity-30' : ''}`} aria-hidden="true"></i>
    </button>
  </div>
);

export default QtyInput;
