// src/shared/utils/format.ts
//
// 화면에 보이는 날짜·금액 표기를 한 곳에서 정한다.
//   날짜  2026.11.30
//   금액  ₩ 800,000

const pad = (n: number | string) => String(n).padStart(2, "0");

export function formatDate(input: string | number | Date | null | undefined): string {
  if (input === null || input === undefined || input === "") return "";
  if (input instanceof Date || typeof input === "number") {
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  }
  const m = input.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? `${m[1]}.${pad(m[2])}.${pad(m[3])}` : input;
}

export function formatWon(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  return `₩ ${(Number.isFinite(n) ? n : 0).toLocaleString("ko-KR")}`;
}

/** 'YYYY-MM-DD' → Date (자정, 지역 시간). 형식이 맞지 않으면 null */
export function isoToDate(iso: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → 'YYYY-MM-DD' (지역 시간 기준) */
export function dateToIso(d: Date | null | undefined): string {
  if (!d || Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
