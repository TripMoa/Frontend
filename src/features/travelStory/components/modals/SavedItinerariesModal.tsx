import { formatWon } from "../../../../shared/utils/format";
interface SavedItinerariesModalProps {
  show: boolean;
  onClose: () => void;
  stories: any[];
  onStoryClick: (story: any) => void;
  onUseItinerary?: (story: any) => void;
}

// 저장한 일정 모달
function SavedItinerariesModal({ show, onClose, stories, onStoryClick, onUseItinerary }: SavedItinerariesModalProps) {
  if (!show) return null;

  return (
    <div className="tm-overlay" onClick={onClose}>
      <div
        className="tm-modal tm-modal--wide"
        role="dialog"
        aria-modal="true"
        aria-label="저장한 일정"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">저장한 일정</h3>
          <button type="button" className="tm-btn tm-btn--sm" onClick={onClose}>닫기</button>
        </div>

        <div className="tm-modal__body">
          {stories.length > 0 ? (
            <ul className="tm-list">
              {stories.map((story: any) => (
                <li key={story.id} className="tm-list__item">
                  <img
                    src={story.image || story.imageUrl}
                    alt={story.title}
                    style={{ width: 72, height: 72, flexShrink: 0, objectFit: 'cover', border: 'var(--tm-bd-thin)', background: 'var(--tm-soft)' }}
                  />
                  <div className="tm-list__main">
                    <div className="tm-list__title">{story.title}</div>
                    <div className="tm-list__sub tm-num">
                      {story.destination} · {story.duration} · {formatWon(parseInt(story.budget || '0'))}
                    </div>
                  </div>
                  <div className="tm-col" style={{ gap: 6 }}>
                    <button type="button" className="tm-btn tm-btn--sm" onClick={() => onStoryClick(story)}>
                      여행기 보기
                    </button>
                    <button type="button" className="tm-btn tm-btn--sm tm-btn--primary" onClick={() => onUseItinerary?.(story)}>
                      이 일정 사용하기
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="tm-empty">저장한 일정이 없습니다.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SavedItinerariesModal;
