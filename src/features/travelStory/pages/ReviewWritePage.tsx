import { useState, useEffect, useRef, useCallback } from "react";
import ConfirmModal from "../components/modals/ConfirmModal";
import Editor from "../components/Editor";
import type { EditorHandle } from "../components/Editor";
import { getTravelStyles } from "../../../api/auth.api";
import type { TravelStyleOption } from "../../../types/auth.types";
import "../styles/travelStory.css";
import "../styles/WritePage.css";
import RouteSection from "../components/RouteSection";
import ExpenseSummary from "../components/ExpenseSummary";
import { getRoutePreview, getExpensePreview } from "../../../api/stories.api";
import type { StoryExpenses } from "../../../api/stories.api";
import { showAlert } from "../../../shared/dialog/dialog";
import TmSelect from "../../../shared/components/TmSelect";
import TmDateInput from "../../../shared/components/TmDateInput";

interface WritePageProps {
  goBack: () => void;
  onPublish: () => void;
  onSaveDraft: () => void;
  onOpenDraftModal: () => void;
  editingStory?: any;
  currentDraft?: any;
  drafts: any[];
  type?: "FREE" | "REVIEW";
}

function ReviewWritePage({
  goBack,
  onPublish,
  onSaveDraft,
  onOpenDraftModal,
  editingStory,
  currentDraft,
  drafts,
}: WritePageProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [travelStyles, setTravelStyles] = useState<TravelStyleOption[]>([]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [duration, setDuration] = useState(editingStory?.duration || currentDraft?.duration || (window as any).tripDataForReview?.duration || "선택하세요");
 const [departureDate, setDepartureDate] = useState(() => {
  const val = editingStory?.departureDate || 
    currentDraft?.departureDate || 
    (window as any).tripDataForReview?.departureDate || 
    "";
  return val;
});
  const [isPublic, setIsPublic] = useState(editingStory?.isPublic ?? true);

  // 계획한 동선 미리보기
  const [routePreview, setRoutePreview] = useState<string | null>(editingStory?.route || null);
  const reviewTripId = editingStory?.tripId || (window as any).tripDataForReview?.tripId;
 
  useEffect(() => {
    if (editingStory?.route || !reviewTripId) return;
    getRoutePreview(reviewTripId)
      .then((res) => setRoutePreview(res.data?.route || null))
      .catch(() => setRoutePreview(null));
  }, [reviewTripId, editingStory?.route]);

  // TRAVEL LOG 경비 미리보기
  const [expensePreview, setExpensePreview] = useState<StoryExpenses | null>(null);
  const [expenseLoadFailed, setExpenseLoadFailed] = useState(false);
  const [showExpense, setShowExpense] = useState<boolean>(editingStory?.showExpense ?? true);

  useEffect(() => {
    if (!reviewTripId) return;
    getExpensePreview(reviewTripId)
      .then((res) => { setExpensePreview(res.data); setExpenseLoadFailed(false); })
      .catch(() => { setExpensePreview(null); setExpenseLoadFailed(true); });
  }, [reviewTripId]);

  const isLegacyExpense = !!editingStory?.expenses && editingStory.expenses.memberCount == null;
  const expensesToShow: StoryExpenses | null =
    isLegacyExpense && (!expensePreview || expensePreview.total === 0)
      ? editingStory.expenses
      : expensePreview;

  const editorRef = useRef<EditorHandle>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  const hasContent = useCallback(() => {
    if (editingStory || currentDraft) return true;
    const titleInput = document.querySelector(".title-input") as HTMLInputElement;
    const destinationInput = document.querySelector(".form-input") as HTMLInputElement;
    const title = titleInput?.value.trim();
    const destination = destinationInput?.value.trim();
    const content = editorRef.current?.getContent()?.trim();
    return !!(title || destination || (content && content !== ""));
  }, [editingStory, currentDraft]);

  // 태그 목록 로드
  useEffect(() => {
    const fetchTags = async () => {
      try {
        const response = await getTravelStyles();
        setTravelStyles(response.data);
      } catch {
        setTravelStyles([
          { id: 1, name: "힐링여행" }, { id: 2, name: "액티비티" },
          { id: 3, name: "맛집탐방" }, { id: 4, name: "문화탐방" },
          { id: 5, name: "쇼핑" }, { id: 6, name: "자연" },
          { id: 7, name: "사진" }, { id: 8, name: "야경" },
          { id: 9, name: "로컬체험" }, { id: 10, name: "카페투어" },
          { id: 11, name: "축제" }, { id: 12, name: "역사탐방" },
          { id: 13, name: "야외활동" }, { id: 14, name: "미식투어" },
          { id: 15, name: "럭셔리" }, { id: 16, name: "배낭여행" },
        ]);
      }
    };
    fetchTags();
  }, []);

  useEffect(() => {
    window.history.pushState({ page: "write" }, "", window.location.href);
    const handlePopState = () => {
      if (hasContent()) {
        window.history.pushState({ page: "write" }, "", window.location.href);
        setShowConfirmModal(true);
      } else {
        goBack();
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [hasContent, goBack]);

  useEffect(() => {
    if (editingStory?.tags && travelStyles.length > 0) {
      const tagNames = editingStory.tags.split(",").map((t: string) => t.trim());
      const tagIds = travelStyles.filter((t) => tagNames.includes(t.name)).map((t) => t.id);
      setSelectedTags(tagIds);
    }
  }, [travelStyles, editingStory]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasContent()) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasContent]);

  // 발행 버튼 클릭 
  const handlePublishClick = () => {
    const titleInput = document.querySelector(".title-input") as HTMLInputElement;
    const destinationInput = document.querySelector(".form-input") as HTMLInputElement;
    const title = titleInput?.value.trim();
    const destination = destinationInput?.value.trim();
    const content = editorRef.current?.getContent()?.trim();
    const coverImage = editorRef.current?.getCoverImage();

    if (!title) { void showAlert("제목을 입력해주세요.").then(() => titleInput?.focus()); return; }
    if (!destination) { void showAlert("목적지를 입력해주세요.").then(() => destinationInput?.focus()); return; }
    if (!content || content === "<br>") { void showAlert("여행 내용을 작성해주세요."); return; }
    if (!coverImage && !editingStory) { void showAlert("사진을 최소 1장 이상 삽입해주세요."); return; }

    const tagNames = selectedTags
      .map((id) => travelStyles.find((t) => t.id === id)?.name)
      .filter((name) => name)
      .join(",");

    (window as any).selectedCoverImageForPublish = coverImage;
    (window as any).publishData = {
      type: "REVIEW",
      title,
      content,
      destination,
      duration,
      budget: String(expensesToShow?.total ?? 0),
      departureDate,
      tags: tagNames,
      isPublic,
      showExpense,
      tripId: (window as any).tripDataForReview?.tripId,
    };

    if (typeof onPublish === "function") {
      onPublish();
    } else {
      void showAlert("발행 기능에 문제가 발생했습니다. 페이지를 새로고침 해주세요.");
    }
  };

  return (
    <div className="detail-page-container">
      <div className="write-page-content">
        <button
          type="button"
          className="tm-btn tm-btn--ghost tm-btn--sm tm-page-head__back"
          onClick={() => {
            if (hasContent()) { setShowConfirmModal(true); } else { goBack(); }
          }}
        >
          ‹ 여행기
        </button>
        <div className="write-header">

          <h1 className="write-header-title">
            {editingStory ? "여행기 수정" : "후기 쓰기"}
          </h1>

          <div className="write-header-actions">
            <div className="write-draft-btn-wrapper">
              <button onClick={onSaveDraft} className="write-draft-btn">임시저장</button>
              <div onClick={onOpenDraftModal} className="write-draft-badge">{drafts.length}</div>
            </div>
            <button onClick={handlePublishClick} className="write-publish-btn">등록</button>
          </div>
        </div>

        <div className="write-form-container">
          {/* 제목 입력 */}
          <div className="write-title-section">
            <label className="write-label">제목 *</label>
            <input
              key={`title-${currentDraft?.id || editingStory?.id || "new"}`}
              type="text"
              className="title-input"
              placeholder="여행 제목을 입력하세요."
              defaultValue={currentDraft?.title || editingStory?.title || ""}
              maxLength={30}
            />
          </div>

          {/* 목적지 / 기간 / 출발일 */}
          <div className="write-form-grid">
            <div>
              <label className="write-label">여행지 *</label>
              <input
                key={`dest-${currentDraft?.id || editingStory?.id || "new"}`}
                type="text"
                className="form-input"
                placeholder="예: 경주"
                defaultValue={currentDraft?.destination || editingStory?.destination || ""}
              />
            </div>
            <div>
              <label className="write-label">여행 기간</label>
              <TmSelect
                value={duration}
                options={["선택하세요","당일치기","1박 2일","2박 3일","3박 4일","4박 5일","5박 6일","1주일 이상"].map((o) => ({ value: o, label: o }))}
                onChange={(val) => setDuration(val)}
                locked
                onLockedClick={() => { void showAlert("여행 기간은 여행 일정에서 수정할 수 있습니다."); }}
              />
            </div>
            <div>
              <label className="write-label">출발일</label>
              <TmDateInput
                value={departureDate}
                onChange={(val) => setDepartureDate(val)}
                locked
                onLockedClick={() => { void showAlert("출발일은 여행 일정에서 수정할 수 있습니다."); }}
              />
            </div>
          </div>

          {/* 계획한 동선 미리보기 */}
          {routePreview && (
            <div className="write-expenses-section">
              <label className="write-label">경로 · 여행 일정 연동</label>
              <RouteSection route={routePreview} />
            </div>
          )}

          {/* 여행 경비 - TRAVEL LOG 카테고리별 합계 */}
          {reviewTripId && (
            <div className="write-expenses-section">
              <label className="write-label">경비 · 여행 기록 연동</label>
              <div style={{ display: "flex", gap: "10px", marginBottom: "12px" }}>
                <button
                  type="button"
                  className={`style-tag ${showExpense ? "selected" : ""}`}
                  onClick={() => setShowExpense(true)}
                >
                  경비 공개
                </button>
                <button
                  type="button"
                  className={`style-tag ${!showExpense ? "selected" : ""}`}
                  onClick={() => setShowExpense(false)}
                >
                  경비 숨김
                </button>
              </div>
              {showExpense ? (
                <div className="detail-expenses" style={{ boxSizing: "border-box", marginBottom: "24px" }}>
                  <h2 className="detail-expenses-title">여행 경비 총정리</h2>
                  {expensesToShow ? (
                    <ExpenseSummary expenses={expensesToShow} />
                  ) : (
                    <p style={{ margin: 0, fontSize: "13px", fontWeight: 700 }}>
                      {expenseLoadFailed ? "여행 기록 경비를 불러오지 못했어요." : "경비를 불러오는 중..."}
                    </p>
                  )}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "rgba(0,0,0,0.6)" }}>
                  상세 페이지에 경비가 표시되지 않아요.
                </p>
              )}
            </div>
          )}

          {/* 공개 설정 */}
          <div className="write-tags-section">
            <label className="write-label">공개 설정</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className={`style-tag ${isPublic ? "selected" : ""}`}
                onClick={() => setIsPublic(true)}
              >
                공개
              </button>
              <button
                type="button"
                className={`style-tag ${!isPublic ? "selected" : ""}`}
                onClick={() => setIsPublic(false)}
              >
                비공개
              </button>
            </div>
          </div>

          {/* 여행 스타일 태그 선택 */}
          <div className="write-tags-section">
            <label className="write-label">여행 스타일</label>
            <div className="write-tags-container">
              {travelStyles.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  className={`style-tag ${selectedTags.includes(tag.id) ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedTags((prev) =>
                      prev.includes(tag.id) ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]
                    );
                  }}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          {/* 에디터 */}
          <Editor
            ref={editorRef}
            editingStory={editingStory}
            currentDraft={currentDraft}
          />
        </div>

        <ConfirmModal
          show={showConfirmModal}
          title="페이지 나가기"
          message={`지금 나가시겠습니까?\n변경사항이 저장되지 않을 수 있습니다.`}
          confirmText="나가기"
          cancelText="취소"
          onConfirm={() => { setShowConfirmModal(false); goBack(); }}
          onCancel={() => setShowConfirmModal(false)}
        />
      </div>
    </div>
  );
}

export default ReviewWritePage;
