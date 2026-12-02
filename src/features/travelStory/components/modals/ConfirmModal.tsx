interface ConfirmModalProps {
  show: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
}

// 확인 모달 (삭제·나가기처럼 되돌리기 어려운 동작)
function ConfirmModal({
  show,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '확인',
  cancelText = '취소'
}: ConfirmModalProps) {
  if (!show) return null;

  return (
    <div className="tm-overlay" onClick={onCancel}>
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">{title}</h3>
        </div>

        <div className="tm-modal__body">
          <p className="tm-confirm__desc" style={{ whiteSpace: 'pre-line' }}>{message}</p>
        </div>

        <div className="tm-modal__foot">
          <button type="button" className="tm-btn" onClick={onCancel}>{cancelText}</button>
          <button type="button" className="tm-btn tm-btn--danger" onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
