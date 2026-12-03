import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface Props {
  id?: string;
  /** 'HH:MM' (24시간) — 비어 있으면 "" */
  value: string;
  onChange: (value: string) => void;
  /** 고르기를 마쳤을 때(분 선택·Enter·바깥 클릭·Tab) 최종 값을 알려준다 — 저장이 필요한 곳에서 쓴다 */
  onCommit?: (value: string) => void;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  title?: string;
  placeholder?: string;
  disabled?: boolean;
  /** 비워 둘 수 있는 선택 입력이면 true */
  allowEmpty?: boolean;
  onClick?: React.MouseEventHandler<HTMLInputElement>;
}

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

/** '9', '930', '0942', '9:5', '09:42' → '09:42'. 올바르지 않으면 null */
function parseTime(raw: string): string | null {
  const t = raw.trim();
  let h: number;
  let m: number;
  const colon = /^(\d{1,2})[:.](\d{1,2})$/.exec(t);
  if (colon) {
    h = Number(colon[1]);
    m = Number(colon[2]);
  } else if (/^\d{3,4}$/.test(t)) {
    const s = t.padStart(4, "0");
    h = Number(s.slice(0, 2));
    m = Number(s.slice(2));
  } else if (/^\d{1,2}$/.test(t)) {
    h = Number(t);
    m = 0;
  } else {
    return null;
  }
  if (h > 23 || m > 59) return null;
  return `${pad(h)}:${pad(m)}`;
}

/**
 * 우리 디자인으로 그린 시각 입력 (브라우저 기본 시각 선택 대신).
 * - 24시간 표기 09:00, 시(00~23)·분(00~59) 두 열 목록, 노랑 강조
 * - 직접 쓸 수도 있다 (0942 → 09:42), ↑↓ 분, PageUp/PageDown 시, Enter 확정, Esc 취소
 * - 터치 기기에서는 기본 시각 선택을 그대로 쓴다
 */
const TmTimeInput: React.FC<Props> = ({
  id, value, onChange, onCommit, className = "tm-input", style, ariaLabel, title, placeholder = "00:00",
  disabled, allowEmpty, onClick,
}) => {
  const [open, setOpen] = useState(false);
  const [buf, setBuf] = useState<string | null>(null);
  const [rect, setRect] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const hourRef = useRef<HTMLDivElement | null>(null);
  const minRef = useRef<HTMLDivElement | null>(null);
  const latest = useRef(value);
  const openedWith = useRef(value);
  latest.current = buf === null ? value : (parseTime(buf) ?? value);

  const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
  const cur = parseTime(value) ?? "";
  const curH = cur ? Number(cur.slice(0, 2)) : -1;
  const curM = cur ? Number(cur.slice(3, 5)) : -1;

  const place = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const need = 290;
    const below = window.innerHeight - r.bottom;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - 176));
    setRect(below < need && r.top > below ? { left, bottom: window.innerHeight - r.top + 4 } : { left, top: r.bottom + 4 });
  }, []);

  const finalize = useCallback(() => {
    if (buf !== null) {
      const p = parseTime(buf);
      if (p) onChange(p);
      else if (buf.trim() === "" && allowEmpty) onChange("");
      else onChange(value); // 올바르지 않은 글자는 이전 값으로
      setBuf(null);
    }
    setOpen(false);
    onCommit?.(latest.current);
  }, [buf, onChange, onCommit, value, allowEmpty]);

  const openMenu = () => {
    if (disabled || open) return;
    openedWith.current = value;
    place();
    setOpen(true);
  };

  // 현재 값이 가운데 오도록
  useLayoutEffect(() => {
    if (!open) return;
    const center = (col: HTMLDivElement | null, idx: number) => {
      if (!col || idx < 0) return;
      const el = col.querySelector<HTMLElement>(`[data-v="${idx}"]`);
      if (el) col.scrollTop = el.offsetTop - col.clientHeight / 2 + el.clientHeight / 2;
    };
    center(hourRef.current, curH);
    center(minRef.current, curM);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || inputRef.current?.contains(t)) return;
      finalize();
    };
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      finalize();
    };
    document.addEventListener("mousedown", onDown, true);
    window.addEventListener("resize", finalize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("resize", finalize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, finalize]);

  const pick = (h: number, m: number, done: boolean) => {
    const next = `${pad(h)}:${pad(m)}`;
    setBuf(null);
    latest.current = next;
    onChange(next);
    if (done) {
      setOpen(false);
      onCommit?.(next);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const base = parseTime(buf ?? "") ?? (cur || "09:00");
    const h = Number(base.slice(0, 2));
    const m = Number(base.slice(3, 5));
    if (e.key === "Enter") {
      e.preventDefault();
      finalize();
      inputRef.current?.blur();
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setBuf(null);
        latest.current = openedWith.current;
        onChange(openedWith.current);
        setOpen(false);
        onCommit?.(openedWith.current);
      }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      openMenu();
      pick(h, Math.max(0, Math.min(59, m + (e.key === "ArrowUp" ? 1 : -1))), false);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      openMenu();
      pick(Math.max(0, Math.min(23, h + (e.key === "PageUp" ? 1 : -1))), m, false);
    } else if (e.key === "Tab") {
      finalize();
    }
  };

  if (coarse) {
    return (
      <input
        id={id}
        type="time"
        className={className}
        style={style}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => onCommit?.(latest.current)}
        onClick={onClick}
      />
    );
  }

  return (
    <span className="tm-timeinput" style={style}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        className={className}
        aria-label={ariaLabel}
        title={title}
        placeholder={placeholder}
        disabled={disabled}
        value={buf ?? value}
        onFocus={openMenu}
        onClick={(e) => {
          openMenu();
          onClick?.(e);
        }}
        onChange={(e) => {
          setBuf(e.target.value);
          openMenu();
        }}
        onBlur={() => {
          if (open) finalize();
        }}
        onKeyDown={onKeyDown}
      />
      {open && rect &&
        createPortal(
          <div
            ref={menuRef}
            className="tm-time__menu"
            style={{ left: rect.left, top: rect.top, bottom: rect.bottom }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tm-time__col" ref={hourRef} role="listbox" aria-label="시">
              <div className="tm-time__head">시</div>
              {HOURS.map((h) => (
                <div
                  key={h}
                  data-v={h}
                  role="option"
                  aria-selected={h === curH}
                  className={`tm-time__opt${h === curH ? " is-on" : ""}`}
                  onClick={() => pick(h, curM < 0 ? 0 : curM, false)}
                >
                  {pad(h)}
                </div>
              ))}
            </div>
            <div className="tm-time__col" ref={minRef} role="listbox" aria-label="분">
              <div className="tm-time__head">분</div>
              {MINUTES.map((m) => (
                <div
                  key={m}
                  data-v={m}
                  role="option"
                  aria-selected={m === curM}
                  className={`tm-time__opt${m === curM ? " is-on" : ""}`}
                  onClick={() => pick(curH < 0 ? 9 : curH, m, true)}
                >
                  {pad(m)}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </span>
  );
};

export default TmTimeInput;
