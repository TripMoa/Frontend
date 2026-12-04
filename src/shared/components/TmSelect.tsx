import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface TmSelectOption {
  value: string;
  label: string;
  /** 닫혀 있을 때 칸에 보여줄 글 — 없으면 label */
  display?: string;
  disabled?: boolean;
}

export interface TmSelectGroup {
  label?: string;
  options: TmSelectOption[];
}

interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** 그룹 없이 한 줄 목록이면 options, 머리글 그룹이 있으면 groups */
  options?: TmSelectOption[];
  groups?: TmSelectGroup[];
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  /** 잠금: 모양은 그대로 두고 누르면 목록 대신 onLockedClick만 부른다 (왜 못 바꾸는지 알려줄 때) */
  locked?: boolean;
  onLockedClick?: () => void;
  /** 고른 값이 없을 때 칸에 보여줄 글 */
  placeholder?: string;
  title?: string;
}

/**
 * 우리 디자인으로 그린 선택 목록 (브라우저 기본 목록 대신).
 * - 그룹 머리글, 노란 강조, 키보드(↑↓ Enter Esc Home End), 바깥 클릭으로 닫기
 * - 터치 기기에서는 기본 선택 창이 더 편하므로 그대로 <select>를 쓴다
 */
const TmSelect: React.FC<Props> = ({ id, value, onChange, options, groups: groupsProp, ariaLabel, className = "", disabled, locked, onLockedClick, placeholder, title }) => {
  const groups = useMemo<TmSelectGroup[]>(() => groupsProp ?? [{ options: options ?? [] }], [groupsProp, options]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const uid = `tms-${useId().replace(/:/g, "")}`;

  const flat = useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const enabled = (i: number) => !flat[i]?.disabled;
  const selected = flat.find((o) => o.value === value);
  const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;

  const place = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const openUp = below < 200 && above > below;
    setRect(
      openUp
        ? { left: Math.min(r.left, Math.max(8, window.innerWidth - Math.max(r.width, 160) - 8)), width: r.width, bottom: window.innerHeight - r.top + 4, maxH: Math.min(320, above) }
        : { left: Math.min(r.left, Math.max(8, window.innerWidth - Math.max(r.width, 160) - 8)), width: r.width, top: r.bottom + 4, maxH: Math.min(320, below) },
    );
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const openMenu = () => {
    if (locked) {
      onLockedClick?.();
      return;
    }
    setActive(Math.max(0, flat.findIndex((o) => o.value === value)));
    place();
    setOpen(true);
  };

  const pick = (v: string) => {
    onChange(v);
    close();
    btnRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close();
    };
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return; // 목록 안 스크롤은 닫지 않는다
      close();
    };
    document.addEventListener("mousedown", onDown, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, close]);

  // 현재 항목이 보이도록
  useLayoutEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => { let n = i + 1; while (n < flat.length && !enabled(n)) n += 1; return n < flat.length ? n : i; });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => { let n = i - 1; while (n >= 0 && !enabled(n)) n -= 1; return n >= 0 ? n : i; });
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (flat[active] && enabled(active)) pick(flat[active].value);
    } else if (e.key === "Tab") {
      close();
    }
  };

  if (coarse) {
    return (
      <select id={id} className={`tm-select ${className}`} aria-label={ariaLabel} title={title} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && !selected && <option value="" disabled>{placeholder}</option>}
        {groups.map((g, gi) =>
          g.label ? (
            <optgroup key={gi} label={g.label}>
              {g.options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
            </optgroup>
          ) : (
            g.options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)
          ),
        )}
      </select>
    );
  }

  const starts = groups.reduce<number[]>((acc, g, gi) => {
    acc.push(gi === 0 ? 0 : acc[gi - 1] + groups[gi - 1].options.length);
    return acc;
  }, []);
  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        className={`tm-select tm-sel__btn${locked ? " is-locked" : ""} ${className}`}
        disabled={disabled}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-disabled={locked || undefined}
        aria-label={ariaLabel}
        aria-controls={open ? `${uid}-list` : undefined}
        aria-activedescendant={open ? `${uid}-${active}` : undefined}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className={`tm-ellipsis${selected ? "" : " tm-sel__ph"}`}>{selected ? (selected.display ?? selected.label) : (placeholder ?? "")}</span>
      </button>
      {open && rect &&
        createPortal(
          <div
            ref={menuRef}
            id={`${uid}-list`}
            role="listbox"
            className="tm-sel__menu"
            onClick={(e) => e.stopPropagation()}
            style={{ left: rect.left, width: rect.width, minWidth: Math.min(rect.width < 160 ? 160 : rect.width, window.innerWidth - 16), top: rect.top, bottom: rect.bottom, maxHeight: rect.maxH }}
          >
            {groups.map((g, gi) => (
              <div key={gi} role="group" aria-label={g.label}>
                {g.label && <div className="tm-sel__head" aria-hidden="true">{g.label}</div>}
                {g.options.map((o, oi) => {
                  const i = starts[gi] + oi;
                  const on = o.value === value;
                  return (
                    <div
                      key={o.value}
                      id={`${uid}-${i}`}
                      data-idx={i}
                      role="option"
                      aria-selected={on}
                      aria-disabled={o.disabled || undefined}
                      className={`tm-sel__opt${on ? " is-on" : ""}${i === active ? " is-active" : ""}${o.disabled ? " is-off" : ""}`}
                      onMouseEnter={() => { if (!o.disabled) setActive(i); }}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { if (!o.disabled) pick(o.value); }}
                    >
                      {o.label}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
};

export default TmSelect;
