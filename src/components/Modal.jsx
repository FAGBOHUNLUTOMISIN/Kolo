import React from 'react';
import { X } from 'lucide-react';
export default function Modal({ title, onClose, children, wide = false }) {
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <button className="icon-button modal-close" onClick={onClose} aria-label="Close"><X size={19}/></button>
      <h2>{title}</h2>{children}
    </section>
  </div>;
}
