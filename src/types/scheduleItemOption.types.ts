// src/types/scheduleItemOption.types.ts
//
// Voucher/Expense 등 "일정 항목에 연결"하는 기능들이 공통으로 쓰는 옵션 타입.
// WorkspaceCenter가 useTimeline의 allDays로부터 만들어서 각 모달/뷰에 내려준다.

export interface ScheduleItemOption {
  id: number;
  day: string;
  time: string;
  title: string;
  /** 그 일차의 날짜(YYYY-MM-DD) — 지출 모달이 날짜를 자동으로 채울 때 쓴다 */
  date?: string;
  /** 일정에 담긴 장소의 카테고리(관광·맛집·카페·쇼핑·숙소·교통) — 지출 카테고리를 고를 때 쓴다 */
  category?: string;
}
