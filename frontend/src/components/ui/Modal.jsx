import { useEffect, useRef } from 'react';

// <dialog> bawaan browser: fokus terkunci di dalam dan Esc menutup
const Modal = ({ title, onClose, children }) => {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="modal-title"
      onClick={e => { if (e.target === ref.current) ref.current.close(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 text-ink">
      <div className="p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 id="modal-title" className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={() => ref.current.close()} className="btn-icon -mr-2" aria-label="Tutup">
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
