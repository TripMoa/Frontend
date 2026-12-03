// src/features/workspace/components/layout/WorkspaceTour.tsx
// 처음 들어온 사용자에게 한 번만 보여 주는 사용법 안내(5단계). 다시 보기는 'tm:ws-tour' 이벤트로 연다.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useWorkspaceCore } from "../../hooks/useWorkspaceCore";

const SEEN_KEY = "tm-ws-tour-v1";
export const OPEN_TOUR_EVENT = "tm:ws-tour";

type Step = {
  title: string;
  body: string;
  /** 짚을 요소를 찾는 함수. 없으면 화면 가운데 카드로 보여 준다. */
  find: () => HTMLElement | null;
  /** 설명 아래에 보여 줄 예시 줄(실제 데이터와 무관한 가상 데이터) */
  sample?: { lead?: string; name: string; tag: string }[];
};

const byText = (root: string, text: string): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>(`${root} button`)).find((b) =>
    b.textContent?.includes(text),
  ) ?? null;

const PAD = 6;
const CARD_W = 320;

const WorkspaceTour: React.FC = () => {
  const { selectTab } = useWorkspaceCore();

  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(180);

  const steps: Step[] = [
    {
      title: "가고 싶은 장소부터 담아요",
      body: "'+ 장소 추가'로 검색해서 저장하면 '전체' 탭에 모여요.",
      find: () => byText(".ws-tab-actions", "장소 추가"),
    },
    {
      title: "저장한 장소를 한눈에 봐요",
      body: "목록과 지도에서 위치와 카테고리를 같이 확인해요.",
      find: () => document.querySelector<HTMLElement>(".ws-all"),
      sample: [
        { name: "성산일출봉", tag: "관광지" },
        { name: "흑돼지 거리", tag: "맛집" },
        { name: "오설록 티뮤지엄", tag: "카페" },
      ],
    },
    {
      title: "일정은 AI가 짜 줘요",
      body: "저장한 장소로 날짜별 동선을 자동으로 만들어요. 마음에 안 들면 '이전 일정으로'로 되돌릴 수 있어요.",
      find: () => byText(".ws-tab-actions", "AI 일정"),
      sample: [
        { lead: "DAY 1", name: "동쪽 해안 코스", tag: "장소 4개" },
        { lead: "DAY 2", name: "서쪽 카페 코스", tag: "장소 3개" },
      ],
    },
    {
      title: "날짜별로 다듬어요",
      body: "DAY 탭의 시간표에서 순서와 시간을 보고, '일정 수정하기'로 직접 바꿔요.",
      find: () => document.querySelector<HTMLElement>(".ws-subnav .tm-tabs"),
      sample: [
        { lead: "09:00", name: "제주공항 도착", tag: "교통" },
        { lead: "11:30", name: "흑돼지 거리", tag: "맛집" },
        { lead: "14:00", name: "성산일출봉", tag: "관광지" },
      ],
    },
    {
      title: "경비와 예약도 함께 관리해요",
      body: "경비는 일정을 연결하면 자동으로 채워지고, 바우처는 예약 확인서를 모아 두는 탭이에요. 공지에는 일행에게 알릴 내용을 남겨요.",
      find: () => document.querySelector<HTMLElement>(".ws-rail"),
    },
    {
      title: "일행과 함께 만들어요",
      body: "'멤버'에서 초대 링크로 일행을 불러오세요. 같은 일정을 실시간으로 함께 보고 고칠 수 있어요.",
      find: () => document.querySelector<HTMLElement>(".ws-members-btn"),
    },
  ];
  const step = steps[idx];

  const close = useCallback(() => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* 저장소를 못 쓰는 환경이면 다음에 또 보일 뿐이다 */
    }
    setOpen(false);
  }, []);

  const start = useCallback(() => {
    selectTab("DAY ALL", "timeline");
    setIdx(0);
    setOpen(true);
  }, [selectTab]);

  // 처음 들어왔을 때 한 번만 자동으로 연다 (화면이 그려진 뒤)
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) return;
    const t = window.setTimeout(() => {
      if (document.querySelector(".ws-tab-actions")) start();
    }, 900);
    return () => window.clearTimeout(t);
  }, [start]);

  // 메뉴의 '사용법 보기'
  useEffect(() => {
    window.addEventListener(OPEN_TOUR_EVENT, start);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, start);
  }, [start]);

  // 짚을 요소 위치 계산
  const stepRef = useRef(step);
  stepRef.current = step;
  const measure = useCallback(() => {
    const el = stepRef.current.find();
    if (el) {
      el.scrollIntoView({ block: "nearest" });
      setRect(el.getBoundingClientRect());
    } else {
      setRect(null);
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    const t = window.setTimeout(measure, 250); // 탭 전환 직후 늦게 그려지는 요소 대비
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [open, idx, measure]);

  useLayoutEffect(() => {
    if (open && cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [open, idx, rect]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setIdx((i) => Math.min(i + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, close]);

  if (!open) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let cardStyle: React.CSSProperties;
  if (rect) {
    const spaceBelow = vh - rect.bottom;
    const below = spaceBelow >= cardH + 24 || spaceBelow >= rect.top;
    let top = below ? rect.bottom + PAD + 12 : rect.top - PAD - 12 - cardH;
    // 대상이 크면(지도·목록) 카드가 화면을 벗어나므로 안쪽에 둔다
    top = Math.max(12, Math.min(top, vh - cardH - 12));
    const left = Math.max(12, Math.min(rect.left, vw - CARD_W - 12));
    cardStyle = { top, left };
  } else {
    cardStyle = { top: Math.max(12, (vh - cardH) / 2), left: Math.max(12, (vw - CARD_W) / 2) };
  }

  const last = idx === steps.length - 1;

  return createPortal(
    <div className="ws-tour" role="dialog" aria-modal="true" aria-label="사용법 안내">
      {rect ? (
        <div
          className="ws-tour__spot"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
          }}
        />
      ) : (
        <div className="ws-tour__veil" />
      )}
      <div className="ws-tour__card" ref={cardRef} style={{ ...cardStyle, width: CARD_W }}>
        <div className="ws-tour__step">
          {idx + 1} / {steps.length}
        </div>
        <h2 className="ws-tour__title">{step.title}</h2>
        <p className="ws-tour__body">{step.body}</p>
        {step.sample && (
          <div className="ws-tour__sample" aria-label="예시">
            <span className="ws-tour__sample-cap">예시</span>
            {step.sample.map((r) => (
              <div key={r.name} className="ws-tour__row">
                {r.lead && <b className="ws-tour__lead">{r.lead}</b>}
                <span className="ws-tour__name">{r.name}</span>
                <span className="tm-tag">{r.tag}</span>
              </div>
            ))}
          </div>
        )}
        <div className="ws-tour__acts">
          <button type="button" className="tm-btn tm-btn--ghost tm-btn--sm" onClick={close}>
            {last ? "닫기" : "건너뛰기"}
          </button>
          <span className="ws-tour__spacer" />
          {idx > 0 && (
            <button type="button" className="tm-btn tm-btn--sm" onClick={() => setIdx(idx - 1)}>
              이전
            </button>
          )}
          <button
            type="button"
            className="tm-btn tm-btn--sm tm-btn--primary"
            onClick={() => (last ? close() : setIdx(idx + 1))}
          >
            {last ? "시작하기" : "다음"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default WorkspaceTour;
