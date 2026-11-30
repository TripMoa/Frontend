// src/features/report/components/ReportModal.tsx
//
// 신고 창 (여행기 댓글·게시글, 메이트, 채팅 공용). 디자인 기준의 모달(tm-overlay > tm-modal)을 쓴다.

import { useState } from "react";

interface ReportModalProps {
  show: boolean;
  onClose: () => void;
  onSubmit?: (reason: string, detail: string) => Promise<void> | void;
  targetType?: "게시글" | "댓글" | "메이트" | "채팅";
  targetAuthor?: string;
  targetContent?: string;
  /** 추가 설명 글자 수 제한 */
  detailMaxLength?: number;
}

const REPORT_REASONS = [
  "상업적/홍보성",
  "음란/선정성",
  "불법정보",
  "욕설/인신공격",
  "개인정보노출",
];

function ReportModal({
  show,
  onClose,
  onSubmit,
  targetType = "게시글",
  targetAuthor,
  targetContent,
  detailMaxLength = 200,
}: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [detail, setDetail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!show) return null;

  const handleClose = () => {
    setSelectedReason(null);
    setDetail("");
    setSubmitted(false);
    setError(null);
    setLoading(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (!selectedReason || loading) return;

    setLoading(true);
    setError(null);

    try {
      await onSubmit?.(selectedReason, detail.trim());
      setSubmitted(true);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || "신고 처리 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tm-overlay" onClick={handleClose}>
      <div
        className="tm-modal"
        role="dialog"
        aria-modal="true"
        aria-label="신고하기"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">신고하기</h3>
          <button type="button" className="tm-btn tm-btn--sm" onClick={handleClose}>
            닫기
          </button>
        </div>

        {submitted ? (
          <>
            <div className="tm-modal__body">
              <div className="tm-confirm">
                <p className="tm-confirm__headline">신고가 접수되었습니다.</p>
              </div>
            </div>
            <div className="tm-modal__foot">
              <button type="button" className="tm-btn tm-btn--primary" onClick={handleClose}>
                확인
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="tm-modal__body">
              <p className="tm-hint">{targetType} 신고 사유를 선택해주세요</p>

              {(targetAuthor || targetContent) && (
                <div className="tm-mt-2">
                  {targetAuthor && (
                    <div className="tm-kv">
                      <span className="tm-kv__k">작성자</span>
                      <span className="tm-kv__v">{targetAuthor}</span>
                    </div>
                  )}
                  {targetContent && (
                    <div className="tm-kv">
                      <span className="tm-kv__k">내용</span>
                      <span className="tm-kv__v">{targetContent}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="tm-choice-list tm-mt-2">
                {REPORT_REASONS.map((reason) => (
                  <label key={reason} className="tm-choice">
                    <input
                      type="radio"
                      name="report-reason"
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                    />
                    {reason}
                  </label>
                ))}
              </div>

              <div className="tm-field">
                <label className="tm-label" htmlFor="report-detail">추가 설명 (선택)</label>
                <textarea
                  id="report-detail"
                  className="tm-textarea"
                  placeholder="신고 내용을 자세히 적어주세요..."
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  maxLength={detailMaxLength}
                />
              </div>

              {error && <p className="tm-field__error">{error}</p>}
            </div>

            <div className="tm-modal__foot">
              <button type="button" className="tm-btn" onClick={handleClose} disabled={loading}>
                취소
              </button>
              <button
                type="button"
                className="tm-btn tm-btn--primary"
                onClick={handleSubmit}
                disabled={!selectedReason || loading}
              >
                {loading ? "처리 중..." : "신고하기"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ReportModal;
