// src/features/workspace/hooks/useWorkspaceCore.tsx
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useParams } from "react-router-dom";

import {
  createNoticeGroup as createNoticeGroupApi,
  deleteNoticeGroup as deleteNoticeGroupApi,
  getNoticeGroups,
  renameNoticeGroup as renameNoticeGroupApi,
} from "../../../api/notice.api";

import {
  getTripDetail,
  updateTrip as updateTripApi,
} from "../../../api/trip.api";
import type { TripMemberResponse } from "../../../types/trip.types";
import type { NoticeGroupResponse } from "../../../types/notice.types";
import { showAlert, showConfirm, showPrompt } from "../../../shared/dialog/dialog";

export type WorkspaceViewType = "timeline" | "expenses" | "voucher" | "notice";
export type NoticeColor = "white" | "yellow" | "blue" | "green";

export interface TripInfo {
  title: string;
  startDate: string;
  endDate: string;
  inviteCode: string;
}

interface WorkspaceCoreState {
  dateLogs: string[];
  noticeGroups: NoticeGroupResponse[];
  activeView: WorkspaceViewType;
  currentDay: string;
  currentNoticeGroupId: number | null;
  currentNoticeGroup: string;
  hideRight: boolean;
  isNoticeGroupsLoading: boolean;

  trip: TripInfo;
  tripMembers: TripMemberResponse[];
  isTripLoading: boolean;
  updateTripData: (data: TripInfo) => Promise<void>;

  selectTab: (title: string, view: WorkspaceViewType) => void;
  selectNoticeGroup: (groupId: number) => void;
  reloadNoticeGroups: () => Promise<void>;


  // AI 일정 생성 후 dayKeys를 dateLogs에 동기화
  syncDateLogs: (dayKeys: string[], replace?: boolean) => void;

  addNoticeGroup: () => Promise<void>;
  renameNoticeGroup: (groupId: number) => Promise<void>;
  deleteNoticeGroup: (groupId: number) => Promise<void>;
  /** "공지 그룹 관리" 창용 — 브라우저 prompt/confirm 없이 이름을 받아 처리하고, 실패하면 안내 문장을, 성공하면 null 을 돌려준다 */
  createNoticeGroupNamed: (name: string) => Promise<string | null>;
  renameNoticeGroupNamed: (groupId: number, name: string) => Promise<string | null>;
  deleteNoticeGroupById: (groupId: number) => Promise<string | null>;

  renameItem: (type: "notice", index: number) => void;
  deleteItem: (type: "notice", index: number) => void;

  setHideRight: (v: boolean) => void;
  setActiveView: (v: WorkspaceViewType) => void;
}

const LS_TRIP_DATA = "tripData";
const DEFAULT_DAY_LABEL = "DAY ALL";

const normalizeName = (name: string) => name.trim().toLowerCase();

const sortNoticeGroups = (groups: NoticeGroupResponse[]) =>
  [...groups].sort((a, b) =>
    a.sortOrder !== b.sortOrder
      ? a.sortOrder - b.sortOrder
      : a.groupId - b.groupId,
  );

const pickFallbackNoticeGroupId = (
  groups: NoticeGroupResponse[],
): number | null => {
  if (groups.length === 0) return null;
  return groups.find((g) => g.isDefault)?.groupId ?? groups[0].groupId;
};

const useWorkspaceCoreInternal = (): WorkspaceCoreState => {
  const params = useParams<{ tripId: string }>();
  const tripId = Number(params.tripId);

  // dateLogs: localStorage 제거 — allDays 기반으로 syncDateLogs로만 업데이트
  const [dateLogs, setDateLogs] = useState<string[]>([]);
  const [noticeGroups, setNoticeGroups] = useState<NoticeGroupResponse[]>([]);
  const [isNoticeGroupsLoading, setIsNoticeGroupsLoading] = useState(false);

  const [activeView, setActiveView] = useState<WorkspaceViewType>("timeline");
  const [currentDay, setCurrentDay] = useState<string>(DEFAULT_DAY_LABEL);
  const [currentNoticeGroupId, setCurrentNoticeGroupId] = useState<
    number | null
  >(null);
  const [hideRight, setHideRight] = useState<boolean>(false);

  const [trip, setTrip] = useState<TripInfo>(() => {
    try {
      const saved = localStorage.getItem(LS_TRIP_DATA);
      if (saved) return JSON.parse(saved) as TripInfo;
    } catch {
      /* 파싱 실패 무시 */
    }
    return { title: "", startDate: "", endDate: "", inviteCode: "" };
  });
  const [tripMembers, setTripMembers] = useState<TripMemberResponse[]>([]);
  const [isTripLoading, setIsTripLoading] = useState(false);

  const currentNoticeGroup = useMemo(() => {
    if (currentNoticeGroupId == null) return "";
    return (
      noticeGroups.find((g) => g.groupId === currentNoticeGroupId)?.name ?? ""
    );
  }, [noticeGroups, currentNoticeGroupId]);

  // 여행 정보 API 조회
  useEffect(() => {
    if (!Number.isFinite(tripId) || tripId <= 0) return;
    setIsTripLoading(true);
    getTripDetail(tripId)
      .then((res) => {
        const d = res.data;
        const t: TripInfo = {
          title: d.title,
          startDate: d.tripStartDate,
          endDate: d.tripEndDate,
          inviteCode: d.inviteCode,
        };
        setTrip(t);
        setTripMembers(d.members ?? []);
        localStorage.setItem(LS_TRIP_DATA, JSON.stringify(t));
      })
      .catch(() => {
        /* localStorage fallback 유지 */
      })
      .finally(() => setIsTripLoading(false));
  }, [tripId]);

  const updateTripData = async (data: TripInfo): Promise<void> => {
    setTrip(data);
    localStorage.setItem(LS_TRIP_DATA, JSON.stringify(data));
    if (Number.isFinite(tripId) && tripId > 0) {
      try {
        await updateTripApi(tripId, {
          title: data.title,
          tripStartDate: data.startDate,
          tripEndDate: data.endDate,
        });
      } catch (e) {
        console.error("여행 정보 업데이트 실패:", e);
      }
    }
  };

  // 공지 그룹 조회
  const reloadNoticeGroups = async () => {
    if (!Number.isFinite(tripId) || tripId <= 0) {
      setNoticeGroups([]);
      return;
    }
    setIsNoticeGroupsLoading(true);
    try {
      const response = await getNoticeGroups(tripId);
      setNoticeGroups(sortNoticeGroups(response.data ?? []));
    } catch {
      setNoticeGroups([]);
    } finally {
      setIsNoticeGroupsLoading(false);
    }
  };

  useEffect(() => {
    void reloadNoticeGroups();
  }, [tripId]);

  useEffect(() => {
    if (noticeGroups.length === 0) {
      setCurrentNoticeGroupId(null);
      return;
    }
    const exists = noticeGroups.some((g) => g.groupId === currentNoticeGroupId);
    if (exists) return;
    setCurrentNoticeGroupId(pickFallbackNoticeGroupId(noticeGroups));
  }, [noticeGroups, currentNoticeGroupId]);

  const selectTab = (title: string, view: WorkspaceViewType) => {
    setActiveView(view);
    setHideRight(false);
    if (view === "timeline") {
      setCurrentDay(title);
      return;
    }
    if (view === "notice") {
      const matched = noticeGroups.find(
        (g) => normalizeName(g.name) === normalizeName(title),
      );
      if (matched) setCurrentNoticeGroupId(matched.groupId);
      else if (currentNoticeGroupId == null)
        setCurrentNoticeGroupId(pickFallbackNoticeGroupId(noticeGroups));
      return;
    }
  };

  const selectNoticeGroup = (groupId: number) => {
    setActiveView("notice");
    setHideRight(false);
    setCurrentNoticeGroupId(groupId);
  };

  // ── dateLogs 관련 ─────────────────────────────────────────
  // 일차 탭은 직접 추가·이름 변경·삭제하지 않는다 — 여행 기간(DAY 1..N)과 저장된 일정에서만 만들어진다
  /**
   * AI 일정 생성 완료 또는 서버에서 일정 로드 후
   * allDays의 키를 dateLogs에 반영 — 사이드바 탭 동기화
   */
  // replace=true: 목록을 dayKeys로 통째로 교체 (AI 재생성처럼 일차 구성이 바뀔 때 사라진 일차 탭을 지우기 위함)
  const syncDateLogs = (dayKeys: string[], replace = false) => {
    if (replace) {
      setDateLogs(dayKeys);
      return;
    }
    setDateLogs((prev) => {
      const newKeys = dayKeys.filter((k, i) => !prev.includes(k) && dayKeys.indexOf(k) === i);
      if (newKeys.length === 0) return prev;
      // "DAY N"은 번호 순으로 정렬(중간 일차가 나중에 추가돼도 순서 유지), 그 외 이름은 뒤에 원래 순서대로
      const dayNo = (k: string) => {
        const m = /^DAY (\d+)$/.exec(k);
        return m ? Number(m[1]) : null;
      };
      return [...prev, ...newKeys]
        .map((k, i) => ({ k, i }))
        .sort((a, b) => {
          const na = dayNo(a.k);
          const nb = dayNo(b.k);
          if (na != null && nb != null) return na - nb;
          if (na != null) return -1;
          if (nb != null) return 1;
          return a.i - b.i;
        })
        .map((x) => x.k);
    });
  };

  // 공지 그룹 CRUD
  const addNoticeGroup = async () => {
    if (!Number.isFinite(tripId) || tripId <= 0) return;
    let name: string | null = "새 공지사항";
    while (true) {
      name = await showPrompt("추가할 공지 그룹 이름을 입력하세요.", { title: "공지 그룹 추가", defaultValue: name || "" });
      if (name === null) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      if (
        noticeGroups.some(
          (g) => normalizeName(g.name) === normalizeName(trimmed),
        )
      ) {
        await showAlert("이미 존재하는 이름입니다.");
        continue;
      }
      try {
        const response = await createNoticeGroupApi(tripId, { name: trimmed });
        await reloadNoticeGroups();
        setCurrentNoticeGroupId(response.data.groupId);
        setActiveView("notice");
      } catch {
        void showAlert("공지 그룹 생성에 실패했습니다.");
      }
      return;
    }
  };

  const renameNoticeGroup = async (groupId: number) => {
    if (!Number.isFinite(tripId) || tripId <= 0) return;
    const target = noticeGroups.find((g) => g.groupId === groupId);
    if (!target || target.isDefault) return;
    let newName: string | null = target.name;
    while (true) {
      newName = await showPrompt("이름을 변경하세요.", { title: "공지 그룹 이름 변경", defaultValue: newName || "" });
      if (newName === null) return;
      const trimmed = newName.trim();
      if (!trimmed || trimmed === target.name) return;
      if (
        noticeGroups.some(
          (g) =>
            g.groupId !== groupId &&
            normalizeName(g.name) === normalizeName(trimmed),
        )
      ) {
        await showAlert("이미 존재하는 이름입니다.");
        continue;
      }
      try {
        await renameNoticeGroupApi(tripId, groupId, { name: trimmed });
        await reloadNoticeGroups();
      } catch {
        void showAlert("공지 그룹 이름 수정에 실패했습니다.");
      }
      return;
    }
  };

  const deleteNoticeGroup = async (groupId: number) => {
    if (!Number.isFinite(tripId) || tripId <= 0) return;
    const target = noticeGroups.find((g) => g.groupId === groupId);
    if (!target || target.isDefault) return;
    if (!(await showConfirm("정말 삭제하시겠습니까?", { danger: true, confirmText: "삭제" }))) return;
    try {
      await deleteNoticeGroupApi(tripId, groupId);
      await reloadNoticeGroups();
    } catch {
      void showAlert("공지 그룹 삭제에 실패했습니다.");
    }
  };

  const createNoticeGroupNamed = async (name: string): Promise<string | null> => {
    if (!Number.isFinite(tripId) || tripId <= 0) return "여행 정보를 찾을 수 없어요.";
    const trimmed = name.trim();
    if (!trimmed) return "그룹 이름을 입력해주세요.";
    if (noticeGroups.some((g) => normalizeName(g.name) === normalizeName(trimmed))) {
      return "이미 존재하는 이름입니다.";
    }
    try {
      const response = await createNoticeGroupApi(tripId, { name: trimmed });
      await reloadNoticeGroups();
      setCurrentNoticeGroupId(response.data.groupId);
      return null;
    } catch {
      return "공지 그룹 생성에 실패했습니다.";
    }
  };

  const renameNoticeGroupNamed = async (groupId: number, name: string): Promise<string | null> => {
    if (!Number.isFinite(tripId) || tripId <= 0) return "여행 정보를 찾을 수 없어요.";
    const target = noticeGroups.find((g) => g.groupId === groupId);
    if (!target || target.isDefault) return "기본 그룹은 이름을 바꿀 수 없어요.";
    const trimmed = name.trim();
    if (!trimmed) return "그룹 이름을 입력해주세요.";
    if (trimmed === target.name) return null;
    if (noticeGroups.some((g) => g.groupId !== groupId && normalizeName(g.name) === normalizeName(trimmed))) {
      return "이미 존재하는 이름입니다.";
    }
    try {
      await renameNoticeGroupApi(tripId, groupId, { name: trimmed });
      await reloadNoticeGroups();
      return null;
    } catch {
      return "공지 그룹 이름 수정에 실패했습니다.";
    }
  };

  const deleteNoticeGroupById = async (groupId: number): Promise<string | null> => {
    if (!Number.isFinite(tripId) || tripId <= 0) return "여행 정보를 찾을 수 없어요.";
    const target = noticeGroups.find((g) => g.groupId === groupId);
    if (!target || target.isDefault) return "기본 그룹은 삭제할 수 없어요.";
    try {
      await deleteNoticeGroupApi(tripId, groupId);
      await reloadNoticeGroups();
      return null;
    } catch {
      return "공지 그룹 삭제에 실패했습니다.";
    }
  };

  const renameItem = (_type: "notice", index: number) => {
    const target = noticeGroups[index];
    if (target) void renameNoticeGroup(target.groupId);
  };

  const deleteItem = (_type: "notice", index: number) => {
    const target = noticeGroups[index];
    if (target) void deleteNoticeGroup(target.groupId);
  };

  return {
    dateLogs,
    noticeGroups,
    activeView,
    currentDay,
    currentNoticeGroupId,
    currentNoticeGroup,
    hideRight,
    isNoticeGroupsLoading,
    trip,
    tripMembers,
    isTripLoading,
    updateTripData,
    selectTab,
    selectNoticeGroup,
    reloadNoticeGroups,
    syncDateLogs,
    addNoticeGroup,
    renameNoticeGroup,
    deleteNoticeGroup,
    createNoticeGroupNamed,
    renameNoticeGroupNamed,
    deleteNoticeGroupById,
    renameItem,
    deleteItem,
    setHideRight,
    setActiveView,
  };
};

const WorkspaceCoreContext = createContext<WorkspaceCoreState | null>(null);

export const WorkspaceCoreProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const core = useWorkspaceCoreInternal();
  const value = useMemo(() => core, [core]);
  return (
    <WorkspaceCoreContext.Provider value={value}>
      {children}
    </WorkspaceCoreContext.Provider>
  );
};

export const useWorkspaceCore = (): WorkspaceCoreState => {
  const ctx = useContext(WorkspaceCoreContext);
  if (!ctx)
    throw new Error(
      "useWorkspaceCore must be used within WorkspaceCoreProvider",
    );
  return ctx;
};
