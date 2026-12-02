import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

interface DraftModalProps {
  show: boolean;
  drafts: any[];
  onClose: () => void;
  onSelectDraft: (draft: any) => void;
  onDeleteDraft: (id: number) => void;
  hoveredDraftId: number | null;
  setHoveredDraftId: (id: number | null) => void;
  deleteHoverId: number | null;
  setDeleteHoverId: (id: number | null) => void;
}

// 임시저장 목록 모달
function DraftModal({ show, drafts, onClose, onSelectDraft, onDeleteDraft }: DraftModalProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [targetDraftId, setTargetDraftId] = useState<number | null>(null);

  if (!show) return null;

  return (
    <>
      <div className="tm-overlay" onClick={onClose}>
        <div
          className="tm-modal"
          role="dialog"
          aria-modal="true"
          aria-label="임시저장 목록"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tm-modal__head">
            <h3 className="tm-modal__title">임시저장 목록</h3>
            <button type="button" className="tm-btn tm-btn--sm" onClick={onClose}>닫기</button>
          </div>

          <div className="tm-modal__body">
            {drafts.length > 0 ? (
              <ul className="tm-list">
                {drafts.map((draft: any) => (
                  <li key={draft.id} className="tm-list__item" style={{ cursor: 'pointer' }}>
                    <div className="tm-list__main" onClick={() => onSelectDraft(draft)}>
                      <div className="tm-list__title">{draft.title}</div>
                      <div className="tm-list__sub">{draft.date}</div>
                    </div>
                    <button
                      type="button"
                      className="tm-btn tm-btn--sm tm-btn--icon tm-btn--danger"
                      aria-label="임시저장 삭제"
                      onClick={() => {
                        setTargetDraftId(draft.id);
                        setShowDeleteModal(true);
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="tm-empty">임시저장된 글이 없습니다.</div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        show={showDeleteModal}
        title="임시저장 삭제"
        message={`임시저장 글을 삭제하시겠습니까?\n삭제된 글은 복구되지 못합니다.`}
        confirmText="삭제"
        cancelText="취소"
        onConfirm={() => {
          if (targetDraftId !== null) {
            onDeleteDraft(targetDraftId);
          }
          setShowDeleteModal(false);
          setTargetDraftId(null);
        }}
        onCancel={() => {
          setShowDeleteModal(false);
          setTargetDraftId(null);
        }}
      />
    </>
  );
}

export default DraftModal;
