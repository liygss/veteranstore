import { useState } from 'react';
import Modal from './Modal';
import PriceInput from './PriceInput';

/** Dialog satu kolom harga. onSubmit(harga) mengembalikan true jika berhasil. */
const PriceModal = ({ title, label, hint, submitLabel, onSubmit, onClose }) => {
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await onSubmit(Number(price))) onClose();
    else setBusy(false);
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <label htmlFor="modal-price" className="label">{label}</label>
        <PriceInput id="modal-price" required value={price} onChange={setPrice} placeholder="0" autoComplete="off" />
        {hint && <p className="hint">{hint}</p>}
        <button disabled={busy} className="btn-primary w-full mt-4">{submitLabel}</button>
      </form>
    </Modal>
  );
};

export default PriceModal;
