// src/shared/components/ActionPromptModal.tsx
//
// 확인·안내 창. 디자인 기준의 좁은 모달(tm-overlay > tm-modal--narrow)을 그대로 쓴다.

import type { ReactNode } from "react";

interface ActionPromptModalProps {
  open: boolean;
  title: string;
  headline: string;
  description: string;
  cancelText?: string;
  confirmText?: string;
  hideCancel?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  children?: ReactNode;
}

export function ActionPromptModal({
  open,
  title,
  headline,
  description,
  cancelText = "닫기",
  confirmText = "확인",
  hideCancel = false,
  onClose,
  onConfirm,
  children,
}: ActionPromptModalProps) {
  if (!open) return null;

  return (
    <div
      className="tm-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">{title}</h3>
        </div>

        <div className="tm-modal__body">
          <div className="tm-confirm">
            <p className="tm-confirm__headline">{headline}</p>
            <p className="tm-confirm__desc">{description}</p>
          </div>
          {children}
        </div>

        <div className="tm-modal__foot">
          {!hideCancel && (
            <button type="button" className="tm-btn" onClick={onClose}>
              {cancelText}
            </button>
          )}
          <button type="button" className="tm-btn tm-btn--primary" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
