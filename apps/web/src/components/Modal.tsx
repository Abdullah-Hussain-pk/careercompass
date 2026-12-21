/**
 * FILE: apps/web/src/components/Modal.tsx
 * PURPOSE: Pop-up dialog with a title, close button and Escape-key support.
 * USED BY: Booking, career editor, delete-account and similar pop-ups.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change pop-up look -> CSS classes starting with `.modal` (styles/components.css).
 *  - To change close behaviour -> the onClose / key handler below.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Pop-up dialog. Calls `onClose` for the X button or Escape. */
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    const el = ref.current;
    return () => el?.close();
  }, []);
  return (
    <dialog
      className={`modal ${wide ? 'wide' : ''}`}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
