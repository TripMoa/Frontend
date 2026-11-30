import { Camera } from "lucide-react";
import { useState, useRef, useEffect } from 'react';
import FilterSection from '../components/FilterSection';
import StoryCard from '../components/StoryCard';
import WritePage from './WritePage';
import DetailPage from './DetailPage';
import MyStoriesPage from './MyStoriesPage';
import DraftModal from '../components/modals/DraftModal';
import SavedItinerariesModal from '../components/modals/SavedItinerariesModal';
import { useAccessGuard } from "../../../shared/hooks/useAccessGuard";
import { ActionPromptModal } from "../../../shared/components/ActionPromptModal";
import type { Story } from '../../../api/stories.api';
import CustomAlert from '../components/modals/CustomAlert';
import { TripCreateModal } from "../../myTrips/components/TripCreateModal";
import { createTrip } from "../../../api/trip.api";
import { getPlaces, createPlace } from "../../../api/place.api";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import DeleteModal from '../components/modals/DeleteModal';
import { useTravelStory } from '../hooks';
import '../styles/travelStory.css';
import { showAlert } from "../../../shared/dialog/dialog";

const SORT_OPTIONS = ['기본 순서', '예산 높은 순', '예산 낮은 순', '조회수 높은 순', '좋아요 많은 순'];

// 글이 없을 때 안내
function EmptyState({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="tm-empty emptyState" style={{ marginTop: '40px' }}>
      <span className="tm-empty__icon" aria-hidden="true"><Camera size={28} className="tm-ico" /></span>
      <div className="tm-empty__title">{title}</div>
      <div>{desc}</div>
    </div>
  );
}

// 여행 스토리 기능 전체를 관리하는 루트 컴포넌트
function TravelStory() {
  const hook = useTravelStory();

  const { storyId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
  const path = window.location.pathname;
  
  // 마이플랜에서 리뷰 작성으로 온 경우
  if (location.state?.goToWrite) {
    hook.setWriteType(location.state.writeType || "REVIEW");
    hook.setPreviousPage("myPlan");
    if (location.state?.tripData) {
      (window as any).tripDataForReview = location.state.tripData;
    }
    setTimeout(() => {
      hook.setPreviousPage("myPlan");
      hook.navigateToPage("write");
    }, 0);
    return;
  }

  // URL 경로에 따라 페이지 설정
  if (path.includes("/write") && !storyId) {
    hook.navigateToPage("write");
  } else if (path.includes("/edit")) {
    hook.setCurrentPageState("write");
  } else if (path.includes("/mystories")) {
    hook.navigateToPage("myStories");
  } else if (path.includes("/detail")) {
    hook.navigateToPage("detail");
  }
}, []);


  const filteredStories = (hook.stories || []).filter((story) => {
  // 타입 필터
  if (hook.selectedType !== "ALL" && story.type !== hook.selectedType) return false;

  // 여행지 필터
  if (hook.filters.destination) {
    if (!story.destination?.includes(hook.filters.destination)) return false;
  }

  // 기간 필터
  if (hook.filters.duration && hook.filters.duration !== "전체") {
    if (story.duration !== hook.filters.duration) return false;
  }

  // 예산 필터
  if (hook.filters.minBudget && hook.filters.minBudget !== "전체") {
    const total = story.expenses?.total || 0;
    const budgetMap: Record<string, [number, number]> = {
      "10만원 이하":   [0, 100000],
      "10-30만원":     [100000, 300000],
      "30-50만원":     [300000, 500000],
      "50-100만원":    [500000, 1000000],
      "100만원 이상":  [1000000, Infinity],
    };
    const range = budgetMap[hook.filters.minBudget];
    if (range && (total < range[0] || total >= range[1])) return false;
  }

  // 태그 필터
  if (hook.filters.tags.length > 0) {
    const storyTags = typeof story.tags === 'string'
      ? (story.tags as string).split(',').map((t: string) => t.trim())
      : (story.tags || []);
    const selectedTagNames = hook.filters.tags
      .map((id: number) => hook.tags.find((t: any) => t.id === id)?.name)
      .filter(Boolean);
    const hasTag = selectedTagNames.some((name: any) => storyTags.includes(name));
    if (!hasTag) return false;
  }

  return true;
});

  
  const [hoveredDraftId, setHoveredDraftId] = useState<number | null>(null);
  const [deleteHoverId, setDeleteHoverId] = useState<number | null>(null);
  const {
    requireLogin,
    showLoginModal,
    closeLoginModal,
    moveToLogin
  } = useAccessGuard();

  const handleMyStoriesClick = () => {
    if (!requireLogin()) return;
    hook.navigateToPage('myStories');
  };

  const handleWriteClick = () => {
    if (!requireLogin()) return;
    hook.setEditingStory(null);    
    hook.setCurrentDraft(null);    
    hook.setCurrentDraftId(null);
    hook.setWriteType("FREE");
    hook.navigateToPage('write');
  };
  
  const [sortBy, setSortBy] = useState('기본 순서');
  const [sortOpen, setSortOpen] = useState(false);
  const [showTripModal, setShowTripModal] = useState(false);
  const [selectedItineraryStory, setSelectedItineraryStory] = useState<any>(null);
  const [tripFormData, setTripFormData] = useState({

title: "",

tripStartDate: "",

tripEndDate: "",

selectedMembers: [],

});

  const [isSubmittingTrip, setIsSubmittingTrip] = useState(false);
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const ITEMS_PER_PAGE = 6;

  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 정렬 기준, 필터, 글 종류 변경 시 첫 페이지로 초기화
  useEffect(() => {
    setCurrentPageNum(1);
  }, [sortBy, hook.filters, hook.selectedType]);

  // 저장한 일정 모달에 표시할 스토리 목록
  const getLikedStoriesList = () => {
    return hook.allStories.filter(story => hook.followedStories.includes(story.id));
  };

  const handleTripSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  try {
    setIsSubmittingTrip(true);

    const tripRes = await createTrip({
      title: tripFormData.title,
      tripStartDate: tripFormData.tripStartDate,
      tripEndDate: tripFormData.tripEndDate,
      memberUserIds: tripFormData.selectedMembers.map((m: any) => m.userId),
    });

    const newTripId = tripRes.data.tripId;

    if (selectedItineraryStory?.tripId) {
      try {
        const placesRes = await getPlaces(selectedItineraryStory.tripId);

        for (const place of placesRes.data) {
          await createPlace({
            tripId: newTripId,
            name: place.name,
            address: place.address,
            category: place.category,
            lat: place.lat,
            lng: place.lng,
          });
        }
      } catch (placeError) {
        console.error("장소 복사 실패:", placeError);
      }
    }

    navigate(`/workspace/${newTripId}`);
  } catch {
    void showAlert("여행 계획 생성에 실패했습니다.");
  } finally {
    setIsSubmittingTrip(false);
    setShowTripModal(false);
  }
};

  // 필터링된 스토리를 선택한 정렬 기준에 따라 정렬
  const getSortedStories = (data: Story[]) => {
    const filtered = data;
    
    switch (sortBy) {
      case '예산 높은 순':
        return [...filtered].sort((a: any, b: any) => {
          const budgetA = a.expenses?.total || parseInt(a.budget || '0');
          const budgetB = b.expenses?.total || parseInt(b.budget || '0');
          return budgetB - budgetA;
        });
      case '예산 낮은 순':
        return [...filtered].sort((a: any, b: any) => {
          const budgetA = a.expenses?.total || parseInt(a.budget || '0');
          const budgetB = b.expenses?.total || parseInt(b.budget || '0');
          return budgetA - budgetB;
        });
      case '조회수 높은 순':
        return [...filtered].sort((a: any, b: any) => (b.views || 0) - (a.views || 0));
      case '좋아요 많은 순':
        return [...filtered].sort((a: any, b: any) => (b.likes || 0) - (a.likes || 0));
      default:
        return filtered;
    }
  };

  // 초기 데이터 로딩 중 스피너 표시
  if (hook.loading && hook.myStories.length === 0) {
    return (
      <div className="travel-story-app">
        <div className="ts-loading">
          <div className="ts-spinner" />
          <div>불러오는 중...</div>
        </div>
      </div>
    );
  }


  const sortedStories = getSortedStories(filteredStories);
  const totalPages = Math.ceil(sortedStories.length / ITEMS_PER_PAGE);
  const pagedStories = sortedStories.slice(
    (currentPageNum - 1) * ITEMS_PER_PAGE,
    currentPageNum * ITEMS_PER_PAGE
  );

  if (hook.error) {
    return (
      <div className="travel-story-app">
        <div className="ts-error">오류가 발생했어요.</div>
      </div>
    );
  }

 return (
   <> 
    <div className="travel-story-app">
      {/* ================= MAIN PAGE ================= */}
      {hook.currentPage === 'main' && (
        <div className="container">

          {/* 제목줄 */}
          <div className="tm-page-head ts-page-head">
            <div className="tm-page-head__text">
              <h1 className="ts-page-head__title">여행기</h1>
              <p className="tm-page-head__desc">검증된 여행 사진 기록을 확인해 보세요.</p>
            </div>

            <div className="tm-page-head__actions">
              <button className="tm-btn" onClick={handleMyStoriesClick}>
                내 여행기
              </button>
              <button className="tm-btn tm-btn--primary" onClick={handleWriteClick}>
                글쓰기
              </button>
            </div>
          </div>

          {/* 여행지, 기간, 예산, 태그 필터 */}
          <FilterSection
            filters={hook.filters}
            setFilters={hook.setFilters}
            selectedType={hook.selectedType}        
            setSelectedType={hook.setSelectedType}
            tags={hook.tags}
          />

          {/* 글 종류: ALL / FREE / REVIEW */}
           <div className="type-filter">
                <button
                  onClick={() => hook.setSelectedType("ALL")}
                  className={hook.selectedType === "ALL" ? "active" : ""}
                >
                  전체
                </button>

                <button
                  onClick={() => {
                    hook.setSelectedType("FREE");
                  }}
                  className={hook.selectedType === "FREE" ? "active" : ""}
                >
                  자유 여행기
                </button>

                <button
                  onClick={() => hook.setSelectedType("REVIEW")}
                  className={hook.selectedType === "REVIEW" ? "active" : ""}
                >
                  후기
                </button>
              </div>

          {/* 정렬 드롭다운 및 검색 결과 수 표시 */}
          <div className="ts-sort-bar">
            <div className="ts-sort-left" ref={sortRef}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3l0 18M7 3l-3 3M7 3l3 3"/>
                <path d="M17 21l0 -18M17 21l-3 -3M17 21l3 -3"/>
              </svg>

              <span className="ts-sort-label">정렬:</span>

              <div className="ts-sort-wrapper">
                <button
                  className={`ts-sort-trigger ${sortOpen ? 'open' : ''}`}
                  onClick={() => setSortOpen(!sortOpen)}
                >
                  <span>{sortBy}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                    style={{ transform: sortOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                  >
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>

                {sortOpen && (
                  <div className="ts-sort-dropdown">
                    <div className="ts-sort-dropdown-label">정렬 기준</div>
                    {SORT_OPTIONS.map((opt) => (
                      <div
                        key={opt}
                        className={`ts-sort-option ${sortBy === opt ? 'selected' : ''}`}
                        onClick={() => {
                          setSortBy(opt);
                          setSortOpen(false);
                        }}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <span className="ts-post-count">{sortedStories.length}개의 글</span>
          </div>

          {/* 스토리 목록 */}
          {hook.allStories.length === 0 ? (
            <EmptyState title="아직 올라온 여행기가 없어요" desc="첫 여행기를 써 보세요" />
          ) : sortedStories.length === 0 ? (
            <EmptyState title="조건에 맞는 여행기가 없어요" desc="필터를 바꿔 보거나 직접 여행기를 써 보세요" />
          ) : (
            <>
           

              <div className="posts-grid">
                {pagedStories.map((story: Story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    onCardClick={hook.handleStoryClick}
                    likedStories={hook.likedStories}
                    setLikedStories={hook.setLikedStories}
                    followedStories={hook.followedStories}
                    setFollowedStories={hook.setFollowedStories}
                  />
                ))}
              </div>

              {/* 페이지네이션 */}
              {totalPages > 1 && (
                <div className="ts-pagination">
                  <button
                    className="ts-page-btn"
                    onClick={() => setCurrentPageNum(p => Math.max(1, p - 1))}
                    disabled={currentPageNum === 1}
                  >
                    {'<'}
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      className={`ts-page-btn ${currentPageNum === page ? 'active' : ''}`}
                      onClick={() => setCurrentPageNum(page)}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    className="ts-page-btn"
                    onClick={() => setCurrentPageNum(p => Math.min(totalPages, p + 1))}
                    disabled={currentPageNum === totalPages}
                  >
                    {'>'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================= DETAIL ================= */}
      {hook.currentPage === 'detail' && hook.selectedStory && (
        <DetailPage
          story={hook.selectedStory}
          goBack={hook.goBack}
          likedStories={hook.likedStories}
          toggleLike={hook.toggleLike}
          followedStories={hook.followedStories}
          toggleFollow={hook.toggleFollow}
          setFollowedStories={hook.setFollowedStories}
          incrementViews={hook.incrementViews}
          currentUserId={hook.currentUser?.id} 
          onEdit={hook.handleEdit}              
          onDelete={hook.handleDelete}
        />
      )}


      {/* ================= WRITE ================= */}
      {hook.currentPage === 'write' && (
        // key를 editingStory ID로 지정해 수정/신규 전환 시 컴포넌트 완전 초기화
        <WritePage
          key={hook.editingStory?.id || 'new'}
          type={hook.writeType}
          goBack={hook.goBack}
          onPublish={hook.handlePublish}
          onSaveDraft={hook.handleSaveDraft}
          onOpenDraftModal={() => hook.setShowDraftModal(true)}
          editingStory={hook.editingStory}
          currentDraft={hook.currentDraft}
          drafts={hook.drafts}
        />
      )}

      {/* ================= MY STORIES ================= */}
      {hook.currentPage === 'myStories' && (
        <MyStoriesPage
          goBack={hook.goBack}
          navigateToPage={hook.navigateToPage}
          myStories={hook.myStories}
          handleStoryClick={hook.handleStoryClick}
          handleEdit={hook.handleEdit}
          handleDelete={hook.handleDelete}
          likedStories={hook.likedStories}
          setLikedStories={hook.setLikedStories}
          followedStories={hook.followedStories}
          setFollowedStories={hook.setFollowedStories}
          setShowLikesModal={hook.setShowLikesModal}
          setWriteType={hook.setWriteType}
        />
      )}


      {/* 임시저장 목록 모달 */}
      <DraftModal
        show={hook.showDraftModal}
        drafts={hook.drafts}
        onClose={() => hook.setShowDraftModal(false)}
        onSelectDraft={(draft) => {
          // 현재 화면은 유지하고 제목·본문·사진만 불러오기
          hook.setCurrentDraft(draft);
          hook.setCurrentDraftId(draft.id);
          hook.setShowDraftModal(false);
          hook.navigateToPage('write');
        }}
        onDeleteDraft={hook.deleteDraft}
        hoveredDraftId={hoveredDraftId}
        setHoveredDraftId={setHoveredDraftId}
        deleteHoverId={deleteHoverId}
        setDeleteHoverId={setDeleteHoverId}
      />

      {/* 저장한 일정 목록 모달 */}
      <SavedItinerariesModal
        show={hook.showLikesModal}
        onClose={() => hook.setShowLikesModal(false)}
        stories={getLikedStoriesList()}
        onStoryClick={(story) => {
          hook.setShowLikesModal(false);
          hook.handleStoryClick(story);
        }}
        // 저장한 일정으로 새 여행 만들기
        onUseItinerary={(story) => {
          hook.setShowLikesModal(false);
          setSelectedItineraryStory(story);
          setShowTripModal(true);
        }}
      />

      {/* 커스텀 알럿 모달 */}
      <CustomAlert
        show={hook.showAlert}
        message={hook.alertMessage}
        onClose={hook.closeAlert}
      />

      {/* 스토리 삭제 확인 모달 */}
      <DeleteModal             
        show={hook.showDeleteModal}
        onClose={() => hook.setShowDeleteModal(false)}
        onConfirm={hook.confirmDelete}
      />
    </div>

    <TripCreateModal
      isOpen={showTripModal}
      onClose={() => setShowTripModal(false)}
      formData={tripFormData}
      setFormData={setTripFormData as any}
      onSubmit={handleTripSubmit}
      isSubmitting={isSubmittingTrip}
      currentUser={null}
    />

       <ActionPromptModal
      open={showLoginModal}
      title="로그인이 필요합니다"
      headline="로그인 후 이용할 수 있어요"
      description="이 기능은 로그인 후 이용할 수 있습니다"
      cancelText="취소"
      confirmText="로그인"
      onClose={closeLoginModal}
      onConfirm={moveToLogin}
    />
  </>
);
}

export default TravelStory;
