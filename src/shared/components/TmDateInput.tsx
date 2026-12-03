import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { createPortal } from "react-dom";
import DatePicker, { registerLocale } from "react-datepicker";
import { ko } from "date-fns/locale";
import "react-datepicker/dist/react-datepicker.css";
import { dateToIso, isoToDate } from "../utils/format";

registerLocale("ko", ko);

export interface TmDateInputHandle {
  focus: () => void;
}

interface Props {
  id?: string;
  /** 'YYYY-MM-DD' — 비어 있으면 "" */
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  /** 잠금: 모양은 그대로 두고 누르면 달력 대신 onLockedClick만 부른다 */
  locked?: boolean;
  onLockedClick?: () => void;
  className?: string;
  ariaLabel?: string;
  placeholder?: string;
  /** 지우기(×) 버튼 */
  clearable?: boolean;
  /** 연·월을 목록으로 바로 고르게 한다 (생년월일처럼 멀리 가야 할 때) */
  yearDropdown?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  ref?: React.Ref<TmDateInputHandle>;
}

const FORMAT = "yyyy.MM.dd";

/**
 * 우리 디자인으로 그린 날짜 입력 (브라우저 기본 날짜 선택 대신).
 * - 값은 'YYYY-MM-DD' 문자열, 표시는 2026.11.30, 한국어 달력
 * - 터치 기기에서는 기본 날짜 선택이 더 편하므로 그대로 <input type="date">를 쓴다
 */
const TmDateInput: React.FC<Props> = ({
  id, value, onChange, min, max, disabled, required, locked, onLockedClick, className = "tm-input",
  ariaLabel, placeholder = "날짜 선택", clearable, yearDropdown, onKeyDown, ref,
}) => {
  const pickerRef = useRef<DatePicker | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const nativeRef = useRef<HTMLInputElement | null>(null);
  useImperativeHandle(ref, () => ({
    focus: () => {
      if (pickerRef.current) pickerRef.current.setFocus();
      else nativeRef.current?.focus();
    },
  }));

  // 달력 바깥을 누르면 닫는다. 창(모달)이 mousedown 을 막아도(stopPropagation) 동작하도록 capture 단계에서 듣는다.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      const t = e.target as Node;
      if (hostRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("touchstart", onDown, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("touchstart", onDown, true);
    };
  }, [open]);

  const coarse = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
  const selected = isoToDate(value);

  if (locked) {
    return (
      <input
        id={id}
        className={`${className} is-locked`}
        aria-label={ariaLabel}
        readOnly
        value={selected ? `${value.slice(0, 4)}.${value.slice(5, 7)}.${value.slice(8, 10)}` : ""}
        placeholder={placeholder}
        onClick={onLockedClick}
      />
    );
  }

  if (coarse) {
    return (
      <input
        ref={nativeRef}
        id={id}
        type="date"
        className={className}
        aria-label={ariaLabel}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    );
  }

  return (
    <div ref={hostRef} className="tm-dateinput-host">
    <DatePicker
      ref={pickerRef}
      id={id}
      selected={selected}
      onChange={(d: Date | null) => onChange(dateToIso(d))}
      dateFormat={FORMAT}
      locale="ko"
      strictParsing
      minDate={isoToDate(min) ?? undefined}
      maxDate={isoToDate(max) ?? undefined}
      disabled={disabled}
      required={required}
      isClearable={clearable}
      placeholderText={placeholder}
      className={className}
      wrapperClassName="tm-dateinput"
      calendarClassName="tm-datepicker"
      popperClassName="tm-datepicker-popper"
      open={open}
      onInputClick={() => setOpen(true)}
      onFocus={() => setOpen(true)}
      onSelect={() => setOpen(false)}
      popperProps={{ strategy: "fixed" }}
      popperContainer={({ children }) => createPortal(<div ref={popRef}>{children}</div>, document.body)}
      formatWeekDay={(name: string) => name.slice(0, 1)}
      showMonthDropdown={yearDropdown}
      showYearDropdown={yearDropdown}
      dropdownMode="select"
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Tab") setOpen(false);
        onKeyDown?.(e);
      }}
      autoComplete="off"
    />
    </div>
  );
};

export default TmDateInput;
