import type { ReactNode } from 'react';
import { PrimaryButton } from './PrimaryButton';

type ModalProps = {
  title: string;
  isOpen: boolean;
  children: ReactNode;
  onClose: () => void;
};

export function Modal({ title, isOpen, children, onClose }: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <PrimaryButton variant="secondary" type="button" onClick={onClose} aria-label="Close modal">
            Close
          </PrimaryButton>
        </div>
        {children}
      </div>
    </div>
  );
}
