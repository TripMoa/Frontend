interface DeleteModalProps {
  show: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
}

// 삭제 확인 모달
function DeleteModal({
  show,
  onClose,
  onConfirm,
  title = '댓글 삭제',
  message = '댓글을 삭제하시겠습니까?\n삭제된 댓글은 복구할 수 없습니다.'
}: DeleteModalProps) {
  if (!show) return null;

  return (
    <div className="tm-overlay" onClick={onClose}>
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
          <button type="button" className="tm-btn" onClick={onClose}>취소</button>
          <button type="button" className="tm-btn tm-btn--danger" onClick={onConfirm}>삭제</button>
        </div>
      </div>
    </div>
  );
}

export default DeleteModal;
