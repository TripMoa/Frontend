// src/features/user/components/modal/DeleteAccountModal.tsx

import React from "react";
import { AlertTriangle } from "lucide-react";
import { MODAL_MESSAGES } from "../../hooks/User.constant";

type DeleteAccountModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function DeleteAccountModal({
  open,
  onClose,
  onConfirm,
}: DeleteAccountModalProps) {
  if (!open) return null;

  return (
    <div className="tm-overlay" onClick={onClose}>
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label={MODAL_MESSAGES.DELETE.TITLE}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">{MODAL_MESSAGES.DELETE.TITLE}</h3>
          <button type="button" className="tm-btn tm-btn--sm" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="tm-modal__body">
          <div className="tm-confirm">
            <AlertTriangle size={40} className="tm-ico" style={{ color: "var(--tm-danger)" }} aria-hidden="true" />
            <p className="tm-confirm__desc">
              {MODAL_MESSAGES.DELETE.DESCRIPTION.split("\n").map((line, i, arr) => (
                <React.Fragment key={i}>
                  {i === 1 ? <strong>{line}</strong> : line}
                  {i < arr.length - 1 && <br />}
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        <div className="tm-modal__foot">
          <button type="button" className="tm-btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="tm-btn tm-btn--danger" onClick={onConfirm}>
            {MODAL_MESSAGES.DELETE.BUTTON}
          </button>
        </div>
      </div>
    </div>
  );
}
