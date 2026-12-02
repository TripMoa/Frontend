// src/features/user/components/modal/VerifyModal.tsx

import React from "react";
import { Shield } from "lucide-react";
import { MODAL_MESSAGES } from "../../hooks/User.constant";

type VerifyModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function VerifyModal({
  open,
  onClose,
  onConfirm,
}: VerifyModalProps) {
  if (!open) return null;

  return (
    <div className="tm-overlay" onClick={onClose}>
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label={MODAL_MESSAGES.VERIFY.TITLE}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">{MODAL_MESSAGES.VERIFY.TITLE}</h3>
          <button type="button" className="tm-btn tm-btn--sm" onClick={onClose}>
            닫기
          </button>
        </div>

        <div className="tm-modal__body">
          <div className="tm-confirm">
            <Shield size={40} className="tm-ico" style={{ color: "var(--tm-ok)" }} aria-hidden="true" />
            <p className="tm-confirm__desc">
              {MODAL_MESSAGES.VERIFY.DESCRIPTION.split("\n").map((line, i, arr) => (
                <React.Fragment key={i}>
                  {i === 2 ? <strong>{line}</strong> : line}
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
          <button type="button" className="tm-btn tm-btn--primary" onClick={onConfirm}>
            {MODAL_MESSAGES.VERIFY.BUTTON}
          </button>
        </div>
      </div>
    </div>
  );
}
