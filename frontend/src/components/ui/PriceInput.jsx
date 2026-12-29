/** Kolom rupiah: value & onChange berupa angka dalam string ('' = kosong) */
const PriceInput = ({ value, onChange, maxDigits = 9, ...props }) => (
  <input {...props} inputMode="numeric" className="input" value={value === '' ? '' : Number(value).toLocaleString('id-ID')}
    onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, maxDigits))} />
);

export default PriceInput;
