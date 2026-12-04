// src/features/workspace/components/layout/WorkspaceCenter.tsx

import { Sparkles } from "lucide-react";
import React, { useState, useMemo, useEffect } from "react";

import { useNavigate, useParams } from "react-router-dom";
import { leaveTrip } from "../../../../api/trip.api";

import "../../styles/center.css";
import "../../styles/layout.css";
import "../../styles/shell.css";

import { useWorkspaceCore } from "../../hooks/useWorkspaceCore";
import { useTimeline } from "../../hooks/useTimeline";
import { computeDayTabs, countTripDays, dayKeysWithItems } from "../../hooks/dayTabs";
import { usePlaces } from "../../hooks/usePlaces";
import { useWorkspaceRealtime } from "../../hooks/useWorkspaceRealtime";
import { useTopOption } from "../../hooks/useTopOption";
import { useExpenses } from "../../hooks/useExpenses";
import type { ExpenseMember } from "../../hooks/expense.ui.types";

import { ExpenseView } from "../expense";
import { VoucherView } from "../voucher";
import { NoticeView } from "../notice";
import { DayAllView, DayDetailView } from "../schedule";
import { OPEN_TOUR_EVENT } from "./WorkspaceTour";
import WorkspaceTripModal from "./WorkspaceTripModal";
import WorkspaceMemberModal from "./WorkspaceMemberModal";
import NoticeModal from "../notice/NoticeItemModal";
import NoticeGroupModal from "../notice/NoticeGroupModal";
import ExpenseModal from "../expense/modal/ExpenseModal";
import SettleDetailModal from "../../components/expense/modal/SettleDetailModal";
import VoucherModal from "../voucher/VoucherModal";

import { useVouchers } from "../../hooks/useVouchers";
import type { UseNoticesStore } from "../../hooks/useNotices";
import { useTripContext } from "../../hooks/useTripContext";

import WsConfirm from "./WsConfirm";

interface Props {
  noticeStore: UseNoticesStore;
}

// "DAY 3" → 여행 시작일 + 2일 (YYYY-MM-DD). 계산할 수 없으면 undefined
function dayToDate(startDate: string | undefined, day: string): string | undefined {
  const m = /^DAY\s*(\d+)$/i.exec(day.trim());
  const s = /^(\d{4})-(\d{2})-(\d{2})/.exec(startDate ?? "");
  if (!m || !s) return undefined;
  const d = new Date(Number(s[1]), Number(s[2]) - 1, Number(s[3]) + Number(m[1]) - 1);
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

const WorkspaceCenter: React.FC<Props> = ({ noticeStore }) => {
  const navigate = useNavigate();

  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isNoticeGroupModalOpen, setIsNoticeGroupModalOpen] = useState(false);

  const {
    activeView,
    currentDay,
    trip,
    updateTripData,
    syncDateLogs,
    selectTab,
    noticeGroups,
    currentNoticeGroupId,
    selectNoticeGroup,
    isNoticeGroupsLoading,
    tripMembers,
  } = useWorkspaceCore();

  const params = useParams<{ tripId: string }>();
  const tripId = Number(params.tripId) || null;

  const { ownerUserId, currentUserId, tripDetail } = useTripContext();

  // 제목 옆 아이콘: 함께하는 멤버가 있는 여행인지 (서버의 visibility 는 공개 여부가 아니라 이 뜻이다).
  // 예전에는 항상 자물쇠가 떠서 멤버가 여럿이어도 "비공개"처럼 보였다.
  const isSharedTrip = tripDetail?.visibility === "PUBLIC";

  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  // 일정(전체) 화면의 [장소 추가 · AI 일정 생성] 버튼이 DAY 탭 줄 오른쪽 끝에 들어갈 자리
  const [tabActionsEl, setTabActionsEl] = useState<HTMLDivElement | null>(null);
  const [noticeModal, setNoticeModal] = useState({
    open: false,
    title: "",
    headline: "",
    description: "",
  });

  const showNotice = (title: string, headline: string, description: string) => {
    setNoticeModal({ open: true, title, headline, description });
  };

  const closeNotice = () => {
    setNoticeModal((prev) => ({ ...prev, open: false }));
  };

  const isOwner = ownerUserId === currentUserId;

  // usePlaces: 장소 목록 (localStorage 대체)
  // DayAllView/DayDetailView가 동일한 인스턴스를 공유해야 탭 전환 시에도 최신 상태가 유지됨
  const { places: savedPlaces, addPlace, updatePlace, deletePlace, refetch: refetchPlaces } = usePlaces(tripId);

  // useTimeline: tripId 전달
  const {
    nodes,
    allDays,
    dayInfo,
    setNodeStay,
    setNodePin,
    setDayAutoCompute,
    updateDaySettings,
    replaceNodePlace,
    setNodeMemo,
    addNode,
    addNodeFromPlace,
    updateNode,
    deleteNode,
    reorderNodes,
    moveNodeToDay,
    loadFromExternal,
    refetch,
    syncFromServer,
    dayKeyOfSchedule,
    error: timelineLoadError,
    actionError: timelineActionError,
  } = useTimeline(currentDay, tripId);

  // 같은 여행의 다른 멤버가 일정·장소를 바꾸면 서버 알림을 받아 이 화면을 서버 기준으로 맞춘다 (+ 무엇이 바뀌었는지 토스트)
  // generation: 다른 멤버가 AI 일정을 만드는 중이면 그 정보 — 배너를 띄우고 AI 생성·일정 수정을 막는다
  const { notice: realtimeNotice, generation, scheduleRevision } = useWorkspaceRealtime({
    tripId,
    syncSchedules: syncFromServer,
    syncPlaces: () => refetchPlaces({ silent: true }),
    dayKeyOfSchedule,
  });

  // 타임라인 조작(추가·수정·삭제·이동) 실패 안내 — 서버 기준으로 되돌린 뒤에도 사용자가 이유를 알 수 있게 토스트로 보여준다
  const [timelineToast, setTimelineToast] = useState<string | null>(null);
  useEffect(() => {
    if (!timelineActionError) return;
    setTimelineToast(timelineActionError.message);
    const timer = setTimeout(() => setTimelineToast(null), 3500);
    return () => clearTimeout(timer);
  }, [timelineActionError]);
  useEffect(() => {
    if (!timelineLoadError) return;
    setTimelineToast(timelineLoadError);
    const timer = setTimeout(() => setTimelineToast(null), 3500);
    return () => clearTimeout(timer);
  }, [timelineLoadError]);

  // AI 일정 생성 직후 처리
  // 1) 응답으로 바로 화면을 채우고(체감 속도), 2) 사이드바 일차 탭을 새 구성으로 교체(줄어든 일차 탭 제거),
  // 3) 서버 기준으로 다시 불러와 카테고리/좌표/요금·환승 정보 등 응답 매칭이 놓친 값과 빈 날의 scheduleId를 보정한다.
  const handleScheduleGenerated = (
    generated: Parameters<typeof loadFromExternal>[0],
  ) => {
    loadFromExternal(generated);
    syncDateLogs(Object.keys(generated), true);
    void refetch();
  };

  // 여행 기간을 바꿨을 때 일정에 있는 일수와 어긋나면 안내 — 일정은 자동으로 지우지 않고 사용자가 고르게 함
  const [dateChangePrompt, setDateChangePrompt] = useState({
    open: false,
    headline: "",
    description: "",
  });
  const [autoOpenAiModal, setAutoOpenAiModal] = useState(false);

  const checkScheduleAfterDateChange = (next: typeof trip) => {
    if (next.startDate === trip.startDate && next.endDate === trip.endDate) return;

    const scheduledDays = Math.max(
      0,
      ...Object.keys(allDays).map((key) => Number(/\d+/.exec(key)?.[0] ?? 0)),
    );
    if (scheduledDays === 0) return; // 생성된 일정이 아직 없음

    const newDays = countTripDays(next.startDate, next.endDate);
    if (newDays == null || newDays === scheduledDays) return;

    setDateChangePrompt({
      open: true,
      headline:
        newDays < scheduledDays
          ? `여행 기간이 ${newDays}일로 줄었는데, 일정에는 ${scheduledDays}일치가 있어요`
          : `여행 기간이 ${newDays}일로 늘었는데, 일정은 ${scheduledDays}일치만 있어요`,
      description:
        "AI 일정을 지금 다시 생성할 수 있어요. 다시 생성하면 기존 일정이 새로 만들어지고, 일정에 연결해둔 바우처·지출의 연결은 풀려요. 직접 정리하려면 '직접 정리할게요'를 눌러주세요.",
    });
  };

  const closeDateChangePrompt = () =>
    setDateChangePrompt((prev) => ({ ...prev, open: false }));

  const regenerateNow = () => {
    closeDateChangePrompt();
    selectTab("DAY ALL", "timeline");
    setAutoOpenAiModal(true);
  };

  // 일차 목록 = 여행 기간의 DAY 1..N + 노드가 있는 일차. 사이드바 탭과 "다른 날로 이동" 목록이 같은 목록을 쓴다.
  // 기간 밖 일차는 노드가 남아 있을 때만 보이고(정리를 끝내면 사라짐), 기간 안의 빈 일차는 옮겨 오거나 직접 채울 수 있게 보인다.
  const dayKeys: string[] = useMemo(
    () => computeDayTabs(trip.startDate, trip.endDate, dayKeysWithItems(allDays)),
    [allDays, trip.startDate, trip.endDate],
  );

  useEffect(() => {
    syncDateLogs(dayKeys, true);
    // 보고 있던 일차 탭이 사라졌으면(기간을 줄이고 비운 일차) DAY ALL로 돌아간다
    if (dayKeys.length > 0 && activeView === "timeline" && currentDay !== "DAY ALL" && !dayKeys.includes(currentDay)) {
      selectTab("DAY ALL", "timeline");
    }
  }, [dayKeys]);


  // 현재 일정에 들어 있는 항목(제목·좌표) — DAY ALL의 "일정 미포함" 표시용
  const scheduledItems = useMemo(
    () =>
      Object.values(allDays)
        .flat()
        .map((n) => ({ title: n.title, lat: n.placeInfo?.lat, lng: n.placeInfo?.lng })),
    [allDays],
  );

  // 일차별로 일정에 들어 있는 노드(제목·좌표) — 일차 화면의 "저장한 장소에서 고르기"가 어느 날에 있는지 표시하는 데 쓴다
  const scheduledByDay = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(allDays).map(([day, dayNodes]) => [
          day,
          dayNodes.map((n) => ({ title: n.title, lat: n.placeInfo?.lat, lng: n.placeInfo?.lng })),
        ]),
      ),
    [allDays],
  );

  const {
    notices,
    openAdd,
    openEdit: openNoticeEdit,
    isLoading: isNoticeLoading,
  } = noticeStore;

  const {
    open,
    isEditOpen,
    toggle,
    openEdit: openTripEdit,
    closeEdit,
    dropdownRef,
  } = useTopOption();

  const expenseStore = useExpenses();
  const [settleTarget, setSettleTarget] = useState<ExpenseMember | null>(null);
  const [prefillExpenseScheduleItemId, setPrefillExpenseScheduleItemId] =
    useState<number | null>(null);

  // 지출 모달이 닫히면(저장/취소 무관) 프리필 값을 비워서, 다음에 일반 "+ ADD" 버튼으로
  // 열었을 때 이전 일정 연결 값이 새어 들어가지 않게 함
  useEffect(() => {
    if (!expenseStore.isExpenseModalOpen) {
      setPrefillExpenseScheduleItemId(null);
    }
  }, [expenseStore.isExpenseModalOpen]);

  const voucherStore = useVouchers();
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [prefillScheduleItemId, setPrefillScheduleItemId] = useState<number | null>(null);

  // 바우처/지출 연결 드롭다운·배지에 공통으로 쓸 "일정 항목 목록" (day별로 묶어서 보여주기 위함)
  const scheduleItemOptions = useMemo(
    () =>
      Object.entries(allDays).flatMap(([day, dayNodes]) =>
        dayNodes
          .filter((n) => n.id != null)
          .map((n) => ({ id: n.id as number, day, time: n.time, title: n.title, date: dayToDate(trip.startDate, day), category: n.placeInfo?.category })),
      ),
    [allDays, trip.startDate],
  );

  const handleLeaveTrip = async () => {
    if (!tripId) return;

    try {
      await leaveTrip(tripId);
      navigate("/mytrip");
    } catch (error: any) {
      console.error("여행 나가기 실패:", error);

      const message =
        error?.response?.data?.message ||
        "지출 또는 입금 내역이 있어 여행에서 나갈 수 없습니다.";

      showNotice("나가기 불가", "여행에서 나갈 수 없습니다", message);
    }
  };


  const tripPeriodText = (() => {
    if (!trip.startDate || !trip.endDate) return "-";
    const fmt = (d: string) => d.slice(5).replace("-", ".");
    const diff = Math.round(
      (new Date(trip.endDate).getTime() - new Date(trip.startDate).getTime()) / 86400000,
    );
    const nights = diff <= 0 ? "당일치기" : `${diff}박 ${diff + 1}일`;
    return `${trip.startDate.slice(0, 4)}.${fmt(trip.startDate)} – ${fmt(trip.endDate)} · ${nights}`;
  })();

  return (
    <div className="ws-main">
      <div className="ws-shell-head">
        <div className="tm-page-head">
          <div className="tm-page-head__text">
            <button
              type="button"
              className="tm-btn tm-btn--ghost tm-btn--sm tm-page-head__back"
              onClick={() => navigate("/mytrips")}
            >
              ‹ 내 여행
            </button>
            <div style={{ marginBottom: 10 }}>
              <span className="tm-tag tm-tag--dark">
                {isSharedTrip ? "함께하는 여행" : "나만의 여행"}
              </span>
            </div>
            <h1 className="tm-page-head__title">{trip.title}</h1>
            <p className="tm-page-head__desc">{tripPeriodText}</p>
          </div>

          <div className="tm-page-head__actions">
            <button
              type="button"
              className="tm-btn tm-btn--sm ws-members-btn"
              onClick={() => setIsMemberModalOpen(true)}
              title="멤버 관리"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="9" cy="8" r="3" />
                <path d="M3 20v-1a6 6 0 0 1 12 0v1" />
                <circle cx="17" cy="9" r="2.4" />
                <path d="M17 14a5 5 0 0 1 4 5v1" />
              </svg>
              멤버 {tripMembers.length}
            </button>

            <div className="tm-topbar__menu" ref={dropdownRef}>
              <button
                type="button"
                className="tm-btn tm-btn--sm tm-btn--icon"
                aria-label="더 보기"
                aria-expanded={open}
                onClick={toggle}
              >
                ⋯
              </button>
              {open && (
                <div className="tm-dropdown__menu">
                  {isOwner && (
                    <button
                      type="button"
                      className="tm-dropdown__item"
                      onClick={() => {
                        openTripEdit();
                        toggle();
                      }}
                    >
                      여행 수정
                    </button>
                  )}
                  <button
                    type="button"
                    className="tm-dropdown__item"
                    onClick={() => {
                      window.dispatchEvent(new Event(OPEN_TOUR_EVENT));
                      toggle();
                    }}
                  >
                    사용법 보기
                  </button>
                  <button
                    type="button"
                    className="tm-dropdown__item tm-dropdown__item--danger"
                    onClick={() => {
                      setIsLeaveModalOpen(true);
                      toggle();
                    }}
                  >
                    여행 나가기
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="ws-body">
        {activeView === "timeline" && (
          <div className="ws-subnav">
            <div className="tm-tabs" role="tablist" aria-label="일차">
              {["DAY ALL", ...dayKeys].map((d) => (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={currentDay === d}
                  className={`tm-tabs__item ${currentDay === d ? "is-on" : ""}`}
                  onClick={() => selectTab(d, "timeline")}
                >
                  {d === "DAY ALL" ? "전체" : d}
                </button>
              ))}
              <span className="tm-grow" />
              <div className="ws-tab-actions" ref={setTabActionsEl} />
            </div>
          </div>
        )}

        {activeView === "notice" && (
          <div className="ws-extop ws-ntop">
            <div className="tm-row tm-row--wrap tm-gap-2">
              {isNoticeGroupsLoading ? (
                <span className="tm-hint">불러오는 중...</span>
              ) : noticeGroups.length === 0 ? (
                <span className="tm-hint">공지 그룹이 없어요</span>
              ) : (
                noticeGroups.map((g) => (
                  <button
                    key={g.groupId}
                    type="button"
                    className={`tm-pill ${currentNoticeGroupId === g.groupId ? "is-on" : ""}`}
                    aria-pressed={currentNoticeGroupId === g.groupId}
                    onClick={() => selectNoticeGroup(g.groupId)}
                  >
                    {g.name}
                  </button>
                ))
              )}
              {isOwner && (
                <button type="button" className="tm-btn tm-btn--sm" onClick={() => setIsNoticeGroupModalOpen(true)}>
                  그룹 관리
                </button>
              )}
            </div>
            <div className="ws-exacts">
              <button type="button" className="tm-btn tm-btn--sm tm-btn--primary" onClick={openAdd}>
                + 공지 추가
              </button>
            </div>
          </div>
        )}

        <div
          id="view-timeline"
          className={`content-view ${activeView === "timeline" ? "active" : ""}`}
        >
          <div className="ws-inner">
            {currentDay === "DAY ALL" ? (
              <DayAllView
                tripId={tripId ?? 0}
                tripTitle={trip.title}
                startDate={trip.startDate}
                endDate={trip.endDate}
                onScheduleGenerated={handleScheduleGenerated}
                savedPlaces={savedPlaces}
                addPlace={addPlace}
                updatePlace={updatePlace}
                deletePlace={deletePlace}
                autoOpenAiModal={autoOpenAiModal}
                onAutoOpenAiModalHandled={() => setAutoOpenAiModal(false)}
                actionsSlot={tabActionsEl}
                scheduledItems={scheduledItems}
                scheduledByDay={scheduledByDay}
                generationLock={generation}
                onScheduleRestored={() => syncFromServer([])}
                scheduleRevision={scheduleRevision}
              />
            ) : (
              <DayDetailView
                dayTitle={currentDay}
                tripTitle={trip.title}
                startDate={trip.startDate}
                endDate={trip.endDate}
                nodes={nodes}
                savedPlaces={savedPlaces}
                dayKeys={dayKeys}
                scheduledByDay={scheduledByDay}
                dayInfo={dayInfo[currentDay]}
                setNodeStay={setNodeStay}
                setNodePin={setNodePin}
                setDayAutoCompute={setDayAutoCompute}
                updateDaySettings={updateDaySettings}
                replaceNodePlace={replaceNodePlace}
                setNodeMemo={setNodeMemo}
                addNode={addNode}
                addNodeFromPlace={addNodeFromPlace}
                addPlace={addPlace}
                updateNode={updateNode}
                deleteNode={deleteNode}
                reorderNodes={reorderNodes}
                moveNodeToDay={moveNodeToDay}
                vouchers={voucherStore.vouchers}
                onAddVoucherForItem={(scheduleItemId) => {
                  setPrefillScheduleItemId(scheduleItemId);
                  setIsVoucherModalOpen(true);
                }}
                expenses={expenseStore.expenses}
                onAddExpenseForItem={(scheduleItemId) => {
                  setPrefillExpenseScheduleItemId(scheduleItemId);
                  expenseStore.openAddModal();
                }}
                generationLock={generation}
                actionsSlot={tabActionsEl}
                onOpenAi={() => {
                  selectTab("DAY ALL", "timeline");
                  setAutoOpenAiModal(true);
                }}
              />
            )}
          </div>
        </div>

        <div
          id="view-expenses"
          className={`content-view ${activeView === "expenses" ? "active" : ""}`}
        >
          <div className="ws-inner">
            <ExpenseView
              store={expenseStore}
              onOpenSettleDetail={(m) => setSettleTarget(m)}
              scheduleItemOptions={scheduleItemOptions}
            />
            {settleTarget && (
              <SettleDetailModal
                store={expenseStore}
                target={settleTarget}
                onClose={() => setSettleTarget(null)}
              />
            )}
          </div>
        </div>

        <div
          id="view-voucher"
          className={`content-view ${activeView === "voucher" ? "active" : ""}`}
        >
          <div className="ws-inner">
            <VoucherView
              vouchers={voucherStore.vouchers}
              onAdd={() => {
                setPrefillScheduleItemId(null);
                setIsVoucherModalOpen(true);
              }}
              onDelete={voucherStore.deleteVoucher}
              onDownload={voucherStore.downloadVoucher}
              onPreview={voucherStore.previewVoucher}
              scheduleItemOptions={scheduleItemOptions}
            />
          </div>
        </div>

        <div
          id="view-notice"
          className={`content-view ${activeView === "notice" ? "active" : ""}`}
        >
          <div className="ws-inner">
            <NoticeView notices={notices} isLoading={isNoticeLoading} onEdit={openNoticeEdit} />
          </div>
        </div>
      </div>

      {/*
        Voucher/Expense 모달은 일정(timeline) 탭의 일정 항목에서도 열 수 있어야 해서
        탭별 content-view(display:none으로 숨겨짐) 밖, 전역 레벨에 둔다.
      */}
      <ExpenseModal
        store={expenseStore}
        scheduleItemOptions={scheduleItemOptions}
        initialScheduleItemId={prefillExpenseScheduleItemId}
      />

      {isVoucherModalOpen && (
        <VoucherModal
          onClose={() => {
            setIsVoucherModalOpen(false);
            setPrefillScheduleItemId(null);
          }}
          onSave={(request, file) => {
            if (!file) return;
            return voucherStore.addVoucher(request, file);
          }}
          scheduleItemOptions={scheduleItemOptions}
          initialScheduleItemId={prefillScheduleItemId}
        />
      )}

      {isEditOpen && (
        <WorkspaceTripModal
          init={trip}
          onClose={closeEdit}
          onSave={(data) => {
            const next = { ...trip, ...data };
            void updateTripData(next);
            closeEdit();
            checkScheduleAfterDateChange(next);
          }}
        />
      )}

      {isMemberModalOpen && (
        <WorkspaceMemberModal
          tripId={tripId ?? 0}
          ownerUserId={ownerUserId ?? 0}
          onClose={() => setIsMemberModalOpen(false)}
        />
      )}

      <NoticeModal noticeStore={noticeStore} />

      {isNoticeGroupModalOpen && <NoticeGroupModal onClose={() => setIsNoticeGroupModalOpen(false)} />}

      <WsConfirm
        open={isLeaveModalOpen}
        title="여행 나가기"
        headline="이 여행에서 나갈까요?"
        description="지출이나 입금 내역이 있으면 나갈 수 없어요. 소유주가 나가면 소유권이 넘겨질 수 있어요."
        cancelText="취소"
        confirmText="나가기"
        danger
        onClose={() => setIsLeaveModalOpen(false)}
        onConfirm={() => {
          setIsLeaveModalOpen(false);
          void handleLeaveTrip();
        }}
      />

      <WsConfirm
        open={dateChangePrompt.open}
        title="여행 기간 변경"
        headline={dateChangePrompt.headline}
        description={dateChangePrompt.description}
        cancelText="직접 정리할게요"
        confirmText="지금 AI 일정 재생성"
        onClose={closeDateChangePrompt}
        onConfirm={regenerateNow}
      />

      <WsConfirm
        open={noticeModal.open}
        title={noticeModal.title}
        headline={noticeModal.headline}
        description={noticeModal.description}
        confirmText="확인"
        hideCancel
        onClose={closeNotice}
        onConfirm={closeNotice}
      />

      {generation && activeView === "timeline" && (
        <div
          role="status"
          data-testid="generation-banner"
          style={{
            // 화면 아래(토스트 바로 위)에 둔다 — 위쪽에 두면 페이지 제목·상단 버튼을 가린다. 클릭은 그대로 통과시킨다.
            position: "fixed", bottom: "84px", left: "50%",
            transform: "translateX(-50%)",
            background: "#fff8e1", color: "#5d4037",
            border: "2px solid #000", borderRadius: "8px",
            padding: "10px 18px",
            fontSize: "13px", fontWeight: "bold",
            boxShadow: "3px 3px 0 #000",
            zIndex: 900,
            display: "flex", alignItems: "center", gap: "10px",
            maxWidth: "calc(100vw - 32px)",
            pointerEvents: "none",
          }}
        >
          <span><Sparkles size={16} className="tm-ico" aria-hidden="true" /></span>
          <span>
            {generation.actorNickname ? `${generation.actorNickname}님이` : "다른 멤버가"} AI 일정을 만드는 중이에요
            <span style={{ fontWeight: 500 }}> · 끝날 때까지 일정 수정이 잠시 막혀요 (메모는 쓸 수 있어요)</span>
          </span>
        </div>
      )}

      {(timelineToast ?? realtimeNotice) && (
        <div
          role="alert"
          style={{
            position: "fixed", bottom: "32px", left: "50%",
            transform: "translateX(-50%)",
            background: "#222", color: "#fff",
            padding: "10px 22px", borderRadius: "20px",
            fontSize: "13px", fontWeight: "bold",
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
            zIndex: 9999,
            pointerEvents: "none",
          }}
        >
          {timelineToast ?? realtimeNotice}
        </div>
      )}
    </div>
  );
};

export default WorkspaceCenter;
